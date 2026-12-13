<script setup lang="ts">
// Démo : StatMiam, une application partenaire. Elle ne voit jamais le mot de passe du client.
const APP_ID = 'statmiam'
const route = useRoute()
const orders = ref<{ id: number; totalCents: number; createdAt: string }[]>()
const error = ref('')
let token = ''

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)))

/** PKCE : le partenaire envoie l'empreinte d'un secret, et le secret lui-même seulement à l'échange. Un code volé ne suffit pas. */
async function connect() {
  const verifier = random()
  const state = random()
  sessionStorage.setItem('statmiam', JSON.stringify({ verifier, state }))
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  window.location.assign(`/autoriser?${new URLSearchParams({ app_id: APP_ID, code_challenge: challenge, state })}`)
}

async function loadOrders() {
  error.value = ''
  orders.value = undefined
  try {
    orders.value = (await callApi<{ data: NonNullable<typeof orders.value> }>('/orders?limit=5', { token })).data
  } catch (e) {
    error.value = messageOf(e)
  }
}

onMounted(async () => {
  const { code, state, error: refused } = route.query
  if (!code && !refused) return
  const saved = JSON.parse(sessionStorage.getItem('statmiam') ?? '{}')
  sessionStorage.removeItem('statmiam')
  window.history.replaceState({}, '', '/partenaire') // Le code ne reste pas dans l'adresse.

  // « state » prouve que cette réponse correspond bien à une demande faite ici.
  if (!saved.state || saved.state !== state) error.value = 'Réponse inattendue, recommencez.'
  else if (refused) error.value = 'Vous avez refusé l\'accès à vos commandes.'
  else {
    try {
      token = (await callApi<{ accessToken: string }>('/partner-token', { method: 'POST', body: { appId: APP_ID, code, codeVerifier: saved.verifier } })).accessToken
      await loadOrders()
    } catch (e) {
      error.value = messageOf(e)
    }
  }
})
</script>

<template>
  <section>
    <h1>StatMiam</h1>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="orders">
      <p>Accès accordé. Vos dernières commandes :</p>
      <ul>
        <li v-for="o in orders" :key="o.id">n°{{ o.id }} : {{ (o.totalCents / 100).toFixed(2).replace('.', ',') }} €</li>
      </ul>
      <button @click="loadOrders">Actualiser</button>
    </template>
    <template v-else>
      <p>Vos statistiques de commandes, à partir de votre compte Miamzy.</p>
      <button @click="connect">Connecter mon compte Miamzy</button>
    </template>
  </section>
</template>
