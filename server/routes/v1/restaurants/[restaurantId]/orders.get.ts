/** GET /v1/restaurants/{restaurantId}/orders — les commandes d'un restaurant, pour l'admin ou le partenaire qui a un jeton pour ce restaurant. */
export default defineEventHandler((event) => {
  const restaurantId = idParam(event, 'restaurantId')
  const { partner } = event.context
  if (partner && partner.restaurantId !== restaurantId) throw forbidden('Ce jeton partenaire ne donne pas accès à ce restaurant.')
  return listOrders(event, restaurantId)
})
