import type { Role, Scope } from './jwt'

/** Les rôles des comptes, et le droit (« scope ») des jetons partenaires : sans lui dans la liste, un partenaire reçoit 403. */
type Rule = 'public' | (Role | Scope)[]

/**
 * Qui peut appeler quoi : la seule liste à tenir à jour.
 * Une route absente est refusée, même si son fichier existe : un oubli ferme la route au lieu de l'ouvrir.
 */
export const ROUTE_RULES: Record<string, Rule> = {
  'POST /v1/login': 'public',
  'POST /v1/users': 'public',
  // Le partenaire n'a pas encore de jeton : c'est le code à usage unique qui prouve l'accord du client.
  'POST /v1/partner-token': 'public',

  'GET /v1/users/:userId': ['client', 'livreur', 'admin'],
  'PATCH /v1/users/:userId': ['client', 'livreur', 'admin'],
  'GET /v1/orders': ['client', 'livreur', 'admin', 'orders:read'],
  'GET /v1/orders/:orderId': ['client', 'livreur', 'admin', 'orders:read'],
  'PATCH /v1/orders/:orderId': ['livreur'],
  'GET /v1/orders/:orderId/payments': ['client', 'livreur', 'admin'],
  'POST /v1/orders/:orderId/payments': ['client'],
  'GET /v1/restaurants': ['client', 'livreur', 'admin'],
  'GET /v1/restaurants/:restaurantId/orders': ['admin', 'orders:read'],
  'POST /v1/restaurants/:restaurantId/orders': ['client'],

  'GET /v1/drivers/:driverId/position': ['client', 'livreur', 'admin'],
  'PUT /v1/drivers/:driverId/position': ['livreur'],

  'GET /v1/partner-apps/:appId': ['client'],
  'GET /v1/authorizations': ['client'],
  'POST /v1/authorizations': ['client'],
  'DELETE /v1/authorizations/:tokenId': ['client'],

  'GET /v1/admin/orders': ['admin'],
  'POST /v1/admin/users': ['admin'],
  'PATCH /v1/admin/users/:userId': ['admin'],
  'GET /v1/admin/partner-tokens': ['admin'],
  'POST /v1/admin/partner-tokens': ['admin'],
  'DELETE /v1/admin/partner-tokens/:tokenId': ['admin'],
}

const COMPILED = Object.entries(ROUTE_RULES).map(([route, rule]) => ({
  pattern: new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`),
  rule,
}))

/** Règle d'une requête, ou undefined si aucune route déclarée ne correspond. */
export function findRule(method: string, path: string): Rule | undefined {
  return COMPILED.find(({ pattern }) => pattern.test(`${method} ${path}`))?.rule
}
