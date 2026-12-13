interface NewUser {
  displayName: string
  email: string
  phone: string
  address: string
  password: string
}

function text(body: Record<string, unknown>, field: string, max: number): string {
  const value = body[field]
  if (typeof value !== 'string' || value.trim() === '') throw unprocessable(`« ${field} » est obligatoire et doit être un texte non vide.`)
  if (value.trim().length > max) throw unprocessable(`« ${field} » est trop long (${max} caractères maximum).`)
  return value.trim()
}

/** Seuls ces champs sont lus : un « role » envoyé par le client est ignoré. */
function validate(body: unknown): NewUser {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw unprocessable('Le corps doit être un objet JSON.')
  const input = body as Record<string, unknown>

  const displayName = text(input, 'displayName', 80)
  const email = text(input, 'email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw unprocessable('« email » n\'est pas une adresse valide.')
  const phone = text(input, 'phone', 20)
  const address = text(input, 'address', 200)

  const { password } = input
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw unprocessable('« password » doit contenir entre 12 et 128 caractères.')
  }
  return { displayName, email, phone, address, password }
}

/** POST /v1/users — inscription publique : crée toujours un compte « client ». */
export default defineEventHandler(async (event) => {
  const input = validate(await readJson(event))
  const passwordHash = await hashPassword(input.password)
  const createdAt = new Date().toISOString()

  let id: number
  try {
    const info = useDb()
      .prepare(`INSERT INTO users (display_name, email, phone, address, password_hash, role, created_at)
                VALUES (?, ?, ?, ?, ?, 'client', ?)`)
      .run(input.displayName, input.email, input.phone, input.address, passwordHash, createdAt)
    id = Number(info.lastInsertRowid)
  } catch (error) {
    // La contrainte UNIQUE de la base tranche, même si deux inscriptions arrivent en même temps.
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed: users.email')) {
      throw conflict('Un compte existe déjà avec cet e-mail.')
    }
    throw error
  }

  setResponseStatus(event, 201)
  setResponseHeader(event, 'Location', `/v1/users/${id}`)
  return { id, displayName: input.displayName, email: input.email, role: 'client', memberSince: createdAt }
})
