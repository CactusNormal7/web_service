interface PaymentRow {
  order_id: number
  response_status: number
  response_body: string
}

/**
 * POST /v1/orders/{orderId}/payments — Idempotency-Key obligatoire.
 * Même clé = même réponse, aucun second débit.
 */
export default defineEventHandler((event) => {
  const user = currentUser(event)
  const orderId = idParam(event, 'orderId')

  const key = getHeader(event, 'idempotency-key')?.trim()
  if (!key) {
    throw badRequest('L\'en-tête « Idempotency-Key » est obligatoire pour payer : générez une clé unique (UUID) et renvoyez la même à chaque nouvel essai.')
  }
  if (key.length < 8 || key.length > 255) throw badRequest('« Idempotency-Key » doit faire entre 8 et 255 caractères.')

  const db = useDb()

  // Avant tout le reste, y compris le rejeu : la commande doit être celle de l'utilisateur.
  const order = findVisibleOrder(db, user, orderId)
  if (order.user_id !== user.id) throw forbidden('Seul le client qui a passé la commande peut la payer.')

  // 1. Clé déjà vue : on renvoie la réponse enregistrée, sans rien refaire.
  const previous = db.prepare('SELECT order_id, response_status, response_body FROM payments WHERE idempotency_key = ?').get(key) as PaymentRow | undefined
  if (previous) {
    if (previous.order_id !== orderId) {
      throw unprocessable('Cette Idempotency-Key a déjà servi pour une autre commande, utilisez une nouvelle clé.')
    }
    setResponseStatus(event, previous.response_status)
    setResponseHeader(event, 'Idempotent-Replayed', 'true')
    return JSON.parse(previous.response_body)
  }

  // 2. Nouvelle clé : payer, dans une seule transaction.
  if (order.status === 'paid') throw conflict(`La commande ${orderId} est déjà payée.`)

  const createdAt = new Date().toISOString()
  db.exec('BEGIN IMMEDIATE')
  try {
    const info = db
      .prepare('INSERT INTO payments (order_id, amount_cents, idempotency_key, response_status, response_body, created_at) VALUES (?, ?, ?, 201, \'\', ?)')
      .run(orderId, order.total_cents, key, createdAt)
    const payment = { id: Number(info.lastInsertRowid), orderId, amountCents: order.total_cents, currency: 'EUR', status: 'succeeded', createdAt }

    db.prepare('UPDATE payments SET response_body = ? WHERE id = ?').run(JSON.stringify(payment), payment.id)
    db.prepare('UPDATE orders SET status = \'paid\' WHERE id = ?').run(orderId)
    db.exec('COMMIT')

    setResponseStatus(event, 201)
    return payment
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
})
