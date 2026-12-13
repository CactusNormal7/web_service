/** DELETE /v1/authorizations/{tokenId} — le client retire son accord : le jeton du partenaire est refusé tout de suite. */
export default defineEventHandler((event) => {
  if (!revokeUserGrant(getRouterParam(event, 'tokenId') ?? '', currentUser(event).id)) throw notFound('Cet accord n\'existe pas.')
  return sendNoContent(event)
})
