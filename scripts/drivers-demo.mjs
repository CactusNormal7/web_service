// Bonus étape 9 : deux livreurs simulés pendant 10 s.
// - livreur 1 : normal, une position toutes les 5 s (accéléré ici : toutes les 2,5 s… reste sous la limite)
// - livreur 2 : bugué, 50 positions par seconde
// Les routes demandent un jeton depuis le bloc 2 : export TOKEN=… (POST /v1/login).
// Usage : node scripts/drivers-demo.mjs [http://localhost:3000/v1]
const BASE = process.argv[2] ?? 'http://localhost:3000/v1'
const Authorization = `Bearer ${process.env.TOKEN ?? ''}`
const DURATION_MS = 10_000
const stats = { 1: {}, 2: {} }

async function send(driverId, apiKey) {
  const res = await fetch(`${BASE}/drivers/${driverId}/position`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey, Authorization },
    body: JSON.stringify({ lat: 45.9 + Math.random() / 100, lng: 6.12 + Math.random() / 100 }),
  })
  stats[driverId][res.status] = (stats[driverId][res.status] ?? 0) + 1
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

const latest = await (await fetch(`${BASE}/drivers/1/position`, { headers: { 'X-Api-Key': 'client-app', Authorization } })).json()
console.log('Livreur 1 (normal, 1 position / 2,5 s) :', stats[1])
console.log('Livreur 2 (bugué, 50 positions / s)    :', stats[2])
console.log('Le client lit la position du livreur 1 :', latest)
