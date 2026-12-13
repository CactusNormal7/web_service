import type { H3Event } from 'h3'
import { ORDER_COLUMNS, toOrderDtos, type OrderRow } from './orders'

/** Commandes visibles par l'appelant, de la plus récente à la plus ancienne, paginées par curseur. « restaurantId » réduit encore la liste. */
export function listOrders(event: H3Event, restaurantId: number | null = null) {
  const { limit, cursor } = pageParams(event)

  // La base ne lit que la page demandée (+1 ligne pour savoir s'il y a une suite).
  const db = useDb()
  const { where, params } = visibleOrders(currentReader(event))
  const rows = db
    .prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE ${where} AND (? IS NULL OR restaurant_id = ?) AND id < ? ORDER BY id DESC LIMIT ?`)
    .all(...params, restaurantId, restaurantId, cursor ?? Number.MAX_SAFE_INTEGER, limit + 1) as unknown as OrderRow[]

  const page = rows.slice(0, limit)
  return {
    data: toOrderDtos(db, page),
    page: { limit, nextCursor: rows.length > limit ? encodeCursor(page.at(-1)!.id) : null },
  }
}
