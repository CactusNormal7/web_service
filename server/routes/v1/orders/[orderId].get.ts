import { ORDER_COLUMNS, toOrderDtos, type OrderRow } from '../../../utils/orders'

/** GET /v1/orders/{orderId} */
export default defineEventHandler((event) => {
  const id = idParam(event, 'orderId')
  const db = useDb()
  const row = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ?`).get(id) as OrderRow | undefined
  if (!row) throw notFound(`La commande ${id} n'existe pas.`)
  return toOrderDtos(db, [row])[0]
})
