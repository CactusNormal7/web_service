import type { DatabaseSync } from 'node:sqlite'

export interface OrderRow {
  id: number
  user_id: number
  restaurant_id: number
  status: 'pending' | 'paid'
  total_cents: number
  subtotal_cents: number
  discount_cents: number
  promo_code: string | null
  created_at: string
  delivered_at: string | null
}

interface ItemRow {
  order_id: number
  dish_id: number
  name: string
  unit_price_cents: number
  quantity: number
}

export const ORDER_COLUMNS = 'id, user_id, restaurant_id, status, total_cents, subtotal_cents, discount_cents, promo_code, created_at, delivered_at'

/** Transforme des lignes SQL en réponses JSON (liste blanche des champs exposés). */
export function toOrderDtos(db: DatabaseSync, rows: OrderRow[]) {
  if (rows.length === 0) return []

  // Une seule requête pour les lignes de toutes les commandes de la page (pas de N+1).
  const placeholders = rows.map(() => '?').join(',')
  const items = db
    .prepare(`SELECT order_id, dish_id, name, unit_price_cents, quantity FROM order_items WHERE order_id IN (${placeholders})`)
    .all(...rows.map(r => r.id)) as unknown as ItemRow[]

  return rows.map(row => ({
    id: row.id,
    restaurantId: row.restaurant_id,
    userId: row.user_id,
    status: row.delivered_at ? 'delivered' as const : row.status,
    items: items
      .filter(i => i.order_id === row.id)
      .map(i => ({ dishId: i.dish_id, name: i.name, unitPriceCents: i.unit_price_cents, quantity: i.quantity })),
    totalCents: row.total_cents,
    currency: 'EUR' as const,
    createdAt: row.created_at,
    // Ajoutés en 1.1.0 (codes promo) : nouveaux champs uniquement, totalCents garde son sens « montant à payer ».
    subtotalCents: row.subtotal_cents,
    discountCents: row.discount_cents,
    promoCode: row.promo_code,
  }))
}
