/** POST /v1/authorizations — le client connecté donne son accord. Renvoie un code valable une minute, pas un jeton. */
export default defineEventHandler(async (event) => {
  const user = currentUser(event)
  const { appId, codeChallenge } = jsonObject(await readJson(event))
  const app = findPartnerApp(appId)
  if (typeof codeChallenge !== 'string' || !/^[\w-]{43}$/.test(codeChallenge)) {
    throw unprocessable('« codeChallenge » doit être une empreinte SHA-256 en base64url (PKCE).')
  }

  setResponseStatus(event, 201)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { code: createCode(app.id, user.id, codeChallenge), redirectUri: app.redirectUri }
})
