import type { AuthUser, PartnerAccess } from '../utils/jwt'

declare module 'h3' {
  interface H3EventContext {
    user?: AuthUser
    partner?: PartnerAccess
  }
}

/**
 * Contrôle d'accès, après le compteur (1.rate-limit) et avant toutes les routes :
 * 401 si on ne sait pas qui appelle, 403 si son rôle ou son jeton partenaire n'a pas le droit. Les règles sont dans utils/routeRules.ts.
 */
export default defineEventHandler(async (event) => {
  // « //v1/orders » ou « /v1/orders/ » ne doivent pas contourner le contrôle.
  const path = event.path.split('?')[0]!.replace(/\/+/g, '/').replace(/(.)\/$/, '$1')
  if (path !== '/v1' && !path.startsWith('/v1/')) return

  const rule = findRule(event.method, path)
  if (rule === 'public') return

  const token = /^Bearer ([^\s]+)$/i.exec(getHeader(event, 'authorization') ?? '')?.[1]
  const caller = token ? await verifyToken(token) : null
  const revoked = !!caller && 'scope' in caller && !isPartnerTokenActive(caller.tokenId)
  if (!caller || revoked) {
    setResponseHeader(event, 'WWW-Authenticate', 'Bearer')
    throw unauthorized(token ? 'Le jeton est invalide ou expiré, reconnectez-vous.' : 'Un jeton est nécessaire : connectez-vous avec POST /v1/login.')
  }

  if (!rule) throw notFound(`Aucune route ne correspond à ${event.method} ${path}.`)
  if ('scope' in caller) {
    if (!rule.includes(caller.scope)) throw forbidden('Ce jeton partenaire permet seulement de lire des commandes.')
    event.context.partner = caller
    return
  }
  if (!rule.includes(caller.role)) throw forbidden(`Cette action est réservée au rôle : ${rule.filter(r => r !== 'orders:read').join(', ')}.`)
  event.context.user = caller
})
