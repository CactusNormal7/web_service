import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { seed } from './seed'
import { seedDemoAccounts } from './demoAccounts'

let db: DatabaseSync | undefined

/** Connexion SQLite partagée (driver natif node:sqlite, aucune dépendance). */
export function useDb(): DatabaseSync {
  if (db) return db

  const path = process.env.DB_PATH ?? '.data/db.sqlite'
  mkdirSync(dirname(path), { recursive: true })

  db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  migrate(db)
  seed(db)
  seedDemoAccounts(db)
  db.exec('UPDATE orders SET subtotal_cents = total_cents WHERE subtotal_cents IS NULL')
  return db
}

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS restaurants (
      id   INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id            INTEGER PRIMARY KEY,
      restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
      name          TEXT NOT NULL,
      price_cents   INTEGER NOT NULL CHECK (price_cents > 0)
    );

    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY,
      display_name  TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      phone         TEXT NOT NULL,
      address       TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id            INTEGER PRIMARY KEY,
      user_id       INTEGER NOT NULL REFERENCES users(id),
      restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
      status        TEXT NOT NULL CHECK (status IN ('pending', 'paid')),
      total_cents   INTEGER NOT NULL,
      created_at    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      order_id         INTEGER NOT NULL REFERENCES orders(id),
      dish_id          INTEGER NOT NULL REFERENCES dishes(id),
      name             TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity         INTEGER NOT NULL CHECK (quantity > 0)
    );
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS payments (
      id              INTEGER PRIMARY KEY,
      order_id        INTEGER NOT NULL REFERENCES orders(id),
      amount_cents    INTEGER NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      response_status INTEGER NOT NULL,
      response_body   TEXT NOT NULL,
      created_at      TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

    CREATE TABLE IF NOT EXISTS promo_codes (
      code        TEXT PRIMARY KEY,
      percent_off INTEGER NOT NULL CHECK (percent_off BETWEEN 1 AND 100),
      active      INTEGER NOT NULL DEFAULT 1
    );
  `)

  // Étape 7 : colonnes ajoutées (jamais renommées ni supprimées) pour les codes promo.
  const columns = (db.prepare('PRAGMA table_info(orders)').all() as { name: string }[]).map(c => c.name)
  if (!columns.includes('subtotal_cents')) {
    db.exec(`
      ALTER TABLE orders ADD COLUMN subtotal_cents INTEGER;
      ALTER TABLE orders ADD COLUMN discount_cents INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE orders ADD COLUMN promo_code TEXT REFERENCES promo_codes(code);
    `)
  }
  db.exec('UPDATE orders SET subtotal_cents = total_cents WHERE subtotal_cents IS NULL')

  // Bloc 2, étape 1 : rôle de chaque compte. Les comptes existants deviennent « client ».
  const userColumns = (db.prepare('PRAGMA table_info(users)').all() as { name: string }[]).map(c => c.name)
  if (!userColumns.includes('role')) {
    db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'livreur', 'admin'))")
  }

  // Bloc 2, étape 4 : livreur chargé de la commande (vide tant que personne ne la livre).
  if (!columns.includes('driver_id')) {
    db.exec('ALTER TABLE orders ADD COLUMN driver_id INTEGER REFERENCES users(id)')
  }

  // Bloc 2, étape 5 : date de livraison. Une colonne à part, car SQLite ne sait pas modifier la contrainte CHECK de « status ».
  if (!columns.includes('delivered_at')) {
    db.exec('ALTER TABLE orders ADD COLUMN delivered_at TEXT')
  }
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_driver ON orders(driver_id);
    CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);

    -- Bloc 2, étape 10 : accès donnés aux partenaires, limités à un restaurant OU à un client. Le jeton n'est pas enregistré.
    CREATE TABLE IF NOT EXISTS partner_tokens (
      id            TEXT PRIMARY KEY,
      partner       TEXT NOT NULL,
      restaurant_id INTEGER REFERENCES restaurants(id),
      user_id       INTEGER REFERENCES users(id),
      created_at    TEXT NOT NULL,
      expires_at    TEXT NOT NULL,
      revoked_at    TEXT,
      CHECK ((restaurant_id IS NULL) <> (user_id IS NULL))
    );
  `)

  db.exec(`
    INSERT OR IGNORE INTO promo_codes (code, percent_off, active) VALUES
      ('BIENVENUE10', 10, 1),
      ('MIAM20', 20, 1),
      ('NOEL2025', 15, 0);
  `)
}
