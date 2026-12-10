import type { NitroErrorHandler } from 'nitropack'

/**
 * Point de sortie unique des erreurs : toujours du Problem Details (RFC 9457).
 * Une erreur inattendue donne un 500 générique, sans fuite de stack trace.
 */
const errorHandler: NitroErrorHandler = (error, event) => {
  const status = error.statusCode || 500
  const data = (error.data ?? {}) as { type?: string; title?: string; detail?: string }
  const expected = status < 500 && !!data.type

  if (status >= 500) console.error(error)

  const body = expected
    ? { type: data.type, title: data.title, status, detail: data.detail }
    : status === 404
      ? { type: '/problems/not-found', title: 'Ressource introuvable', status, detail: `Aucune route ne correspond à ${event.method} ${event.path.split('?')[0]}.` }
      : status < 500
        ? { type: '/problems/bad-request', title: 'Requête invalide', status, detail: error.statusMessage || 'Requête invalide.' }
        : { type: '/problems/internal', title: 'Erreur interne', status: 500, detail: 'Une erreur inattendue est survenue, réessayez plus tard.' }

  setResponseStatus(event, body.status)
  setResponseHeader(event, 'Content-Type', 'application/problem+json')
  return send(event, JSON.stringify({ ...body, instance: event.path.split('?')[0] }))
}

export default errorHandler
