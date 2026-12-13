import type { AuthUser } from '../utils/jwt'

declare module 'h3' {
  interface H3EventContext {
    user?: AuthUser
  }
}

/** Les seules routes ouvertes sans jeton. Tout le reste de /v1 est fermé par défaut. */
const PUBLIC_ROUTES = ['POST /v1/login', 'POST /v1/users']

/** S'exécute après le compteur (1.rate-limit) et avant toutes les routes. */
export default defineEventHandler(async (event) => {
  // « //v1/orders » ne doit pas contourner le contrôle.
  const path = event.path.split('?')[0]!.replace(/\/+/g, '/')
  if (!path.startsWith('/v1/')) return
  if (PUBLIC_ROUTES.includes(`${event.method} ${path}`)) return

  const token = /^Bearer ([^\s]+)$/i.exec(getHeader(event, 'authorization') ?? '')?.[1]
  const user = token ? await verifyToken(token) : null
  if (!user) {
    setResponseHeader(event, 'WWW-Authenticate', 'Bearer')
    throw unauthorized(token ? 'Le jeton est invalide ou expiré, reconnectez-vous.' : 'Un jeton est nécessaire : connectez-vous avec POST /v1/login.')
  }
  event.context.user = user
})
