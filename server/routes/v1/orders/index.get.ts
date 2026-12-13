/** GET /v1/orders — client : les siennes, livreur : celles qu'il livre, admin : toutes. */
export default defineEventHandler(event => listOrders(event))
