import type { DatabaseSync } from 'node:sqlite'
import { hashPasswordSync } from './password'

const ACCOUNTS = [
  { email: 'client1@miamzy.test', name: 'Client Un', role: 'client' },
  { email: 'client2@miamzy.test', name: 'Client Deux', role: 'client' },
  { email: 'livreur@miamzy.test', name: 'Livreur Démo', role: 'livreur' },
  { email: 'livreur2@miamzy.test', name: 'Livreur Deux', role: 'livreur' },
  { email: 'admin@miamzy.test', name: 'Admin Démo', role: 'admin' },
]

/**
 * Comptes de démo, dont le premier admin. Le mot de passe vient de DEMO_PASSWORD, jamais du code :
 * sans cette variable, aucun compte n'est créé. Un compte déjà présent n'est pas modifié.
 */
export function seedDemoAccounts(db: DatabaseSync) {
  const password = process.env.DEMO_PASSWORD
  if (!password) return

  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?')
  const insert = db.prepare(`
    INSERT INTO users (display_name, email, phone, address, password_hash, role, created_at)
    VALUES (?, ?, '0600000000', '1 rue de la Démo, Lyon', ?, ?, ?)`)
  for (const a of ACCOUNTS) {
    if (exists.get(a.email)) continue
    insert.run(a.name, a.email, hashPasswordSync(password), a.role, new Date().toISOString())
  }

  // Le livreur de démo reçoit 10 commandes du jeu de données, s'il n'en a aucune.
  const driver = db.prepare("SELECT id FROM users WHERE email = 'livreur@miamzy.test'").get() as { id: number }
  if (!db.prepare('SELECT 1 FROM orders WHERE driver_id = ? LIMIT 1').get(driver.id)) {
    db.prepare('UPDATE orders SET driver_id = ? WHERE id <= 5000 AND id % 500 = 0 AND driver_id IS NULL').run(driver.id)
  }
}
