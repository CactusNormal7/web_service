/** Au démarrage : sans clé de signature valable, l'API refuse de se lancer. */
export default defineNitroPlugin(() => {
  jwtSecret()
})
