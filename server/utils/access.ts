import type { DatabaseSync } from 'node:sqlite'
import type { H3Event } from 'h3'
import type { AuthUser } from './jwt'
import { ORDER_COLUMNS, type OrderRow } from './orders'

/** Utilisateur du jeton vérifié. C'est la seule source de l'identité : jamais l'URL ni le corps. */
export function currentUser(event: H3Event): AuthUser {
  const user = event.context.user
  if (!user) throw unauthorized('Un jeton est nécessaire : connectez-vous avec POST /v1/login.')
  return user
}

/** Condition SQL des commandes visibles : toutes pour l'admin, celles qu'il livre pour le livreur, les siennes pour le client. */
export function visibleOrders(user: AuthUser): { where: string; params: number[] } {
  switch (user.role) {
    case 'admin': return { where: '1 = 1', params: [] }
    case 'livreur': return { where: 'driver_id = ?', params: [user.id] }
    case 'client': return { where: 'user_id = ?', params: [user.id] }
    default: return { where: '1 = 0', params: [] }
  }
}

/** Cherche une commande parmi celles que l'utilisateur peut voir. Celle d'un autre donne le même 404 qu'une commande inexistante. */
export function findVisibleOrder(db: DatabaseSync, user: AuthUser, orderId: number): OrderRow {
  const { where, params } = visibleOrders(user)
  const row = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ? AND ${where}`).get(orderId, ...params) as OrderRow | undefined
  if (!row) throw notFound(`La commande ${orderId} n'existe pas.`)
  return row
}
