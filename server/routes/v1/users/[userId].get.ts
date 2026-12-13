/**
 * GET /v1/users/{userId} — son propre profil (tous pour l'admin). Celui d'un autre donne le même 404 qu'un compte inexistant.
 * Liste blanche : on ne sélectionne même pas email, téléphone, adresse ni hash.
 */
export default defineEventHandler((event) => {
  const id = idParam(event, 'userId')
  const me = currentUser(event)
  if (me.role !== 'admin' && me.id !== id) throw notFound(`L'utilisateur ${id} n'existe pas.`)

  const user = useDb().prepare('SELECT id, display_name, created_at FROM users WHERE id = ?').get(id) as
    { id: number; display_name: string; created_at: string } | undefined
  if (!user) throw notFound(`L'utilisateur ${id} n'existe pas.`)

  return { id: user.id, displayName: user.display_name, memberSince: user.created_at }
})
