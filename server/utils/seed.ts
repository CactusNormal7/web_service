import type { DatabaseSync } from 'node:sqlite'

const RESTAURANTS = 25
const DISHES_PER_RESTAURANT = 8
const USERS = 200
const ORDERS = 5000

const CITIES = ['Lyon', 'Annecy', 'Grenoble', 'Paris', 'Chambéry']
const KINDS = ['Pizzeria', 'Sushi', 'Burger', 'Thaï', 'Libanais', 'Crêperie', 'Indien', 'Poké']
const DISHES = ['Menu midi', 'Plat du jour', 'Salade', 'Dessert', 'Boisson', 'Formule enfant', 'Spécialité', 'Entrée']
const FIRST_NAMES = ['Léa', 'Hugo', 'Inès', 'Lucas', 'Chloé', 'Nathan', 'Emma', 'Yanis', 'Jade', 'Tom']

/** Générateur pseudo-aléatoire déterministe : même base à chaque installation. */
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Remplit une base vide : 25 restaurants, 200 utilisateurs, 5 000 commandes. */
export function seed(db: DatabaseSync) {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM restaurants').get() as { n: number }
  if (n > 0) return

  const rand = prng(42)
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)]!
  const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))

  db.exec('BEGIN')
  try {
    const insertRestaurant = db.prepare('INSERT INTO restaurants (id, name, city) VALUES (?, ?, ?)')
    const insertDish = db.prepare('INSERT INTO dishes (id, restaurant_id, name, price_cents) VALUES (?, ?, ?, ?)')
    const dishesByRestaurant = new Map<number, { id: number; name: string; price: number }[]>()

    let dishId = 1
    for (let r = 1; r <= RESTAURANTS; r++) {
      insertRestaurant.run(r, `${pick(KINDS)} n°${r}`, pick(CITIES))
      const dishes = []
      for (let d = 0; d < DISHES_PER_RESTAURANT; d++) {
        const dish = { id: dishId++, name: DISHES[d]!, price: between(3, 25) * 100 + pick([0, 50, 90]) }
        insertDish.run(dish.id, r, dish.name, dish.price)
        dishes.push(dish)
      }
      dishesByRestaurant.set(r, dishes)
    }

    const insertUser = db.prepare(`
      INSERT INTO users (id, display_name, email, phone, address, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
    const start = Date.UTC(2025, 0, 1)
    for (let u = 1; u <= USERS; u++) {
      const first = pick(FIRST_NAMES)
      insertUser.run(
        u,
        `${first} ${String.fromCharCode(65 + (u % 26))}.`,
        `user${u}@example.com`,
        `06${String(10000000 + u * 37).slice(0, 8)}`,
        `${u} rue de la Paix, ${pick(CITIES)}`,
        `$argon2id$v=19$m=65536,t=3,p=4$fakehash${u}`,
        new Date(start + u * 86_400_000).toISOString(),
      )
    }

    const insertOrder = db.prepare(`
      INSERT INTO orders (id, user_id, restaurant_id, status, total_cents, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`)
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, dish_id, name, unit_price_cents, quantity)
      VALUES (?, ?, ?, ?, ?)`)
    const insertPayment = db.prepare(`
      INSERT INTO payments (order_id, amount_cents, idempotency_key, response_status, response_body, created_at)
      VALUES (?, ?, ?, 201, ?, ?)`)
    const setPaymentBody = db.prepare('UPDATE payments SET response_body = ? WHERE id = ?')

    const ordersStart = Date.UTC(2026, 8, 1)
    for (let o = 1; o <= ORDERS; o++) {
      const restaurantId = between(1, RESTAURANTS)
      const menu = dishesByRestaurant.get(restaurantId)!
      const createdAt = new Date(ordersStart + o * 1_500_000).toISOString()
      const lines = Array.from({ length: between(1, 4) }, () => ({ dish: pick(menu), quantity: between(1, 3) }))
      const total = lines.reduce((sum, l) => sum + l.dish.price * l.quantity, 0)
      const paid = rand() < 0.7

      insertOrder.run(o, between(1, USERS), restaurantId, paid ? 'paid' : 'pending', total, createdAt)
      for (const l of lines) insertItem.run(o, l.dish.id, l.dish.name, l.dish.price, l.quantity)

      if (paid) {
        const info = insertPayment.run(o, total, `seed-${o}`, '{}', createdAt)
        const body = { id: Number(info.lastInsertRowid), orderId: o, amountCents: total, currency: 'EUR', status: 'succeeded', createdAt }
        setPaymentBody.run(JSON.stringify(body), body.id)
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
