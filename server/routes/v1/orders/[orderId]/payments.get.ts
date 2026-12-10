/** GET /v1/orders/{orderId}/payments — paiements d'une commande. */
export default defineEventHandler((event) => {
  const orderId = idParam(event, 'orderId')
  const db = useDb()
  if (!db.prepare('SELECT 1 FROM orders WHERE id = ?').get(orderId)) throw notFound(`La commande ${orderId} n'existe pas.`)

  const rows = db.prepare('SELECT response_body FROM payments WHERE order_id = ? ORDER BY id').all(orderId) as { response_body: string }[]
  return { data: rows.map(r => JSON.parse(r.response_body)) }
})
