import { createHash, randomBytes } from 'node:crypto'

/**
 * Applications partenaires connues. L'adresse de retour est fixée ici, jamais lue dans la requête :
 * sinon un pirate se ferait envoyer le code chez lui. StatMiam est une démo servie par ce projet.
 */
const PARTNER_APPS = [{ id: 'statmiam', name: 'StatMiam', redirectUri: '/partenaire' }]

const CODE_LIFETIME_MS = 60_000
const MAX_PENDING = 1000

interface PendingCode {
  appId: string
  userId: number
  codeChallenge: string
  expiresAt: number
}

/** Codes en attente d'échange, en mémoire : ils ne vivent qu'une minute. Seule leur empreinte est gardée. */
const pending = new Map<string, PendingCode>()

const sha256 = (text: string) => createHash('sha256').update(text).digest('base64url')

export function findPartnerApp(id: unknown) {
  const app = PARTNER_APPS.find(a => a.id === id)
  if (!app) throw notFound('Cette application partenaire n\'existe pas.')
  return app
}

/** Le client a dit oui : un code à usage unique, lié au défi PKCE de l'application qui a fait la demande. */
export function createCode(appId: string, userId: number, codeChallenge: string): string {
  const now = Date.now()
  for (const [key, entry] of pending) if (entry.expiresAt <= now) pending.delete(key)
  if (pending.size >= MAX_PENDING) pending.delete(pending.keys().next().value!)

  const code = randomBytes(32).toString('base64url')
  pending.set(sha256(code), { appId, userId, codeChallenge, expiresAt: now + CODE_LIFETIME_MS })
  return code
}

/** Échange le code. Il est détruit au premier essai, même raté : on ne peut ni le rejouer ni chercher le bon « verifier ». */
export function consumeCode(appId: string, code: string, codeVerifier: string): number | null {
  const key = sha256(code)
  const entry = pending.get(key)
  pending.delete(key)
  if (!entry || entry.expiresAt <= Date.now() || entry.appId !== appId || entry.codeChallenge !== sha256(codeVerifier)) return null
  return entry.userId
}
