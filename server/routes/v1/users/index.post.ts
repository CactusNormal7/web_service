/** POST /v1/users — inscription publique : crée toujours un compte « client », un « role » envoyé est ignoré. */
export default defineEventHandler(async (event) => {
  const account = await createAccount(parseNewUser(jsonObject(await readJson(event))), 'client')
  setResponseStatus(event, 201)
  setResponseHeader(event, 'Location', `/v1/users/${account.id}`)
  return account
})
