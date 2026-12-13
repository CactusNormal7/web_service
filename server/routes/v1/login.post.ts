import type { H3Event } from 'h3'
import type { Role } from '../../utils/jwt'

function refuse(event: H3Event, retryAfter: number): never {
  setResponseHeader(event, 'Retry-After', String(retryAfter))
  throw tooManyRequests(retryAfter, 'Trop de tentatives de connexion.')
}

/**
 * POST /v1/login — échange un e-mail et un mot de passe contre un jeton signé de 15 minutes au plus.
 * Après 5 échecs sur un compte (ou 20 depuis une adresse IP) : 429 pendant 15 minutes, même avec le bon mot de passe.
 */
export default defineEventHandler(async (event) => {
  const body = await readJson(event)
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw unprocessable('Le corps doit être un objet JSON.')
  const { email, password } = body as Record<string, unknown>
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || password.length > 128) {
    throw unprocessable('« email » et « password » sont obligatoires et doivent être des textes (128 caractères maximum pour le mot de passe).')
  }

  const account = email.trim().toLowerCase()
  if (account.length > 254) throw unprocessable('« email » est trop long (254 caractères maximum).')

  // Adresse réelle de la connexion : X-Api-Key et X-Forwarded-For sont écrits par le client, il pourrait en changer à chaque essai.
  const ip = getRequestIP(event) ?? 'inconnue'
  const ipWait = ipGuard.reserve(ip)
  if (ipWait > 0) refuse(event, ipWait)
  const accountWait = accountGuard.reserve(account)
  if (accountWait > 0) {
    ipGuard.release(ip)
    refuse(event, accountWait)
  }

  const user = useDb().prepare('SELECT id, role, password_hash FROM users WHERE email = ?').get(account) as
    { id: number; role: Role; password_hash: string } | undefined

  // Compte inconnu : un hachage est calculé quand même, pour que le temps de réponse ne dise pas si le compte existe.
  const valid = await verifyPassword(password, user?.password_hash)
  if (!user || !valid) {
    // En JSON : un e-mail contenant un retour à la ligne ne peut pas fabriquer une fausse ligne. Jamais le mot de passe essayé.
    const failures = accountGuard.failures(account)
    console.warn(JSON.stringify({ event: 'login_failed', at: new Date().toISOString(), email: account, ip, failures, locked: failures >= accountGuard.max }))
    throw unauthorized('Identifiants incorrects.')
  }
  accountGuard.reset(account)
  ipGuard.release(ip)

  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { accessToken: await signToken({ id: user.id, role: user.role }), tokenType: 'Bearer', expiresIn: tokenTtl() }
})
