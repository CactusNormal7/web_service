/** GET /v1/orders/{orderId}/payments — paiements d'une commande. */
export default defineEventHandler((event) => {
  const orderId = idParam(event, 'orderId')
  const db = useDb()
  findVisibleOrder(db, currentUser(event), orderId)

  const rows = db.prepare('SELECT response_body FROM payments WHERE order_id = ? ORDER BY id').all(orderId) as { response_body: string }[]
  return { data: rows.map(r => JSON.parse(r.response_body)) }
})
