import type { DatabaseSync } from 'node:sqlite'
import type { H3Event } from 'h3'
import type { AuthUser, PartnerAccess } from './jwt'
import { ORDER_COLUMNS, type OrderRow } from './orders'

/** Utilisateur du jeton vérifié. C'est la seule source de l'identité : jamais l'URL ni le corps. */
export function currentUser(event: H3Event): AuthUser {
  const user = event.context.user
  if (!user) throw unauthorized('Un jeton est nécessaire : connectez-vous avec POST /v1/login.')
  return user
}

/** Celui qui lit des commandes : un compte, ou un partenaire avec un jeton limité. */
export type Reader = AuthUser | PartnerAccess

export function currentReader(event: H3Event): Reader {
  return event.context.partner ?? currentUser(event)
}

/**
 * Condition SQL des commandes visibles : toutes pour l'admin, celles qu'il livre pour le livreur, les siennes pour le client,
 * celles du restaurant ou du client de son jeton pour un partenaire.
 */
export function visibleOrders(reader: Reader): { where: string; params: number[] } {
  if ('scope' in reader) {
    if (reader.restaurantId) return { where: 'restaurant_id = ?', params: [reader.restaurantId] }
    if (reader.userId) return { where: 'user_id = ?', params: [reader.userId] }
    return { where: '1 = 0', params: [] }
  }
  const user = reader
  switch (user.role) {
    case 'admin': return { where: '1 = 1', params: [] }
    case 'livreur': return { where: 'driver_id = ?', params: [user.id] }
    case 'client': return { where: 'user_id = ?', params: [user.id] }
    default: return { where: '1 = 0', params: [] }
  }
}

/** Cherche une commande parmi celles que l'appelant peut voir. Celle d'un autre donne le même 404 qu'une commande inexistante. */
export function findVisibleOrder(db: DatabaseSync, reader: Reader, orderId: number): OrderRow {
  const { where, params } = visibleOrders(reader)
  const row = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ? AND ${where}`).get(orderId, ...params) as OrderRow | undefined
  if (!row) throw notFound(`La commande ${orderId} n'existe pas.`)
  return row
}
