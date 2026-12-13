// Tests de l'API Miamzy : lancés avec `pnpm test` (build puis node:test).
// Chaque run démarre le serveur de prod sur une base neuve, dans un dossier temporaire.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { SignJWT, decodeJwt } from 'jose'
import { ROUTE_RULES } from '../server/utils/routeRules.ts'
import { LoginGuard } from '../server/utils/loginGuard.ts'

const PORT = 3100 + Math.floor(Math.random() * 800)
const BASE = `http://localhost:${PORT}/v1`
const RATE_LIMIT_MAX = 30
const DEMO_PASSWORD = `demo-${randomUUID()}`
const JWT_SECRET = randomUUID() + randomUUID()
let clientToken
let client2Token
let driverToken
let driver2Token
let adminToken
let server
let serverLogs = ''
let dataDir

before(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'miamzy-test-'))
  server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(dataDir, 'db.sqlite'), RATE_LIMIT_MAX: String(RATE_LIMIT_MAX), DEMO_PASSWORD, JWT_SECRET, JWT_TTL_S: '900' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (chunk) => { serverLogs += chunk })
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${BASE}/users/1`, { headers: { 'X-Api-Key': 'warmup' } })
      clientToken = (await login('client1@miamzy.test')).body.accessToken
      client2Token = (await login('client2@miamzy.test')).body.accessToken
      driverToken = (await login('livreur@miamzy.test')).body.accessToken
      driver2Token = (await login('livreur2@miamzy.test')).body.accessToken
      adminToken = (await login('admin@miamzy.test')).body.accessToken
      assert.ok(clientToken && client2Token && driverToken && driver2Token && adminToken, 'connexion des comptes de test impossible')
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
  const [id1, id2] = [idOf(driverToken), idOf(driver2Token)]
  const api = client(driverToken)
  const send = lat => api(`/drivers/${id1}/position`, { method: 'PUT', body: { lat, lng: 5.9 } })

  const flood = await Promise.all(Array.from({ length: 20 }, (_, i) => send(45 + i / 1000)))
  assert.ok(flood.some(r => r.status === 429))
  const accepted = flood.filter(r => r.status === 200).length
  assert.ok(accepted >= 1 && accepted <= 3)

  const calm = await client(driver2Token)(`/drivers/${id2}/position`, { method: 'PUT', body: { lat: 45.9, lng: 6.1 } })
  assert.equal(calm.status, 200)
  const read = await client(adminToken)(`/drivers/${id2}/position`)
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

test('[règle 6] inscription avec "role": "admin" → le compte créé est client, en réponse comme en base', async () => {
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
  assert.deepEqual(roles.map(r => [r.role, r.n]), [['admin', 1], ['client', 2], ['livreur', 2]])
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

test('[règle 3] toutes les routes du TP 1 → 401 sans jeton, et rien n\'est créé', async () => {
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

test('[règle 5] une adresse écrite autrement ne contourne pas le contrôle du jeton', async () => {
  for (const path of ['//v1/orders', '/v1//orders', '/v1/orders/', '/V1/orders', '/%761/orders', '/x/../v1/orders']) {
    const res = await fetch(`http://localhost:${PORT}${path}`, { headers: { 'X-Api-Key': 'contournement' } })
    const body = await res.text()
    assert.ok(!body.includes('totalCents'), `${path} renvoie des commandes sans jeton`)
  }
})

test('[règle 3] jeton expiré ou illisible → 401, jeton encore valable → 200', async () => {
  assert.equal((await client(await forge(now() + 60))('/orders')).status, 200)
  const expired = await client(await forge(now() - 1))('/orders/1')
  assertProblem(expired, 401)
  assert.equal(expired.headers.get('www-authenticate'), 'Bearer')
  assertProblem(await client('pas-un-jeton')('/orders/1'), 401)
})

// --- Bloc 2, étape 3 : un jeton qu'on ne peut pas modifier ---

test('[règle 3] jeton falsifié (rôle modifié, sans signature, autre clé) → 401, le vrai jeton passe encore', async () => {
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

test('[règle 1] commande, paiements et profil d\'un autre → 404, comme s\'ils n\'existaient pas', async () => {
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

test('[règle 1] payer la commande d\'un autre est refusé et rien n\'est débité, même en rejouant sa clé', async () => {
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

// --- Bloc 2, étape 5 : des routes réservées ---

const patch = (api, path, body) => api(path, { method: 'PATCH', body })

/** Modifie directement la base du serveur de test : aucune route ne permet encore d'attribuer une livraison. */
function assignDriver(orderId, driverId) {
  const db = new DatabaseSync(join(dataDir, 'db.sqlite'))
  try {
    db.prepare('UPDATE orders SET driver_id = ? WHERE id = ?').run(driverId, orderId)
  } finally {
    db.close()
  }
}

test('[règle 5] route admin : toutes les commandes pour l\'admin, 403 pour un client ou un livreur, 401 sans jeton', async () => {
  const res = await client(adminToken)('/admin/orders?limit=100')
  assert.equal(res.status, 200)
  assert.ok(new Set(res.body.data.map(o => o.userId)).size > 10)

  assertProblem(await client()('/admin/orders'), 403)
  assertProblem(await client(driverToken)('/admin/orders'), 403)
  assertProblem(await client(null)('/admin/orders'), 401)
})

test('[règle 5] refus par défaut : chaque fichier de route a sa règle, une route sans règle est fermée', async () => {
  const files = readdirSync('server/routes/v1', { recursive: true }).filter(f => f.endsWith('.ts') && f !== '[...].ts')
  const routes = files.map((file) => {
    const [, path, method] = /^(.+)\.(get|post|put|patch|delete)\.ts$/.exec(file)
    return `${method.toUpperCase()} /v1/${path.replace(/(^|\/)index$/, '').replace(/\[(\w+)\]/g, ':$1')}`
  })
  assert.deepEqual(routes.sort(), Object.keys(ROUTE_RULES).sort())

  assertProblem(await client(adminToken)('/orders/1', { method: 'DELETE' }), 404)
  assertProblem(await client(null)('/route-inconnue'), 401)
})

test('le livreur marque « livrée » une commande payée qui lui est attribuée, un client ou un admin non', async () => {
  const owner = client()
  const order = (await createOrder(owner)).body
  const path = `/orders/${order.id}`
  const delivered = { status: 'delivered' }
  const driver = client(driverToken)

  assertProblem(await patch(driver, path, delivered), 404)
  assignDriver(order.id, idOf(driverToken))
  assertProblem(await patch(driver, path, delivered), 409)
  assert.equal((await payWith(owner, order.id)).status, 201)

  assertProblem(await patch(owner, path, delivered), 403)
  assertProblem(await patch(client(adminToken), path, delivered), 403)
  assertProblem(await patch(client(driver2Token), path, delivered), 404)
  assertProblem(await patch(driver, path, { status: 'annulée' }), 422)
  assert.equal((await owner(path)).body.status, 'paid')

  const done = await patch(driver, path, delivered)
  assert.equal(done.status, 200)
  assert.equal(done.body.status, 'delivered')
  assert.equal((await owner(path)).body.status, 'delivered')
  assert.equal((await patch(driver, path, delivered)).status, 200)
  assertProblem(await payWith(owner, order.id), 409)
})

test('seul un client commande, et un livreur n\'envoie que sa propre position', async () => {
  for (const token of [driverToken, adminToken]) assertProblem(await createOrder(client(token)), 403)

  const position = { method: 'PUT', body: { lat: 45, lng: 5 } }
  const path = `/drivers/${idOf(driver2Token)}/position`
  assertProblem(await client()(path, position), 403)
  assertProblem(await client(driverToken)(path, position), 403)
})

test('un client suit son livreur pendant la livraison, pas les autres livreurs', async () => {
  const api = client(client2Token)
  const path = `/drivers/${idOf(driver2Token)}/position`
  assert.equal((await client(adminToken)(path)).status, 200)
  assertProblem(await api(path), 404)

  const order = (await createOrder(api)).body
  await payWith(api, order.id)
  assignDriver(order.id, idOf(driver2Token))
  assert.equal((await api(path)).status, 200)

  await patch(client(driver2Token), `/orders/${order.id}`, { status: 'delivered' })
  assertProblem(await api(path), 404)
})

test('[règle 5] seul un admin crée un admin ou promeut un compte', async () => {
  const admin = client(adminToken)
  const post = (api, body) => api('/admin/users', { method: 'POST', body })
  const input = newUser({ role: 'admin' })

  assertProblem(await post(client(), input), 403)
  assertProblem(await post(client(driverToken), input), 403)
  assert.equal(query('SELECT COUNT(*) AS n FROM users WHERE email = ?', input.email)[0].n, 0)
  const created = await post(admin, input)
  assert.equal(created.status, 201)
  assert.equal(created.body.role, 'admin')
  assert.ok(!JSON.stringify(created.body).includes('argon'))
  assertProblem(await post(admin, newUser({ role: 'client' })), 422)

  const account = (await client(null)('/users', { method: 'POST', body: newUser() })).body
  const path = `/admin/users/${account.id}`
  assertProblem(await patch(client(), path, { role: 'admin' }), 403)
  assert.equal(query('SELECT role FROM users WHERE id = ?', account.id)[0].role, 'client')
  assert.equal((await patch(admin, path, { role: 'admin' })).body.role, 'admin')
  assert.equal(query('SELECT role FROM users WHERE id = ?', account.id)[0].role, 'admin')
  assertProblem(await patch(admin, '/admin/users/999999', { role: 'admin' }), 404)
  assertProblem(await patch(admin, path, { role: 'chef' }), 422)
})

// --- Bloc 2, étape 6 : une connexion qu'on ne peut pas forcer ---

test('[règle 2] 5 échecs sur un compte → 429 + Retry-After, même avec le bon mot de passe, et les échecs sont journalisés', async () => {
  const input = newUser()
  await client(null)('/users', { method: 'POST', body: input })
  const wrong = `mauvais-${randomUUID()}`

  for (let i = 0; i < 5; i++) assertProblem(await login(input.email, wrong), 401)
  const sixth = await login(input.email, wrong)
  assertProblem(sixth, 429)
  const retryAfter = Number(sixth.headers.get('retry-after'))
  assert.ok(retryAfter > 0 && retryAfter <= 900)

  assertProblem(await login(input.email, input.password), 429)
  assertProblem(await login(input.email.toUpperCase(), input.password), 429)
  assert.equal((await login('client2@miamzy.test')).status, 200)

  const lines = serverLogs.split('\n').filter(l => l.includes(input.email)).map(l => JSON.parse(l))
  assert.deepEqual(lines.map(l => [l.event, l.failures, l.locked]), [1, 2, 3, 4, 5].map(n => ['login_failed', n, n === 5]))
  assert.ok(!serverLogs.includes(wrong) && !serverLogs.includes(input.password))
})

test('[règle 2] 10 essais envoyés en même temps : 5 seulement sont vérifiés, pour un e-mail inconnu aussi', async () => {
  const email = `inconnu-${randomUUID()}@example.com`
  const statuses = (await Promise.all(Array.from({ length: 10 }, () => login(email, 'mauvais-mot-de-passe')))).map(r => r.status)
  assert.deepEqual(statuses.sort(), [...Array(5).fill(401), ...Array(5).fill(429)])
})

test('le blocage se termine après le délai, et une connexion réussie remet le compteur à zéro', () => {
  const guard = new LoginGuard(3, 1000)
  assert.deepEqual([guard.reserve('a', 0), guard.reserve('a', 0), guard.reserve('a', 500)], [0, 0, 0])
  assert.equal(guard.reserve('a', 600), 1)
  assert.equal(guard.reserve('b', 600), 0)
  assert.equal(guard.reserve('a', 1500), 0)
  guard.reset('a')
  assert.equal(guard.failures('a'), 0)
})

// --- Bloc 2, étape 7 : des champs et des valeurs vérifiés ---

test('[règle 6] modifier son profil avec "role": "admin" → le rôle ne change pas, les champs prévus oui', async () => {
  const id = idOf(clientToken)
  const before = query('SELECT * FROM users WHERE id = ?', id)[0]
  const res = await patch(client(), `/users/${id}`, { phone: '+33 6 99 88 77 66', role: 'admin', email: 'pirate@example.com', password_hash: 'x', id: 1 })
  assert.equal(res.status, 200)
  assert.equal(res.body.role, 'client')
  assert.deepEqual({ ...query('SELECT * FROM users WHERE id = ?', id)[0] }, { ...before, phone: '+33 6 99 88 77 66' })
})

test('profil : celui d\'un autre → 404, valeur interdite ou aucun champ modifiable → 422', async () => {
  const id = idOf(clientToken)
  const before = query('SELECT * FROM users WHERE id = ?', id)[0]
  for (const token of [client2Token, adminToken]) assertProblem(await patch(client(token), `/users/${id}`, { displayName: 'Pirate' }), 404)
  const api = client()
  for (const body of [{ role: 'admin' }, {}, { phone: 'azerty' }, { phone: null }, { displayName: '' }, { address: 'a'.repeat(201) }, []]) {
    assertProblem(await patch(api, `/users/${id}`, body), 422)
  }
  assertProblem(await client(null)('/users', { method: 'POST', body: newUser({ phone: 'pas un numéro' }) }), 422)
  assert.deepEqual(query('SELECT * FROM users WHERE id = ?', id)[0], before)
})

test('[règle 6] commande : quantité négative, nulle, décimale ou en texte → 422, et rien n\'est créé', async () => {
  const api = client()
  const count = () => query('SELECT COUNT(*) AS n FROM orders')[0].n
  const before = count()
  for (const quantity of [-3, 0, 1.5, '2', 51]) assertProblem(await createOrder(api, { items: [{ dishId: 1, quantity }] }), 422)
  assert.equal(count(), before)
})

test('[règle 6] commande avec son propre prix → prix, total et statut envoyés ignorés', async () => {
  const api = client()
  const normal = (await createOrder(api)).body
  const cheat = await createOrder(api, {
    items: [{ dishId: 1, quantity: 2, unitPriceCents: 1, price: 0 }], totalCents: 1, discountCents: 9999, status: 'paid',
  })
  assert.equal(cheat.status, 201)
  assert.equal(cheat.body.totalCents, normal.totalCents)
  assert.equal(cheat.body.discountCents, 0)
  assert.equal(cheat.body.status, 'pending')
})

// --- Bloc 2, étape 8 : une recherche sans injection ---

const search = async q => client()(`/restaurants?q=${encodeURIComponent(q)}`)

test('recherche : « piz » trouve toutes les pizzerias et rien d\'autre', async () => {
  const res = await search('piz')
  assert.equal(res.status, 200)
  assert.ok(res.body.data.length > 0)
  assert.ok(res.body.data.every(r => r.name.startsWith('Pizzeria')))
  assert.equal(res.body.data.length, query("SELECT COUNT(*) AS n FROM restaurants WHERE name LIKE 'Pizzeria%'")[0].n)
  assert.equal((await client()('/restaurants?limit=100')).body.data.length, 25)
})

test('[règle 7] recherche : une injection SQL ou un joker renvoie 0 résultat et ne touche pas à la base', async () => {
  const attacks = ["' OR '1'='1", "%' OR '1'='1", "' UNION SELECT id, email, password_hash FROM users --", "'; DROP TABLE users; --", '%', '_', '\\']
  for (const q of attacks) {
    const res = await search(q)
    assert.ok([200, 422].includes(res.status), `${q} → ${res.status}`)
    if (res.status === 200) assert.deepEqual(res.body.data, [], q)
  }
  assert.equal((await search("' OR '1'='1")).status, 200)
  assert.ok(query('SELECT COUNT(*) AS n FROM users')[0].n >= 200)
})

test('[règle 7] aucune requête SQL du projet n\'insère autre chose que des morceaux écrits dans le code', () => {
  const allowed = ['ORDER_COLUMNS', 'where', 'placeholders']
  const files = readdirSync('server', { recursive: true }).filter(f => f.endsWith('.ts'))
  let checked = 0
  for (const file of files) {
    const code = readFileSync(join('server', file), 'utf8')
    assert.doesNotMatch(code, /\b(prepare|db\.exec)\(\s*[^'"`\s]/, `${file} : requête qui n'est pas écrite sur place`)
    for (const [, sql] of code.matchAll(/\b(?:prepare|db\.exec)\(\s*`([^`]*)`/g)) {
      checked++
      for (const [, inserted] of sql.matchAll(/\$\{([^}]*)\}/g)) assert.ok(allowed.includes(inserted), `${file} insère ${inserted} dans du SQL`)
    }
    assert.doesNotMatch(code, /\b(prepare|db\.exec)\(\s*(['"`])(?:(?!\2)[^\\]|\\.)*\2\s*\+/, `${file} : SQL collé avec +`)
  }
  assert.ok(checked > 5)
})

// --- Bloc 2, étape 10 : un jeton partenaire en lecture seule ---

async function partnerToken(restaurantId = 1) {
  const res = await client(adminToken)('/admin/partner-tokens', { method: 'POST', body: { partner: 'StatResto', restaurantId } })
  assert.equal(res.status, 201)
  return res.body
}

test('[règle 4] partenaire : lit les commandes de son restaurant, pas celles d\'un autre', async () => {
  const { accessToken } = await partnerToken(1)
  const api = client(accessToken)

  const mine = await api('/restaurants/1/orders?limit=100')
  assert.equal(mine.status, 200)
  assert.ok(mine.body.data.length > 0)
  assert.ok(mine.body.data.every(o => o.restaurantId === 1))
  assert.ok((await api('/orders?limit=100')).body.data.every(o => o.restaurantId === 1))
  assert.equal((await api(`/orders/${mine.body.data[0].id}`)).status, 200)

  assertProblem(await api('/restaurants/2/orders'), 403)
  const other = query('SELECT id FROM orders WHERE restaurant_id = 2 LIMIT 1')[0].id
  assertProblem(await api(`/orders/${other}`), 404)
})

test('[règle 4] partenaire : créer, payer, ou toute autre route → 403, et rien ne change en base', async () => {
  const order = (await createOrder(client())).body
  const { accessToken } = await partnerToken(1)
  const api = client(accessToken)
  const counts = () => query('SELECT (SELECT COUNT(*) FROM orders) AS orders, (SELECT COUNT(*) FROM payments) AS payments, (SELECT COUNT(*) FROM partner_tokens) AS tokens')
  const before = counts()

  assertProblem(await createOrder(api), 403)
  assertProblem(await api(`/orders/${order.id}/payments`, { method: 'POST', headers: { 'Idempotency-Key': randomUUID() } }), 403)
  for (const [route, rule] of Object.entries(ROUTE_RULES)) {
    if (rule === 'public' || rule.includes('orders:read')) continue
    const [method, path] = route.split(' ')
    const res = await client(accessToken)(path.replace('/v1', '').replace(/:\w+/g, '1'), { method, ...(method !== 'GET' && { body: {} }) })
    assertProblem(res, 403)
  }
  assert.deepEqual(counts(), before)
})

test('[règle 4] partenaire : un accès retiré est refusé tout de suite, les autres continuent', async () => {
  const a = await partnerToken(1)
  const b = await partnerToken(1)
  assert.equal((await client(a.accessToken)('/restaurants/1/orders')).status, 200)

  const admin = client(adminToken)
  assert.equal((await admin(`/admin/partner-tokens/${a.id}`, { method: 'DELETE' })).status, 204)
  assertProblem(await client(a.accessToken)('/restaurants/1/orders'), 401)
  assert.equal((await client(b.accessToken)('/restaurants/1/orders')).status, 200)

  const list = await admin('/admin/partner-tokens')
  assert.ok(list.body.data.find(t => t.id === a.id).revokedAt)
  assert.ok(!JSON.stringify(list.body).includes('eyJ'), 'la liste ne doit pas contenir de jeton')
  assertProblem(await admin('/admin/partner-tokens/inconnu', { method: 'DELETE' }), 404)
})

test('[règle 4] partenaire : seul un admin émet un jeton, et modifier ses limites casse la signature', async () => {
  const body = { partner: 'Pirate', restaurantId: 1 }
  assertProblem(await client()('/admin/partner-tokens', { method: 'POST', body }), 403)
  for (const bad of [{ partner: 'X' }, { partner: '', restaurantId: 1 }, { partner: 'X', restaurantId: 9999 }, { partner: 'X', restaurantId: '1' }]) {
    assertProblem(await client(adminToken)('/admin/partner-tokens', { method: 'POST', body: bad }), 422)
  }

  const [header, payload, signature] = (await partnerToken(1)).accessToken.split('.')
  const changed = { ...JSON.parse(Buffer.from(payload, 'base64url')), restaurantId: 2 }
  const forged = [header, Buffer.from(JSON.stringify(changed)).toString('base64url'), signature].join('.')
  assertProblem(await client(forged)('/restaurants/2/orders'), 401)
})

// --- Bloc 2, étape 11 : les attaques du cours, une par règle au minimum (voir le tableau du README) ---

test('[règle 8] sans clé de signature, ou avec une clé trop courte, l\'API refuse de démarrer', async () => {
  for (const secret of ['', 'secret', 'x'.repeat(31)]) {
    const child = spawn(process.execPath, ['.output/server/index.mjs'], {
      env: { ...process.env, PORT: String(PORT + 1000), DB_PATH: join(dataDir, 'jamais.sqlite'), JWT_SECRET: secret },
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    let logs = ''
    child.stderr.on('data', (chunk) => { logs += chunk })
    const timer = setTimeout(() => child.kill(), 5000)
    const code = await new Promise(resolve => child.on('close', resolve))
    clearTimeout(timer)
    assert.ok(code > 0, `démarrée avec une clé de ${secret.length} caractères`)
    assert.match(logs, /JWT_SECRET/)
  }
})

test('[règle 8] un jeton signé avec une clé devinable est refusé, et aucun secret n\'est dans le code ni le build', async () => {
  for (const key of ['secret', 'changeme', 'JWT_SECRET', 'miamzy'.repeat(6)]) {
    const forged = await new SignJWT({ role: 'admin' }).setProtectedHeader({ alg: 'HS256' }).setSubject('1').setExpirationTime('5m')
      .sign(new TextEncoder().encode(key))
    assertProblem(await client(forged)('/admin/orders'), 401)
  }

  assert.match(readFileSync('.gitignore', 'utf8'), /^\.env$/m)
  assert.doesNotMatch(readFileSync('.env.example', 'utf8'), /^(JWT_SECRET|DEMO_PASSWORD)=\S/m)
  for (const dir of ['server', 'app', '.output/server/chunks', '.output/public']) {
    for (const file of readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(ts|vue|m?js)$/.test(f.name))) {
      const code = readFileSync(join(file.parentPath, file.name), 'utf8')
      assert.doesNotMatch(code, /(JWT_SECRET|DEMO_PASSWORD)\s*[=:]\s*["'`]\w/, `${file.name} contient un secret`)
    }
  }
})

// --- Bloc 2, étape 12 (bonus) : l'écran d'autorisation ---

const APP = 'statmiam'
const pkce = () => {
  const codeVerifier = randomBytes(32).toString('base64url')
  return { codeVerifier, codeChallenge: createHash('sha256').update(codeVerifier).digest('base64url') }
}
const authorize = (token, codeChallenge) => client(token)('/authorizations', { method: 'POST', body: { appId: APP, codeChallenge } })
const exchange = body => client(null)('/partner-token', { method: 'POST', body: { appId: APP, ...body } })

test('accord du client : le code donne un jeton limité à ses commandes, en lecture seule', async () => {
  const { codeVerifier, codeChallenge } = pkce()
  await createOrder(client())
  const { status, body: { code } } = await authorize(clientToken, codeChallenge)
  assert.equal(status, 201)
  const grant = await exchange({ code, codeVerifier })
  assert.equal(grant.status, 201)

  const partner = client(grant.body.accessToken)
  const orders = await partner('/orders?limit=100')
  assert.equal(orders.status, 200)
  assert.ok(orders.body.data.length > 0)
  assert.ok(orders.body.data.every(o => o.userId === idOf(clientToken)))
  assertProblem(await createOrder(partner), 403)
  assertProblem(await partner(`/users/${idOf(clientToken)}`), 403)
  assertProblem(await partner('/restaurants/1/orders'), 403)
  assertProblem(await partner('/authorizations'), 403)
})

test('[règle 4] le client retire son accord → le jeton est refusé ; un autre client ne peut pas le faire à sa place', async () => {
  const { codeVerifier, codeChallenge } = pkce()
  const { code } = (await authorize(clientToken, codeChallenge)).body
  const { id, accessToken } = (await exchange({ code, codeVerifier })).body

  assertProblem(await client(client2Token)(`/authorizations/${id}`, { method: 'DELETE' }), 404)
  assertProblem(await client(adminToken)(`/admin/partner-tokens/${id}`, { method: 'DELETE' }), 404)
  assert.ok(!(await client(client2Token)('/authorizations')).body.data.some(g => g.id === id))
  assert.equal((await client(accessToken)('/orders')).status, 200)

  assert.equal((await client()(`/authorizations/${id}`, { method: 'DELETE' })).status, 204)
  assertProblem(await client(accessToken)('/orders'), 401)
  assert.ok((await client()('/authorizations')).body.data.find(g => g.id === id).revokedAt)
})

test('[règle 4] un code volé, rejoué ou inventé ne donne aucun jeton', async () => {
  const grants = () => query('SELECT COUNT(*) AS n FROM partner_tokens')[0].n
  const { codeVerifier, codeChallenge } = pkce()

  const stolen = (await authorize(clientToken, codeChallenge)).body.code
  const used = (await authorize(clientToken, codeChallenge)).body.code
  assert.equal((await exchange({ code: used, codeVerifier })).status, 201)
  const before = grants()

  assertProblem(await exchange({ code: stolen, codeVerifier: pkce().codeVerifier }), 400) // volé, sans le secret du partenaire
  assertProblem(await exchange({ code: stolen, codeVerifier }), 400) // détruit par l'essai raté
  assertProblem(await exchange({ code: used, codeVerifier }), 400) // rejoué
  assertProblem(await exchange({ code: 'invente', codeVerifier }), 400)
  assertProblem(await authorize(clientToken, 'court'), 422)
  assertProblem(await authorize(null, codeChallenge), 401)
  assertProblem(await authorize(adminToken, codeChallenge), 403)
  assert.equal(grants(), before)
})

test('l\'écran d\'autorisation ne peut pas être affiché dans la page d\'un autre site', async () => {
  const res = await fetch(`http://localhost:${PORT}/autoriser`)
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('x-frame-options'), 'DENY')
  assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/)
})

// À garder en dernier : il bloque les connexions depuis cette adresse IP.
test('[règle 2] un mot de passe essayé sur beaucoup de comptes est bloqué par IP, même en changeant les en-têtes', async () => {
  const statuses = []
  for (let i = 0; i < 25; i++) {
    const res = await fetch(`http://127.0.0.1:${PORT}/v1/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': randomUUID(), 'X-Forwarded-For': `10.0.0.${i}` },
      body: JSON.stringify({ email: `cible-${i}@example.com`, password: 'azerty123456' }),
    })
    statuses.push(res.status)
  }
  assert.ok(statuses.filter(s => s === 401).length <= 20)
  assert.equal(statuses.at(-1), 429)
})
