/** GET /v1/orders — client : les siennes, livreur : celles qu'il livre, admin : toutes, partenaire : celles de son jeton. */
export default defineEventHandler(event => listOrders(event))
