/** DELETE /v1/admin/partner-tokens/{tokenId} — retire l'accès d'un partenaire, tout de suite. */
export default defineEventHandler((event) => {
  if (!revokeRestaurantToken(getRouterParam(event, 'tokenId') ?? '')) throw notFound('Cet accès partenaire n\'existe pas.')
  return sendNoContent(event)
})
