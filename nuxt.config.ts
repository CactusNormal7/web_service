// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  routeRules: {
    // L'écran d'autorisation ne peut pas être affiché dans la page d'un autre site (faux boutons par-dessus), ni gardé en cache.
    '/autoriser': {
      headers: {
        'Content-Security-Policy': 'frame-ancestors \'none\'',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store',
      },
    },
  },
  nitro: {
    // Toutes les erreurs sortent au format Problem Details (RFC 9457)
    errorHandler: '~~/server/error',
  },
})
