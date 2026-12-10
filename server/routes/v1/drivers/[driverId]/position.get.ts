/** GET /v1/drivers/{driverId}/position — le client suit son livreur. */
export default defineEventHandler((event) => {
  const driverId = driverIdParam(event)
  const position = positions.get(driverId)
  if (!position) throw notFound(`Le livreur ${driverId} n'a encore envoyé aucune position.`)
  return position
})
