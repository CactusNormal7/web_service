import { ORDER_COLUMNS, toOrderDtos, type OrderRow } from '../../../../utils/orders'

interface NewOrder {
  userId: number
  items: { dishId: number; quantity: number }[]
  promoCode?: string
}

const isPositiveInt = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number =>
  Number.isInteger(v) && (v as number) >= 1 && (v as number) <= max

/** Vérifie la forme du corps : chaque refus dit précisément ce qui ne va pas. */
function validate(body: unknown): NewOrder {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw unprocessable('Le corps doit être un objet JSON.')
  const { userId, items, promoCode } = body as Record<string, unknown>

  if (!isPositiveInt(userId)) throw unprocessable('« userId » est obligatoire et doit être un entier positif.')
  if (!Array.isArray(items)) throw unprocessable('« items » est obligatoire et doit être une liste.')
  if (items.length === 0) throw unprocessable('Le panier est vide : ajoutez au moins un plat dans « items ».')
  if (items.length > 50) throw unprocessable('Le panier contient trop de lignes (50 maximum).')

  items.forEach((item, i) => {
    if (typeof item !== 'object' || item === null) throw unprocessable(`items[${i}] doit être un objet { dishId, quantity }.`)
    if (!isPositiveInt(item.dishId)) throw unprocessable(`items[${i}].dishId doit être un entier positif.`)
    if (!isPositiveInt(item.quantity, 50)) throw unprocessable(`items[${i}].quantity doit être un entier entre 1 et 50.`)
  })
  if (promoCode !== undefined && promoCode !== null && (typeof promoCode !== 'string' || promoCode.trim() === '')) {
    throw unprocessable('« promoCode » doit être une chaîne non vide (ou absent).')
  }
  return { userId, items, promoCode: typeof promoCode === 'string' ? promoCode.trim().toUpperCase() : undefined }
}

/** POST /v1/restaurants/{restaurantId}/orders — 201 + Location. */
export default defineEventHandler(async (event) => {
  const restaurantId = idParam(event, 'restaurantId')
  const input = validate(await readJson(event))
  const db = useDb()

  if (!db.prepare('SELECT 1 FROM restaurants WHERE id = ?').get(restaurantId)) {
    throw notFound(`Le restaurant ${restaurantId} n'existe pas.`)
  }
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(input.userId)) {
    throw unprocessable(`L'utilisateur ${input.userId} n'existe pas.`)
  }

  // Le prix vient de la base, jamais du client.
  const getDish = db.prepare('SELECT id, name, price_cents FROM dishes WHERE id = ? AND restaurant_id = ?')
  const lines = input.items.map(({ dishId, quantity }) => {
    const dish = getDish.get(dishId, restaurantId) as { id: number; name: string; price_cents: number } | undefined
    if (!dish) throw unprocessable(`Le plat ${dishId} n'existe pas dans le restaurant ${restaurantId}.`)
    return { dish, quantity }
  })
  const subtotal = lines.reduce((sum, l) => sum + l.dish.price_cents * l.quantity, 0)

  // Code promo facultatif : sans code, la commande se comporte exactement comme avant.
  let discount = 0
  if (input.promoCode) {
    const promo = db.prepare('SELECT code, percent_off FROM promo_codes WHERE code = ? AND active = 1').get(input.promoCode) as
      { code: string; percent_off: number } | undefined
    if (!promo) throw unprocessable(`Le code promo « ${input.promoCode} » n'existe pas ou n'est plus valable.`)
    // Appliqué une seule fois, sur le sous-total (cf. cas 9).
    discount = Math.round(subtotal * promo.percent_off / 100)
  }
  const total = subtotal - discount

  db.exec('BEGIN')
  let orderId: number
  try {
    const info = db
      .prepare(`INSERT INTO orders (user_id, restaurant_id, status, total_cents, subtotal_cents, discount_cents, promo_code, created_at)
                VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)`)
      .run(input.userId, restaurantId, total, subtotal, discount, input.promoCode ?? null, new Date().toISOString())
    orderId = Number(info.lastInsertRowid)
    const insertItem = db.prepare('INSERT INTO order_items (order_id, dish_id, name, unit_price_cents, quantity) VALUES (?, ?, ?, ?, ?)')
    for (const l of lines) insertItem.run(orderId, l.dish.id, l.dish.name, l.dish.price_cents, l.quantity)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  const row = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ?`).get(orderId) as unknown as OrderRow
  setResponseStatus(event, 201)
  setResponseHeader(event, 'Location', `/v1/orders/${orderId}`)
  return toOrderDtos(db, [row])[0]
})
