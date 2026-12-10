/**
 * Compteur à l'entrée : s'exécute avant toutes les routes /v1,
 * donc une requête refusée ne touche jamais la base de données.
 */
export default defineEventHandler((event) => {
  if (!event.path.startsWith('/v1/')) return

  // Un client = sa clé d'API si elle est fournie (une école derrière une seule IP n'est pas bloquée en entier), sinon son IP.
  const apiKey = getHeader(event, 'x-api-key')?.trim()
  const client = apiKey ? `key:${apiKey}` : `ip:${getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'}`

  const { allowed, remaining, retryAfter } = apiLimiter.hit(client)
  setResponseHeaders(event, {
    'RateLimit-Limit': String(apiLimiter.max),
    'RateLimit-Remaining': String(remaining),
  })

  if (!allowed) {
    setResponseHeader(event, 'Retry-After', String(retryAfter))
    throw tooManyRequests(retryAfter, `Limite de ${apiLimiter.max} requêtes par ${apiLimiter.windowMs / 1000} s atteinte pour ce client.`)
  }
})
