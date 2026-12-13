import { SignJWT, jwtVerify } from 'jose'

export type Role = 'client' | 'livreur' | 'admin'
const ROLES: readonly string[] = ['client', 'livreur', 'admin']

export interface AuthUser {
  id: number
  role: Role
}

const ALGORITHM = 'HS256'
const MAX_TTL_S = 900

/** Durée de vie du jeton : 15 minutes au plus. JWT_TTL_S permet de la raccourcir pour tester l'expiration. */
export function tokenTtl(): number {
  const ttl = Number(process.env.JWT_TTL_S)
  return Number.isInteger(ttl) && ttl > 0 ? Math.min(ttl, MAX_TTL_S) : MAX_TTL_S
}

/** Clé de signature. Absente ou trop courte : erreur, jamais de clé par défaut. */
export function jwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET ?? ''
  if (secret.length < 32) {
    throw new Error('JWT_SECRET est absent ou trop court (32 caractères minimum). Générez-en un avec « openssl rand -hex 32 » et mettez-le dans .env.')
  }
  return new TextEncoder().encode(secret)
}

/** Le jeton ne contient que l'identifiant, le rôle et les dates : tout le monde peut lire son contenu. */
export function signToken(user: AuthUser): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: ALGORITHM, typ: 'JWT' })
    .setSubject(String(user.id))
    .setIssuedAt(now)
    .setExpirationTime(now + tokenTtl())
    .sign(jwtSecret())
}

/** Vérifie l'algorithme, la signature et l'expiration AVANT de lire le contenu. Renvoie null si le jeton est refusé. */
export async function verifyToken(token: string): Promise<AuthUser | null> {
  const secret = jwtSecret()
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM], requiredClaims: ['sub', 'exp'] })
    const id = Number(payload.sub)
    if (!Number.isSafeInteger(id) || id < 1 || !ROLES.includes(payload.role as string)) return null
    return { id, role: payload.role as Role }
  } catch {
    return null
  }
}
