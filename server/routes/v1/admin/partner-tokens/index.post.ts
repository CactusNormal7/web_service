/** POST /v1/admin/partner-tokens — donne à un partenaire la lecture des commandes d'un restaurant. Le jeton n'est montré qu'ici. */
export default defineEventHandler(async (event) => {
  const { partner, restaurantId } = jsonObject(await readJson(event))
  if (typeof partner !== 'string' || partner.trim() === '' || partner.trim().length > 80) {
    throw unprocessable('« partner » est obligatoire (80 caractères maximum).')
  }
  if (typeof restaurantId !== 'number' || !Number.isSafeInteger(restaurantId) || !useDb().prepare('SELECT 1 FROM restaurants WHERE id = ?').get(restaurantId)) {
    throw unprocessable('« restaurantId » doit être l\'identifiant d\'un restaurant existant.')
  }

  const token = await issuePartnerToken(partner.trim(), { restaurantId })
  setResponseStatus(event, 201)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return token
})
