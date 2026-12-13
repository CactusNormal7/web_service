// Bonus étape 9 : deux livreurs simulés pendant 10 s.
// - livreur 1 : normal, une position toutes les 5 s (accéléré ici : toutes les 2,5 s… reste sous la limite)
// - livreur 2 : bugué, 50 positions par seconde
// Se connecte avec les comptes de démo (DEMO_PASSWORD) : chaque livreur envoie sa propre position.
// Usage : node --env-file=.env scripts/drivers-demo.mjs [http://localhost:3000/v1]
const BASE = process.argv[2] ?? 'http://localhost:3000/v1'
const DURATION_MS = 10_000
const stats = { 1: {}, 2: {} }

async function login(email) {
  const res = await fetch(`${BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': 'demo-login' },
    body: JSON.stringify({ email, password: process.env.DEMO_PASSWORD }),
  })
  if (!res.ok) throw new Error(`Connexion de ${email} refusée (${res.status}) : vérifiez DEMO_PASSWORD.`)
  const { accessToken } = await res.json()
  const { sub } = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url'))
  return { id: sub, Authorization: `Bearer ${accessToken}` }
}

const drivers = { 1: await login('livreur@miamzy.test'), 2: await login('livreur2@miamzy.test') }
const admin = await login('admin@miamzy.test')

async function send(n, apiKey) {
  const { id, Authorization } = drivers[n]
  const res = await fetch(`${BASE}/drivers/${id}/position`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey, Authorization },
    body: JSON.stringify({ lat: 45.9 + Math.random() / 100, lng: 6.12 + Math.random() / 100 }),
  })
  stats[n][res.status] = (stats[n][res.status] ?? 0) + 1
  return res.status
}

const end = Date.now() + DURATION_MS
const normal = setInterval(() => send(1, 'driver-1'), 2500)
const buggy = setInterval(() => send(2, 'driver-2'), 20)
send(1, 'driver-1')

await new Promise(r => setTimeout(r, end - Date.now()))
clearInterval(normal)
clearInterval(buggy)
await new Promise(r => setTimeout(r, 300))

const latest = await (await fetch(`${BASE}/drivers/${drivers[1].id}/position`, { headers: { 'X-Api-Key': 'admin-app', Authorization: admin.Authorization } })).json()
console.log('Livreur 1 (normal, 1 position / 2,5 s) :', stats[1])
console.log('Livreur 2 (bugué, 50 positions / s)    :', stats[2])
console.log('L\'admin lit la position du livreur 1  :', latest)
