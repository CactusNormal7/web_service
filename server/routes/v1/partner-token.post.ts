/** POST /v1/partner-token — l'application échange le code contre un jeton limité aux commandes du client qui a dit oui. */
export default defineEventHandler(async (event) => {
  const { appId, code, codeVerifier } = jsonObject(await readJson(event))
  const app = findPartnerApp(appId)
  if (typeof code !== 'string' || typeof codeVerifier !== 'string' || code.length > 128 || codeVerifier.length < 43 || codeVerifier.length > 128) {
    throw unprocessable('« code » et « codeVerifier » (43 à 128 caractères) sont obligatoires.')
  }

  const userId = consumeCode(app.id, code, codeVerifier)
  if (userId === null) throw badRequest('Ce code est invalide, expiré ou déjà utilisé : recommencez la demande d\'autorisation.')

  setResponseStatus(event, 201)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return issuePartnerToken(app.name, { userId })
})
