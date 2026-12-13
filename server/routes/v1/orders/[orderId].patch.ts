import { toOrderDtos } from '../../../utils/orders'

/** PATCH /v1/orders/{orderId} — le livreur marque « livrée » une commande qui lui est attribuée. */
export default defineEventHandler(async (event) => {
  const user = currentUser(event)
  const id = idParam(event, 'orderId')
  const { status } = jsonObject(await readJson(event))
  if (status !== 'delivered') throw unprocessable('« status » doit valoir « delivered ».')

  const db = useDb()
  const order = findVisibleOrder(db, user, id)
  if (order.status !== 'paid') throw conflict(`La commande ${id} n'est pas payée, elle ne peut pas être livrée.`)

  // Déjà livrée : rien ne change, la première date de livraison est gardée.
  db.prepare('UPDATE orders SET delivered_at = ? WHERE id = ? AND driver_id = ? AND delivered_at IS NULL')
    .run(new Date().toISOString(), id, user.id)
  return toOrderDtos(db, [findVisibleOrder(db, user, id)])[0]
})
