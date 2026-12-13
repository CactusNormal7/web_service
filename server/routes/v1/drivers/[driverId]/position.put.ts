/**
 * PUT /v1/drivers/{driverId}/position — le livreur envoie sa position (toutes les 5 s).
 * PUT car on remplace la position courante : renvoyer deux fois la même position ne change rien.
 */
export default defineEventHandler(async (event) => {
  const driverId = idParam(event, 'driverId')
  if (driverId !== currentUser(event).id) throw forbidden('Un livreur ne peut envoyer que sa propre position.')

  // Limite propre au livreur, vérifiée avant de lire le corps.
  const { allowed, retryAfter } = driverLimiter.hit(`driver:${driverId}`)
  if (!allowed) {
    setResponseHeader(event, 'Retry-After', String(retryAfter))
    throw tooManyRequests(retryAfter, `Le livreur ${driverId} envoie sa position trop souvent (${driverLimiter.max} par ${driverLimiter.windowMs / 1000} s maximum).`)
  }

  const body = await readJson(event) as Record<string, unknown> | null
  const lat = body?.lat
  const lng = body?.lng
  if (typeof lat !== 'number' || lat < -90 || lat > 90) throw unprocessable('« lat » doit être un nombre entre -90 et 90.')
  if (typeof lng !== 'number' || lng < -180 || lng > 180) throw unprocessable('« lng » doit être un nombre entre -180 et 180.')

  const position = { driverId, lat, lng, updatedAt: new Date().toISOString() }
  positions.set(driverId, position)
  return position
})
