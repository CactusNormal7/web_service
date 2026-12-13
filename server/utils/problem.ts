import type { H3Event } from 'h3'

/**
 * Lève une erreur au format Problem Details (RFC 9457).
 * Toutes les erreurs passent ensuite par server/error.ts qui écrit la même forme partout.
 */
export function problem(status: number, slug: string, title: string, detail: string) {
  return createError({ statusCode: status, data: { type: `/problems/${slug}`, title, detail } })
}

export const notFound = (detail: string) => problem(404, 'not-found', 'Ressource introuvable', detail)
export const badRequest = (detail: string) => problem(400, 'bad-request', 'Requête invalide', detail)
export const unauthorized = (detail: string) => problem(401, 'unauthorized', 'Non authentifié', detail)
export const forbidden = (detail: string) => problem(403, 'forbidden', 'Accès refusé', detail)
export const unprocessable = (detail: string) => problem(422, 'validation-error', 'Requête refusée', detail)
export const conflict = (detail: string) => problem(409, 'conflict', 'Conflit', detail)

/** Lit un identifiant entier positif dans l'URL, sinon 400. */
export function idParam(event: H3Event, name: string): number {
  const raw = getRouterParam(event, name) ?? ''
  const id = Number(raw)
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id < 1) {
    throw badRequest(`Le paramètre « ${name} » doit être un entier positif (reçu : « ${raw} »).`)
  }
  return id
}

/** Lit le corps JSON. Un JSON illisible donne un 400 propre, jamais un 500. */
export async function readJson(event: H3Event): Promise<unknown> {
  const raw = await readRawBody(event, 'utf8')
  if (!raw || raw.trim() === '') throw badRequest('Le corps de la requête est vide, un objet JSON est attendu.')
  try {
    return JSON.parse(raw)
  } catch {
    throw badRequest('Le corps de la requête n\'est pas un JSON valide.')
  }
}
