import type { DatabaseSync } from 'node:sqlite'
import { hashPasswordSync } from './password'

const ACCOUNTS = [
  { email: 'client1@miamzy.test', name: 'Client Un', role: 'client' },
  { email: 'client2@miamzy.test', name: 'Client Deux', role: 'client' },
  { email: 'livreur@miamzy.test', name: 'Livreur Démo', role: 'livreur' },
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
}
