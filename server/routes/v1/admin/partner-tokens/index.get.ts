/** GET /v1/admin/partner-tokens — les 100 derniers accès donnés par l'admin, sans les jetons. */
export default defineEventHandler(() => ({ data: listRestaurantTokens() }))
