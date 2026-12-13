import { toOrderDtos } from '../../../utils/orders'

/** GET /v1/orders/{orderId} — 404 si la commande n'existe pas ou n'est pas visible par l'utilisateur. */
export default defineEventHandler((event) => {
  const id = idParam(event, 'orderId')
  const db = useDb()
  return toOrderDtos(db, [findVisibleOrder(db, currentUser(event), id)])[0]
})
