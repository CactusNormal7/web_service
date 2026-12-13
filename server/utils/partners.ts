import { randomUUID } from 'node:crypto'

const LIFETIME_DAYS = 30

interface PartnerTokenRow {
  id: string
  partner: string
  restaurant_id: number | null
  user_id: number | null
  created_at: string
  expires_at: string
  revoked_at: string | null
}

const toDto = (row: PartnerTokenRow) => ({
  id: row.id,
  partner: row.partner,
  scope: 'orders:read' as const,
  ...(row.restaurant_id !== null ? { restaurantId: row.restaurant_id } : { userId: row.user_id }),
  createdAt: row.created_at,
  expiresAt: row.expires_at,
  revokedAt: row.revoked_at,
})

/** Émet un jeton de lecture limité à un restaurant ou à un client. Le jeton lui-même n'est pas enregistré, seulement sa fiche. */
export async function issuePartnerToken(partner: string, limit: { restaurantId: number } | { userId: number }) {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + LIFETIME_DAYS * 24 * 3600 * 1000)
  const row: PartnerTokenRow = {
    id: randomUUID(),
    partner,
    restaurant_id: 'restaurantId' in limit ? limit.restaurantId : null,
    user_id: 'userId' in limit ? limit.userId : null,
    created_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    revoked_at: null,
  }
  const accessToken = await signPartnerToken(partner, { tokenId: row.id, scope: 'orders:read', ...limit }, expiresAt)
  useDb()
    .prepare('INSERT INTO partner_tokens (id, partner, restaurant_id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(row.id, row.partner, row.restaurant_id, row.user_id, row.created_at, row.expires_at)
  return { ...toDto(row), accessToken, tokenType: 'Bearer' as const }
}

/** Lu à chaque requête d'un partenaire : un accès retiré est refusé tout de suite, sans attendre l'expiration. */
export function isPartnerTokenActive(tokenId: string): boolean {
  return !!useDb().prepare('SELECT 1 FROM partner_tokens WHERE id = ? AND revoked_at IS NULL').get(tokenId)
}

/** Accès donnés par l'admin (limités à un restaurant). */
export function listRestaurantTokens() {
  const rows = useDb().prepare('SELECT * FROM partner_tokens WHERE restaurant_id IS NOT NULL ORDER BY created_at DESC LIMIT 100').all()
  return (rows as unknown as PartnerTokenRow[]).map(toDto)
}

/** Retire un accès donné par l'admin. Les autres partenaires ne sont pas touchés. Renvoie false s'il n'existe pas. */
export function revokeRestaurantToken(tokenId: string): boolean {
  const { changes } = useDb()
    .prepare('UPDATE partner_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE id = ? AND restaurant_id IS NOT NULL')
    .run(new Date().toISOString(), tokenId)
  return Number(changes) > 0
}

/** Accès que ce client a donnés lui-même. */
export function listUserGrants(userId: number) {
  const rows = useDb().prepare('SELECT * FROM partner_tokens WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').all(userId)
  return (rows as unknown as PartnerTokenRow[]).map(toDto)
}

/** Le client retire son accord. Le propriétaire est dans la requête : on ne retire pas l'accord d'un autre. */
export function revokeUserGrant(tokenId: string, userId: number): boolean {
  const { changes } = useDb()
    .prepare('UPDATE partner_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE id = ? AND user_id = ?')
    .run(new Date().toISOString(), tokenId, userId)
  return Number(changes) > 0
}
