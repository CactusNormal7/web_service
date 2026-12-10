// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  nitro: {
    // Toutes les erreurs sortent au format Problem Details (RFC 9457)
    errorHandler: '~~/server/error',
  },
})
