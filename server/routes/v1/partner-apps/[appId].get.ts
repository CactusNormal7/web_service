/** GET /v1/partner-apps/{appId} — le nom de l'application, à afficher sur l'écran d'autorisation. */
export default defineEventHandler((event) => {
  const { id, name, redirectUri } = findPartnerApp(getRouterParam(event, 'appId'))
  return { id, name, redirectUri, scope: 'orders:read' }
})
