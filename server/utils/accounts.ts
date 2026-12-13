import type { Role } from './jwt'

export interface NewUser {
  displayName: string
  email: string
  phone: string
  address: string
  password: string
}

export function jsonObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw unprocessable('Le corps doit être un objet JSON.')
  return body as Record<string, unknown>
}

function text(body: Record<string, unknown>, field: string, max: number): string {
  const value = body[field]
  if (typeof value !== 'string' || value.trim() === '') throw unprocessable(`« ${field} » est obligatoire et doit être un texte non vide.`)
  if (value.trim().length > max) throw unprocessable(`« ${field} » est trop long (${max} caractères maximum).`)
  return value.trim()
}

const displayNameOf = (body: Record<string, unknown>) => text(body, 'displayName', 80)
const addressOf = (body: Record<string, unknown>) => text(body, 'address', 200)

function phoneOf(body: Record<string, unknown>): string {
  const phone = text(body, 'phone', 20)
  if (!/^\+?\d[\d ]{4,17}\d$/.test(phone)) throw unprocessable('« phone » doit être un numéro de téléphone (chiffres et espaces, « + » possible au début).')
  return phone
}

/** Champs modifiables d'un profil. Un champ absent ne change pas, un champ non prévu est ignoré. */
export function parseProfileChanges(input: Record<string, unknown>) {
  const changes = {
    displayName: input.displayName === undefined ? undefined : displayNameOf(input),
    phone: input.phone === undefined ? undefined : phoneOf(input),
    address: input.address === undefined ? undefined : addressOf(input),
  }
  if (Object.values(changes).every(v => v === undefined)) {
    throw unprocessable('Aucun champ modifiable dans la requête : « displayName », « phone » ou « address » attendu.')
  }
  return changes
}

/** Seuls ces champs sont lus. Le rôle n'en fait pas partie : c'est la route qui le décide. */
export function parseNewUser(input: Record<string, unknown>): NewUser {
  const displayName = displayNameOf(input)
  const email = text(input, 'email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw unprocessable('« email » n\'est pas une adresse valide.')
  const phone = phoneOf(input)
  const address = addressOf(input)

  const { password } = input
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw unprocessable('« password » doit contenir entre 12 et 128 caractères.')
  }
  return { displayName, email, phone, address, password }
}

/** Enregistre le compte et renvoie ce qu'on peut montrer : jamais le mot de passe ni son hachage. */
export async function createAccount(input: NewUser, role: Role) {
  const passwordHash = await hashPassword(input.password)
  const memberSince = new Date().toISOString()
  try {
    const info = useDb()
      .prepare(`INSERT INTO users (display_name, email, phone, address, password_hash, role, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(input.displayName, input.email, input.phone, input.address, passwordHash, role, memberSince)
    return { id: Number(info.lastInsertRowid), displayName: input.displayName, email: input.email, role, memberSince }
  } catch (error) {
    // La contrainte UNIQUE de la base tranche, même si deux inscriptions arrivent en même temps.
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed: users.email')) {
      throw conflict('Un compte existe déjà avec cet e-mail.')
    }
    throw error
  }
}
