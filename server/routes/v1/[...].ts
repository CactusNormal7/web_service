/** Toute route /v1 inconnue : 404 au format Problem Details. */
export default defineEventHandler((event) => {
  throw notFound(`Aucune route ne correspond à ${event.method} ${event.path.split('?')[0]}.`)
})
