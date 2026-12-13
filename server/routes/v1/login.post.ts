import type { Role } from '../../utils/jwt'

/** POST /v1/login — échange un e-mail et un mot de passe contre un jeton signé de 15 minutes au plus. */
export default defineEventHandler(async (event) => {
  const body = await readJson(event)
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw unprocessable('Le corps doit être un objet JSON.')
  const { email, password } = body as Record<string, unknown>
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || password.length > 128) {
    throw unprocessable('« email » et « password » sont obligatoires et doivent être des textes (128 caractères maximum pour le mot de passe).')
  }

  const user = useDb().prepare('SELECT id, role, password_hash FROM users WHERE email = ?').get(email.trim().toLowerCase()) as
    { id: number; role: Role; password_hash: string } | undefined

  // Compte inconnu : un hachage est calculé quand même, pour que le temps de réponse ne dise pas si le compte existe.
  const valid = await verifyPassword(password, user?.password_hash)
  if (!user || !valid) throw unauthorized('Identifiants incorrects.')

  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { accessToken: await signToken({ id: user.id, role: user.role }), tokenType: 'Bearer', expiresIn: tokenTtl() }
})
