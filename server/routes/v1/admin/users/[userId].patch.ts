/** PATCH /v1/admin/users/{userId} — un admin promeut un compte en admin. Aucun autre champ n'est modifiable. */
export default defineEventHandler(async (event) => {
  const id = idParam(event, 'userId')
  const { role } = jsonObject(await readJson(event))
  if (role !== 'admin') throw unprocessable('« role » doit valoir « admin » : cette route sert seulement à promouvoir un compte.')

  const db = useDb()
  const { changes } = db.prepare('UPDATE users SET role = \'admin\' WHERE id = ?').run(id)
  if (Number(changes) === 0) throw notFound(`L'utilisateur ${id} n'existe pas.`)

  const user = db.prepare('SELECT id, display_name, email, role, created_at FROM users WHERE id = ?').get(id) as
    { id: number; display_name: string; email: string; role: string; created_at: string }
  return { id: user.id, displayName: user.display_name, email: user.email, role: user.role, memberSince: user.created_at }
})
