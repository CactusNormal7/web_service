/**
 * PATCH /v1/users/{userId} — modifier son propre profil. Celui d'un autre donne un 404, même pour un admin.
 * Seuls displayName, phone et address sont lus : un « role » envoyé est ignoré.
 */
export default defineEventHandler(async (event) => {
  const id = idParam(event, 'userId')
  if (id !== currentUser(event).id) throw notFound(`L'utilisateur ${id} n'existe pas.`)
  const { displayName, phone, address } = parseProfileChanges(jsonObject(await readJson(event)))

  const db = useDb()
  const { changes } = db
    .prepare(`UPDATE users SET display_name = COALESCE(?, display_name), phone = COALESCE(?, phone), address = COALESCE(?, address)
              WHERE id = ?`)
    .run(displayName ?? null, phone ?? null, address ?? null, id)
  if (Number(changes) === 0) throw notFound(`L'utilisateur ${id} n'existe pas.`)

  const user = db.prepare('SELECT id, display_name, phone, address, role, created_at FROM users WHERE id = ?').get(id) as
    { id: number; display_name: string; phone: string; address: string; role: string; created_at: string }
  return { id: user.id, displayName: user.display_name, phone: user.phone, address: user.address, role: user.role, memberSince: user.created_at }
})
