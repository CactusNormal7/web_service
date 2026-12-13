import { argon2, argon2Sync, randomBytes } from 'node:crypto'

// Argon2id natif dans Node (≥ 24.7), réglages minimaux conseillés par l'OWASP : 19 Mio de mémoire, 2 passes.
const MEMORY_KIB = 19_456
const PASSES = 2
const PARALLELISM = 1
const TAG_LENGTH = 32

const params = (password: string, nonce: Buffer) =>
  ({ message: password, nonce, parallelism: PARALLELISM, tagLength: TAG_LENGTH, memory: MEMORY_KIB, passes: PASSES })

const b64 = (b: Buffer) => b.toString('base64').replace(/=+$/, '')

/** Format standard : les réglages et le sel sont rangés avec le hash, il le faut pour vérifier plus tard. */
const encode = (nonce: Buffer, hash: Buffer) =>
  `$argon2id$v=19$m=${MEMORY_KIB},t=${PASSES},p=${PARALLELISM}$${b64(nonce)}$${b64(hash)}`

/** Version asynchrone pour les routes : le calcul est lent exprès, il ne doit pas bloquer les autres requêtes. */
export function hashPassword(password: string): Promise<string> {
  const nonce = randomBytes(16)
  return new Promise((resolve, reject) => {
    argon2('argon2id', params(password, nonce), (error, hash) => error ? reject(error) : resolve(encode(nonce, hash)))
  })
}

/** Version synchrone, réservée à la création des comptes de démo au démarrage. */
export function hashPasswordSync(password: string): string {
  const nonce = randomBytes(16)
  return encode(nonce, argon2Sync('argon2id', params(password, nonce)))
}
