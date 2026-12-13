/** GET /v1/admin/orders — toutes les commandes de tous les clients, réservée à l'admin (voir utils/routeRules.ts). */
export default defineEventHandler(event => listOrders(event))
