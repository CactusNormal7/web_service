import type { H3Event } from 'h3'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

export const encodeCursor = (id: number) => Buffer.from(String(id)).toString('base64url')

function decodeCursor(cursor: string): number {
  const id = Number(Buffer.from(cursor, 'base64url').toString())
  if (!Number.isSafeInteger(id) || id < 1) throw badRequest('Le paramètre « cursor » est invalide, utilisez la valeur de page.nextCursor.')
  return id
}

/** Lit « limit » (20 par défaut, ramené à 100 au plus) et « cursor » dans l'URL. */
export function pageParams(event: H3Event): { limit: number; cursor: number | null } {
  const query = getQuery(event)
  let limit = DEFAULT_LIMIT
  if (query.limit !== undefined) {
    limit = Number(query.limit)
    if (!Number.isInteger(limit) || limit < 1) throw badRequest('Le paramètre « limit » doit être un entier ≥ 1.')
    limit = Math.min(limit, MAX_LIMIT)
  }
  return { limit, cursor: typeof query.cursor === 'string' ? decodeCursor(query.cursor) : null }
}
