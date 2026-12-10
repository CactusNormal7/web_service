import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { seed } from './seed'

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
  `)
}
