# Chapitre 1 — Concevoir une API REST pro (résumé)

Source : https://ic-etagsolutions.com/cours/web-services/chapitre-1/presentation.html (fil rouge : **Miamzy**, livraison de repas.)

## Les 9 règles (à citer dans les réponses)
| # | Règle | En bref |
|---|---|---|
| 1 | Des noms dans l'URL, l'action dans le verbe HTTP | `/orders`, `/orders/12`, noms au pluriel |
| 2 | Le code HTTP dit la vérité | 2xx / 4xx / 5xx, Problem Details (RFC 9457) |
| 3 | Jamais de liste sans limite | pagination `limit` / `cursor`, un maximum |
| 4 | Rejouer une requête ne rejoue pas l'effet | idempotence, en-tête `Idempotency-Key` |
| 5 | Ne renvoyer que ce que l'écran affiche | DTO, liste blanche en sortie (OWASP API3) |
| 6 | Un compteur à l'entrée | rate limiting, 429 + `Retry-After` |
| 7 | On ajoute, on ne casse pas | versioning `/v1`, dépréciation avec `Sunset` |
| 8 | Le contrat d'abord, le code ensuite | OpenAPI 3.1, design-first |
| 9 | Ce qui n'est pas testé est déjà cassé | tests cas normal + cas d'erreur en CI |
