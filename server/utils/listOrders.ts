import type { H3Event } from 'h3'
import { ORDER_COLUMNS, toOrderDtos, type OrderRow } from './orders'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

const encodeCursor = (id: number) => Buffer.from(String(id)).toString('base64url')
const decodeCursor = (cursor: string) => {
  const id = Number(Buffer.from(cursor, 'base64url').toString())
  if (!Number.isSafeInteger(id) || id < 1) throw badRequest('Le paramètre « cursor » est invalide, utilisez la valeur de page.nextCursor.')
  return id
}

/** Commandes visibles par l'utilisateur, paginées par curseur, jamais plus de MAX_LIMIT éléments. */
export function listOrders(event: H3Event) {
  const query = getQuery(event)

  let limit = DEFAULT_LIMIT
  if (query.limit !== undefined) {
    limit = Number(query.limit)
    if (!Number.isInteger(limit) || limit < 1) throw badRequest('Le paramètre « limit » doit être un entier ≥ 1.')
    limit = Math.min(limit, MAX_LIMIT)
  }
  const before = typeof query.cursor === 'string' ? decodeCursor(query.cursor) : null

  // La base ne lit que la page demandée (+1 ligne pour savoir s'il y a une suite).
  const db = useDb()
  const { where, params } = visibleOrders(currentUser(event))
  const rows = (before === null
    ? db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE ${where} ORDER BY id DESC LIMIT ?`).all(...params, limit + 1)
    : db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE ${where} AND id < ? ORDER BY id DESC LIMIT ?`).all(...params, before, limit + 1)
  ) as unknown as OrderRow[]

  const hasMore = rows.length > limit
  const page = rows.slice(0, limit)

  return {
    data: toOrderDtos(db, page),
    page: { limit, nextCursor: hasMore ? encodeCursor(page.at(-1)!.id) : null },
  }
}
