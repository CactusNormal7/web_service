/** GET /v1/drivers/{driverId}/position — le client suit le livreur de sa commande en cours. */
export default defineEventHandler((event) => {
  const driverId = idParam(event, 'driverId')
  const position = canSeeDriver(useDb(), currentUser(event), driverId) ? positions.get(driverId) : undefined
  if (!position) throw notFound(`Le livreur ${driverId} n'a pas de position disponible.`)
  return position
})
