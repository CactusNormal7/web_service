/** GET /v1/authorizations — les accords que le client a donnés, sans les jetons. */
export default defineEventHandler(event => ({ data: listUserGrants(currentUser(event).id) }))
