/** Dans un LIKE, « % » et « _ » veulent dire « n'importe quoi » : on les neutralise pour chercher le texte exact. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&')

/** GET /v1/restaurants?q= — cherche les restaurants par nom, ou les liste tous sans « q ». */
export default defineEventHandler((event) => {
  const { limit, cursor } = pageParams(event)
  const { q } = getQuery(event)
  if (q !== undefined && (typeof q !== 'string' || q.trim() === '' || q.length > 50)) {
    throw unprocessable('« q » doit contenir entre 1 et 50 caractères.')
  }

  // Requête préparée : le texte cherché est envoyé à part, il ne peut pas devenir du SQL.
  const rows = useDb()
    .prepare('SELECT id, name, city FROM restaurants WHERE name LIKE ? ESCAPE \'\\\' AND id > ? ORDER BY id LIMIT ?')
    .all(`%${escapeLike(q?.trim() ?? '')}%`, cursor ?? 0, limit + 1) as { id: number; name: string; city: string }[]

  const page = rows.slice(0, limit)
  return {
    data: page.map(r => ({ id: r.id, name: r.name, city: r.city })),
    page: { limit, nextCursor: rows.length > limit ? encodeCursor(page.at(-1)!.id) : null },
  }
})
