<script setup lang="ts">
// Écran d'autorisation de Miamzy. Le jeton du client reste en mémoire dans cette page : ni cookie, ni stockage, ni partage avec le partenaire.
const { app_id: appId, code_challenge: codeChallenge, state } = useRoute().query

const email = ref('')
const password = ref('')
const app = ref<{ name: string; redirectUri: string }>()
const error = ref('')
const busy = ref(false)
let token = ''

async function attempt(action: () => Promise<void>) {
  error.value = ''
  busy.value = true
  try {
    await action()
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}

const login = () => attempt(async () => {
  token = (await callApi<{ accessToken: string }>('/login', { method: 'POST', body: { email: email.value, password: password.value } })).accessToken
  password.value = ''
  app.value = await callApi(`/partner-apps/${encodeURIComponent(String(appId))}`, { token })
})

function goBack(redirectUri: string, result: Record<string, string>) {
  window.location.assign(`${redirectUri}?${new URLSearchParams({ ...result, state: String(state ?? '') })}`)
}

const refuse = () => goBack(app.value!.redirectUri, { error: 'access_denied' })
const accept = () => attempt(async () => {
  const { code, redirectUri } = await callApi<{ code: string; redirectUri: string }>('/authorizations', { method: 'POST', token, body: { appId, codeChallenge } })
  goBack(redirectUri, { code })
})
</script>

<template>
  <form v-if="!app" method="post" @submit.prevent="login">
    <h1>Connectez-vous à Miamzy</h1>
    <label>E-mail <input v-model="email" type="email" autocomplete="username" required></label>
    <label>Mot de passe <input v-model="password" type="password" autocomplete="current-password" required></label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button :disabled="busy">Se connecter</button>
  </form>

  <section v-else>
    <h1>Cette application souhaite lire vos commandes</h1>
    <p><strong>{{ app.name }}</strong> pourra voir vos commandes pendant 30 jours.</p>
    <p>Elle ne pourra ni commander, ni payer, ni voir votre profil. Vous pourrez retirer cet accès quand vous voulez.</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="actions">
      <button class="secondary" :disabled="busy" @click="refuse">Refuser</button>
      <button :disabled="busy" @click="accept">Autoriser</button>
    </div>
  </section>
</template>
