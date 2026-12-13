// Tests de l'API Miamzy : lancés avec `pnpm test` (build puis node:test).
// Chaque run démarre le serveur de prod sur une base neuve, dans un dossier temporaire.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { SignJWT, decodeJwt } from 'jose'

const PORT = 3100 + Math.floor(Math.random() * 800)
const BASE = `http://localhost:${PORT}/v1`
const RATE_LIMIT_MAX = 30
const DEMO_PASSWORD = `demo-${randomUUID()}`
const JWT_SECRET = randomUUID() + randomUUID()
let clientToken
let client2Token
let driverToken
let adminToken
let server
let dataDir

before(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'miamzy-test-'))
  server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(dataDir, 'db.sqlite'), RATE_LIMIT_MAX: String(RATE_LIMIT_MAX), DEMO_PASSWORD, JWT_SECRET, JWT_TTL_S: '900' },
    stdio: 'inherit',
  })
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${BASE}/users/1`, { headers: { 'X-Api-Key': 'warmup' } })
      clientToken = (await login('client1@miamzy.test')).body.accessToken
      client2Token = (await login('client2@miamzy.test')).body.accessToken
      driverToken = (await login('livreur@miamzy.test')).body.accessToken
      adminToken = (await login('admin@miamzy.test')).body.accessToken
      assert.ok(clientToken && client2Token && driverToken && adminToken, 'connexion des comptes de test impossible')
      return
    } catch (error) {
      if (error instanceof assert.AssertionError) throw error
      await new Promise(r => setTimeout(r, 100))
    }
  }
  throw new Error('Le serveur de test n\'a pas démarré.')
})

after(() => {
  server?.kill()
  rmSync(dataDir, { recursive: true, force: true })
})

/**
 * Chaque test a sa propre clé d'API, pour ne pas consommer la limite des autres.
 * Connecté en client1 par défaut ; `null` pour appeler sans jeton.
 */
function client(token = clientToken) {
  const apiKey = `test-${randomUUID()}`
  return async (path, { method = 'GET', body, headers = {} } = {}) => {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { 'X-Api-Key': apiKey, ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }), ...headers },
      body: typeof body === 'string' ? body : body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null }
  }
}

const login = (email, password = DEMO_PASSWORD) => client(null)('/login', { method: 'POST', body: { email, password } })

function assertProblem(res, status) {
  assert.equal(res.status, status)
  assert.equal(res.headers.get('content-type'), 'application/problem+json')
  assert.deepEqual(Object.keys(res.body).sort(), ['detail', 'instance', 'status', 'title', 'type'])
  assert.equal(res.body.status, status)
}

const createOrder = (api, extra = {}) =>
  api('/restaurants/1/orders', { method: 'POST', body: { userId: 1, items: [{ dishId: 1, quantity: 2 }], ...extra } })

test('créer une commande renvoie 201 + Location, avec un prix calculé par le serveur', async () => {
  const api = client()
  const res = await createOrder(api)
  assert.equal(res.status, 201)
  assert.equal(res.headers.get('location'), `/v1/orders/${res.body.id}`)
  assert.equal(res.body.status, 'pending')
  assert.equal(res.body.totalCents, res.body.items[0].unitPriceCents * 2)

  const again = await api(`/orders/${res.body.id}`)
  assert.equal(again.status, 200)
  assert.deepEqual(again.body, res.body)
})

test('payer 3 fois avec la même clé ne crée qu\'un seul paiement, et les 3 réponses sont identiques', async () => {
  const api = client()
  const order = (await createOrder(api)).body
  const key = randomUUID()
  const pay = () => api(`/orders/${order.id}/payments`, { method: 'POST', headers: { 'Idempotency-Key': key } })

  const responses = [await pay(), await pay(), await pay()]
  for (const r of responses) {
    assert.equal(r.status, 201)
    assert.deepEqual(r.body, responses[0].body)
  }
  assert.equal(responses[0].body.amountCents, order.totalCents)

  const payments = await api(`/orders/${order.id}/payments`)
  assert.equal(payments.body.data.length, 1)
  assert.equal((await api(`/orders/${order.id}`)).body.status, 'paid')
})

test('une autre clé crée un nouveau paiement ; une commande déjà payée est refusée (409)', async () => {
  const api = client()
  const a = (await createOrder(api)).body
  const b = (await createOrder(api)).body
  const payA = await api(`/orders/${a.id}/payments`, { method: 'POST', headers: { 'Idempotency-Key': randomUUID() } })
  const payB = await api(`/orders/${b.id}/payments`, { method: 'POST', headers: { 'Idempotency-Key': randomUUID() } })
  assert.equal(payA.status, 201)
  assert.equal(payB.status, 201)
  assert.notEqual(payA.body.id, payB.body.id)

  const twice = await api(`/orders/${a.id}/payments`, { method: 'POST', headers: { 'Idempotency-Key': randomUUID() } })
  assertProblem(twice, 409)
})

test('un paiement sans Idempotency-Key est refusé avec un message clair', async () => {
  const api = client()
  const order = (await createOrder(api)).body
  const res = await api(`/orders/${order.id}/payments`, { method: 'POST' })
  assertProblem(res, 400)
  assert.match(res.body.detail, /Idempotency-Key/)
  assert.equal((await api(`/orders/${order.id}/payments`)).body.data.length, 0)
})

test('la liste est plafonnée : demander 100 000 commandes en renvoie au plus 100', async () => {
  const api = client(adminToken)
  const res = await api('/orders?limit=100000')
  assert.equal(res.status, 200)
  assert.equal(res.body.data.length, 100)
  assert.equal(res.body.page.limit, 100)
  assert.ok(res.body.page.nextCursor)

  const byDefault = await api('/orders')
  assert.equal(byDefault.body.data.length, 20)
})

test('la page suivante continue sans doublon grâce au curseur', async () => {
  const api = client(adminToken)
  const first = await api('/orders?limit=5')
  const second = await api(`/orders?limit=5&cursor=${first.body.page.nextCursor}`)
  const ids = [...first.body.data, ...second.body.data].map(o => o.id)
  assert.equal(new Set(ids).size, 10)
  assert.ok(Math.min(...first.body.data.map(o => o.id)) > Math.max(...second.body.data.map(o => o.id)))
})

test('le profil ne contient ni e-mail, ni téléphone, ni mot de passe', async () => {
  const api = client(adminToken)
  const res = await api('/users/1')
  assert.equal(res.status, 200)
  assert.deepEqual(Object.keys(res.body).sort(), ['displayName', 'id', 'memberSince'])
  const raw = JSON.stringify(res.body).toLowerCase()
  for (const leak of ['@', 'email', 'phone', 'password', 'hash', 'argon']) assert.ok(!raw.includes(leak), `fuite : ${leak}`)
})

test('une commande inexistante donne un 404 au format Problem Details', async () => {
  const api = client(adminToken)
  assertProblem(await api('/orders/999999'), 404)
  assertProblem(await api('/users/999999'), 404)
  assertProblem(await api('/route-inconnue'), 404)
})

test('erreurs : panier vide → 422, JSON illisible → 400, jamais de 500', async () => {
  const api = client()
  assertProblem(await api('/restaurants/1/orders', { method: 'POST', body: { userId: 1, items: [] } }), 422)
  assertProblem(await api('/restaurants/1/orders', { method: 'POST', body: '{"userId": 1, "items": [' }), 400)
  assertProblem(await api('/restaurants/1/orders', { method: 'POST', body: { userId: 1, items: [{ dishId: 999, quantity: 1 }] } }), 422)
  assertProblem(await api('/orders/abc'), 400)
})

test('rate limit : au-delà de la limite → 429 + Retry-After, un autre client n\'est pas bloqué', async () => {
  const api = client(adminToken)
  const statuses = []
  for (let i = 0; i < RATE_LIMIT_MAX + 10; i++) statuses.push((await api('/orders/1')).status)
  assert.equal(statuses.filter(s => s === 200).length, RATE_LIMIT_MAX)
  assert.equal(statuses.filter(s => s === 429).length, 10)

  const blocked = await api('/orders/1')
  assertProblem(blocked, 429)
  assert.ok(Number(blocked.headers.get('retry-after')) > 0)

  assert.equal((await client(adminToken)('/orders/1')).status, 200)
})

test('code promo : remise appliquée une seule fois ; sans code, rien ne change', async () => {
  const api = client()
  const without = (await createOrder(api)).body
  const withCode = (await createOrder(api, { promoCode: 'BIENVENUE10' })).body

  assert.equal(without.totalCents, without.subtotalCents)
  assert.equal(without.discountCents, 0)
  assert.equal(without.promoCode, null)

  assert.equal(withCode.subtotalCents, without.totalCents)
  assert.equal(withCode.totalCents, Math.round(without.totalCents * 0.9))
  assert.equal(withCode.promoCode, 'BIENVENUE10')

  assertProblem(await createOrder(api, { promoCode: 'NOEL2025' }), 422)
})

test('bonus livreur : 20 positions d\'un coup → 429 pour lui seul, les autres livreurs passent', async () => {
  const api = client()
  const send = (driverId, lat) => api(`/drivers/${driverId}/position`, { method: 'PUT', body: { lat, lng: 5.9 } })

  const flood = await Promise.all(Array.from({ length: 20 }, (_, i) => send(1, 45 + i / 1000)))
  assert.ok(flood.some(r => r.status === 429))
  assert.ok(flood.filter(r => r.status === 200).length <= 3)

  const calm = await client()(`/drivers/2/position`, { method: 'PUT', body: { lat: 45.9, lng: 6.1 } })
  assert.equal(calm.status, 200)
  const read = await client()('/drivers/2/position')
  assert.equal(read.body.lat, 45.9)
})

// --- Bloc 2, étape 1 : comptes et rôles ---

/** Lit directement la base du serveur de test, pour vérifier ce qui est vraiment enregistré. */
function query(sql, ...params) {
  const db = new DatabaseSync(join(dataDir, 'db.sqlite'), { readOnly: true })
  try {
    return db.prepare(sql).all(...params)
  } finally {
    db.close()
  }
}

const newUser = (extra = {}) => ({
  displayName: 'Nina T.',
  email: `nina-${randomUUID()}@example.com`,
  phone: '0611223344',
  address: '3 rue du Test, Lyon',
  password: 'un-mot-de-passe-long',
  ...extra,
})

test('inscription avec "role": "admin" → le compte créé est client, en réponse comme en base', async () => {
  const input = newUser({ role: 'admin' })
  const res = await client(null)('/users', { method: 'POST', body: input })
  assert.equal(res.status, 201)
  assert.equal(res.headers.get('location'), `/v1/users/${res.body.id}`)
  assert.equal(res.body.role, 'client')
  assert.equal(query('SELECT role FROM users WHERE id = ?', res.body.id)[0].role, 'client')
})

test('le mot de passe est haché en Argon2id avec un sel, et absent de la réponse', async () => {
  const api = client(null)
  const a = await api('/users', { method: 'POST', body: newUser() })
  const b = await api('/users', { method: 'POST', body: newUser() })
  assert.deepEqual(Object.keys(a.body).sort(), ['displayName', 'email', 'id', 'memberSince', 'role'])

  const [hashA, hashB] = [a, b].map(r => query('SELECT password_hash FROM users WHERE id = ?', r.body.id)[0].password_hash)
  for (const hash of [hashA, hashB]) {
    assert.match(hash, /^\$argon2id\$v=19\$/)
    assert.ok(!hash.includes('un-mot-de-passe-long'))
  }
  assert.notEqual(hashA, hashB, 'deux mots de passe identiques doivent donner deux hachages différents')

  const roles = query("SELECT role, COUNT(*) AS n FROM users WHERE email LIKE '%@miamzy.test' GROUP BY role ORDER BY role")
  assert.deepEqual(roles.map(r => [r.role, r.n]), [['admin', 1], ['client', 2], ['livreur', 1]])
})

test('inscription refusée : e-mail déjà pris → 409, mot de passe trop court ou e-mail invalide → 422', async () => {
  const api = client(null)
  const input = newUser()
  assert.equal((await api('/users', { method: 'POST', body: input })).status, 201)
  assertProblem(await api('/users', { method: 'POST', body: { ...input, email: input.email.toUpperCase() } }), 409)
  assertProblem(await api('/users', { method: 'POST', body: newUser({ password: 'court' }) }), 422)
  assertProblem(await api('/users', { method: 'POST', body: newUser({ email: 'pas-un-email' }) }), 422)
  assert.equal(query('SELECT COUNT(*) AS n FROM users WHERE email = ?', input.email)[0].n, 1)
})

// --- Bloc 2, étape 2 : connexion et jeton ---

/** Fabrique un jeton signé avec la vraie clé, pour choisir sa date d'expiration. */
const forge = (exp, secret = JWT_SECRET) =>
  new SignJWT({ role: 'client' }).setProtectedHeader({ alg: 'HS256' }).setSubject('1').setExpirationTime(exp).sign(new TextEncoder().encode(secret))

const now = () => Math.floor(Date.now() / 1000)

test('connexion → 200 et un jeton de 15 minutes au plus, sans donnée personnelle', async () => {
  const res = await login('ADMIN@miamzy.test')
  assert.equal(res.status, 200)
  assert.equal(res.body.tokenType, 'Bearer')
  const payload = decodeJwt(res.body.accessToken)
  assert.deepEqual(Object.keys(payload).sort(), ['exp', 'iat', 'role', 'sub'])
  assert.equal(payload.role, 'admin')
  assert.equal(payload.exp - payload.iat, res.body.expiresIn)
  assert.ok(res.body.expiresIn <= 900)
})

test('mauvais identifiants → 401, même réponse que le compte existe ou non', async () => {
  const wrongPassword = await login('client1@miamzy.test', 'mauvais-mot-de-passe')
  const unknownAccount = await login('inconnu@miamzy.test', 'mauvais-mot-de-passe')
  const seedAccount = await login('user1@example.com', 'mauvais-mot-de-passe')
  assertProblem(wrongPassword, 401)
  assert.deepEqual(unknownAccount.body, wrongPassword.body)
  assert.deepEqual(seedAccount.body, wrongPassword.body)
})

test('toutes les routes du TP 1 → 401 sans jeton, et rien n\'est créé', async () => {
  const api = client(null)
  const count = () => query('SELECT (SELECT COUNT(*) FROM orders) AS orders, (SELECT COUNT(*) FROM payments) AS payments')[0]
  const before = count()
  const order = { userId: 1, items: [{ dishId: 1, quantity: 1 }] }
  const calls = [
    ['/orders'],
    ['/orders/1'],
    ['/orders/1/payments'],
    ['/users/1'],
    ['/drivers/1/position'],
    ['/restaurants/1/orders', { method: 'POST', body: order }],
    ['/orders/1/payments', { method: 'POST', headers: { 'Idempotency-Key': randomUUID() } }],
    ['/drivers/1/position', { method: 'PUT', body: { lat: 45, lng: 5 } }],
  ]
  for (const [path, options] of calls) assertProblem(await api(path, options), 401)
  assert.deepEqual(count(), before)
})

test('une adresse écrite autrement ne contourne pas le contrôle du jeton', async () => {
  for (const path of ['//v1/orders', '/v1//orders', '/v1/orders/', '/V1/orders', '/%761/orders', '/x/../v1/orders']) {
    const res = await fetch(`http://localhost:${PORT}${path}`, { headers: { 'X-Api-Key': 'contournement' } })
    const body = await res.text()
    assert.ok(!body.includes('totalCents'), `${path} renvoie des commandes sans jeton`)
  }
})

test('jeton expiré ou illisible → 401, jeton encore valable → 200', async () => {
  assert.equal((await client(await forge(now() + 60))('/orders')).status, 200)
  const expired = await client(await forge(now() - 1))('/orders/1')
  assertProblem(expired, 401)
  assert.equal(expired.headers.get('www-authenticate'), 'Bearer')
  assertProblem(await client('pas-un-jeton')('/orders/1'), 401)
})

// --- Bloc 2, étape 3 : un jeton qu'on ne peut pas modifier ---

test('jeton falsifié (rôle modifié, sans signature, autre clé) → 401, le vrai jeton passe encore', async () => {
  const [header, payload, signature] = clientToken.split('.')
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
  const admin = encode({ ...decodeJwt(clientToken), role: 'admin' })
  const otherKey = await forge(now() + 60, 'une-cle-inventee-par-l-attaquant-123')

  const forged = {
    'rôle modifié': [header, admin, signature].join('.'),
    'sans signature': [encode({ alg: 'none', typ: 'JWT' }), admin, ''].join('.'),
    'signature retirée': [header, payload, ''].join('.'),
    'autre clé': otherKey,
  }
  for (const [attack, token] of Object.entries(forged)) {
    const res = await client(token)('/orders')
    assert.equal(res.status, 401, attack)
    assertProblem(res, 401)
  }
  assert.equal((await client()('/orders')).status, 200)
})

// --- Bloc 2, étape 4 : chacun ses commandes ---

const idOf = token => Number(decodeJwt(token).sub)
const payWith = (api, orderId, key = randomUUID()) => api(`/orders/${orderId}/payments`, { method: 'POST', headers: { 'Idempotency-Key': key } })

test('la commande appartient au client du jeton, même avec le userId d\'un autre dans le corps', async () => {
  const order = (await createOrder(client(), { userId: idOf(client2Token) })).body
  assert.equal(order.userId, idOf(clientToken))
})

test('la liste ne contient que les commandes du client connecté, même en changeant de page', async () => {
  const [api1, api2] = [client(), client(client2Token)]
  for (const api of [api1, api2]) for (let i = 0; i < 3; i++) await createOrder(api)
  for (const [api, token] of [[api1, clientToken], [api2, client2Token]]) {
    const first = await api('/orders?limit=2')
    const second = await api(`/orders?limit=2&cursor=${first.body.page.nextCursor}`)
    const orders = [...first.body.data, ...second.body.data]
    assert.ok(orders.length >= 3)
    assert.ok(orders.every(o => o.userId === idOf(token)))
  }
})

test('commande, paiements et profil d\'un autre → 404, comme s\'ils n\'existaient pas', async () => {
  const order = (await createOrder(client())).body
  const intruder = client(client2Token)
  assertProblem(await intruder(`/orders/${order.id}`), 404)
  assertProblem(await intruder(`/orders/${order.id}/payments`), 404)
  assertProblem(await intruder(`/users/${idOf(clientToken)}`), 404)
  assert.equal((await intruder(`/users/${idOf(client2Token)}`)).status, 200)

  const missing = await intruder('/orders/999999')
  const hidden = await intruder(`/orders/${order.id}`)
  assert.equal(hidden.body.detail.replace(order.id, 'N'), missing.body.detail.replace('999999', 'N'))
})

test('payer la commande d\'un autre est refusé et rien n\'est débité, même en rejouant sa clé', async () => {
  const owner = client()
  const order = (await createOrder(owner)).body
  assertProblem(await payWith(client(client2Token), order.id), 404)
  assertProblem(await payWith(client(adminToken), order.id), 403)
  assert.equal(query('SELECT COUNT(*) AS n FROM payments WHERE order_id = ?', order.id)[0].n, 0)
  assert.equal(query('SELECT status FROM orders WHERE id = ?', order.id)[0].status, 'pending')

  const key = randomUUID()
  assert.equal((await payWith(owner, order.id, key)).status, 201)
  assertProblem(await payWith(client(client2Token), order.id, key), 404)
})

test('le livreur ne voit que les commandes qu\'il livre, l\'admin les voit toutes', async () => {
  const driver = client(driverToken)
  const list = await driver('/orders?limit=100')
  const assigned = query('SELECT id FROM orders WHERE driver_id = ? ORDER BY id DESC', idOf(driverToken)).map(o => o.id)
  assert.equal(assigned.length, 10)
  assert.deepEqual(list.body.data.map(o => o.id), assigned)
  assertProblem(await driver('/orders/1'), 404)
  assertProblem(await driver('/users/1'), 404)

  const admin = client(adminToken)
  assert.equal((await admin('/orders/1')).status, 200)
  assert.equal((await admin('/users/1')).status, 200)
})
