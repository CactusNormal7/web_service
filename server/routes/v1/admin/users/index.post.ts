/** POST /v1/admin/users — un admin crée un compte admin ou livreur. Les clients passent par l'inscription. */
export default defineEventHandler(async (event) => {
  const input = jsonObject(await readJson(event))
  const { role } = input
  if (role !== 'admin' && role !== 'livreur') throw unprocessable('« role » doit être « admin » ou « livreur ».')

  const account = await createAccount(parseNewUser(input), role)
  setResponseStatus(event, 201)
  setResponseHeader(event, 'Location', `/v1/users/${account.id}`)
  return account
})
