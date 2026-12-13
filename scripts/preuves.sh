#!/usr/bin/env bash
# Regénère les preuves des étapes 1 à 7 et du bonus dans preuves/bloc1/.
# Démarre le serveur de prod sur une base neuve (dossier temporaire), rejoue chaque étape avec curl.
# Usage : pnpm build && scripts/preuves.sh
set -euo pipefail
cd "$(dirname "$0")/.."

PORT=3456
BASE="http://localhost:$PORT/v1"
DATA_DIR="$(mktemp -d)"
DB="$DATA_DIR/db.sqlite"
OUT="${OUT:-preuves/bloc1}"
export DEMO_PASSWORD="$(openssl rand -hex 16)" JWT_SECRET="$(openssl rand -hex 32)"

PORT=$PORT DB_PATH="$DB" node .output/server/index.mjs >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null; rm -rf "$DATA_DIR"' EXIT
until curl -s -o /dev/null "$BASE/users/1"; do sleep 0.2; done

# Depuis le bloc 2, toutes les routes demandent un jeton : l'admin lit, le client commande et paie.
token() {
  local credentials
  credentials="$(printf '{"email":"%s","password":"%s"}' "$1" "$DEMO_PASSWORD")"
  curl -s -X POST "$BASE/login" -H 'Content-Type: application/json' -d "$credentials" \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).accessToken))'
}
export TOKEN="$(token admin@miamzy.test)"
AUTH=(-H "Authorization: Bearer $TOKEN")
AUTH_CLIENT=(-H "Authorization: Bearer $(token client1@miamzy.test)")

# Affiche la commande puis la réponse brute (statut, en-têtes utiles, corps JSON indenté).
call() {
  local title="$1"; shift
  local name=TOKEN_ADMIN auth=("${AUTH[@]}")
  if [[ "$*" == *"-X POST"* ]]; then name=TOKEN_CLIENT; auth=("${AUTH_CLIENT[@]}"); fi
  echo "### $title"
  echo
  echo '```console'
  { printf '$ curl'; for a in "$@"; do if [[ "$a" =~ [[:space:]\{\[] ]]; then printf " '%s'" "$a"; else printf ' %s' "$a"; fi; done; printf " -H \"Authorization: Bearer \$$name\""; echo; } | sed "s#http://localhost:$PORT#http://localhost:3000#g"
  local headers="$DATA_DIR/h" body="$DATA_DIR/b"
  curl -s -D "$headers" -o "$body" "${auth[@]}" "$@"
  sed -n '1p' "$headers" | tr -d '\r'
  grep -iE '^(content-type|location|retry-after|idempotent-replayed|ratelimit-remaining):' "$headers" | tr -d '\r' || true
  echo
  node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");try{console.log(JSON.stringify(JSON.parse(s),null,2))}catch{console.log(s)}' "$body"
  echo '```'
  echo
}

sql() {
  echo '```console'
  echo "sqlite> $1"
  node -e '
    const { DatabaseSync } = require("node:sqlite")
    const rows = new DatabaseSync(process.argv[1], { readOnly: true }).prepare(process.argv[2]).all()
    console.table(rows)
  ' "$DB" "$1"
  echo '```'
  echo
}

J='Content-Type: application/json'

# ---------------------------------------------------------------- Étape 1
{
  echo "# Étape 1 — Les cinq routes qui marchent"
  echo
  echo "Base de démo : 25 restaurants, 200 utilisateurs, 5 000 commandes."
  echo
  sql "SELECT (SELECT COUNT(*) FROM restaurants) AS restaurants, (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM orders) AS orders"
  call "1. Lister les commandes (GET /v1/orders)" "$BASE/orders?limit=2"
  call "2. Voir une commande (GET /v1/orders/42)" "$BASE/orders/42"
  call "3. Créer une commande dans un restaurant → 201 + Location" -X POST "$BASE/restaurants/3/orders" -H "$J" -d '{"userId":7,"items":[{"dishId":17,"quantity":2},{"dishId":20,"quantity":1}]}'
  call "4. Payer la commande créée → 201" -X POST "$BASE/orders/5001/payments" -H 'Idempotency-Key: 6f1c2e0a-etape1'
  call "5. Voir un profil utilisateur (GET /v1/users/7)" "$BASE/users/7"
} > "$OUT/etape-1.md"

# ---------------------------------------------------------------- Étape 2
{
  echo "# Étape 2 — Des erreurs qui disent la vérité"
  echo
  echo "Trois erreurs différentes, une seule forme (Problem Details, RFC 9457) : \`type\`, \`title\`, \`status\`, \`detail\`, \`instance\`."
  echo
  call "Commande inexistante → 404" "$BASE/orders/999999"
  call "Panier vide → 422 avec un message utile" -X POST "$BASE/restaurants/1/orders" -H "$J" -d '{"userId":1,"items":[]}'
  call "JSON illisible → 400 (jamais 500)" -X POST "$BASE/restaurants/1/orders" -H "$J" -d '{"userId":1,"items":['
} > "$OUT/etape-2.md"

# ---------------------------------------------------------------- Étape 3
{
  echo "# Étape 3 — Une liste qui ne déborde jamais"
  echo
  echo "Par défaut 20, maximum 100. La requête SQL exécutée est dans DECISIONS.md (étape 3)."
  echo
  echo "### Demande de 100 000 commandes"
  echo
  echo '```console'
  echo "\$ curl -s 'http://localhost:3000/v1/orders?limit=100000'   # résumé : nombre d'éléments reçus + page"
  curl -s "${AUTH[@]}" "$BASE/orders?limit=100000" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s);console.log(JSON.stringify({nombre:r.data.length,page:r.page},null,2))})'
  echo '```'
  echo
  echo "### Sans paramètre : 20 par défaut, puis page suivante avec le curseur"
  echo
  echo '```console'
  FIRST="$(curl -s "${AUTH[@]}" "$BASE/orders")"
  CURSOR="$(echo "$FIRST" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).page.nextCursor))')"
  echo "\$ curl -s 'http://localhost:3000/v1/orders'   # résumé : nombre, ids reçus + page"
  echo "$FIRST" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s);console.log(JSON.stringify({nombre:r.data.length,ids:r.data.map(o=>o.id).join(", "),page:r.page},null,2))})'
  echo "\$ curl -s 'http://localhost:3000/v1/orders?cursor=$CURSOR'   # résumé : nombre, ids reçus + page"
  curl -s "${AUTH[@]}" "$BASE/orders?cursor=$CURSOR" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s);console.log(JSON.stringify({nombre:r.data.length,ids:r.data.map(o=>o.id).join(", "),page:r.page},null,2))})'
  echo '```'
  echo
} > "$OUT/etape-3.md"

# ---------------------------------------------------------------- Étape 4
curl -s "${AUTH_CLIENT[@]}" -X POST "$BASE/restaurants/2/orders" -H "$J" -d '{"userId":12,"items":[{"dishId":9,"quantity":1}]}' >/dev/null   # commande 5002
curl -s "${AUTH_CLIENT[@]}" -X POST "$BASE/restaurants/2/orders" -H "$J" -d '{"userId":12,"items":[{"dishId":10,"quantity":2}]}' >/dev/null  # commande 5003
{
  echo "# Étape 4 — Un paiement qu'on peut rejouer"
  echo
  echo "Le même paiement envoyé 3 fois avec la même clé (réseau qui coupe, appli qui réessaie)."
  echo
  call "Essai 1" -X POST "$BASE/orders/5002/payments" -H 'Idempotency-Key: 3b7e9c1d-paiement-5002'
  call "Essai 2 (même clé)" -X POST "$BASE/orders/5002/payments" -H 'Idempotency-Key: 3b7e9c1d-paiement-5002'
  call "Essai 3 (même clé)" -X POST "$BASE/orders/5002/payments" -H 'Idempotency-Key: 3b7e9c1d-paiement-5002'
  echo "→ Les trois réponses sont identiques (même \`id\`, même \`createdAt\`), les rejeux portent \`Idempotent-Replayed: true\`."
  echo
  call "Une autre clé (autre commande) → nouveau paiement" -X POST "$BASE/orders/5003/payments" -H 'Idempotency-Key: 8d2f4a6b-paiement-5003'
  call "Une autre clé sur la commande déjà payée → 409 (une commande ne se paie qu'une fois)" -X POST "$BASE/orders/5002/payments" -H 'Idempotency-Key: 0000aaaa-nouvel-essai'
  call "Sans clé → refusé avec un message clair" -X POST "$BASE/orders/5003/payments"
  echo "### Table payments : un seul paiement pour la commande 5002"
  echo
  sql "SELECT id, order_id, amount_cents, idempotency_key, created_at FROM payments WHERE order_id IN (5002, 5003)"
} > "$OUT/etape-4.md"

# ---------------------------------------------------------------- Étape 5
{
  echo "# Étape 5 — Un profil sans fuite"
  echo
  echo "### Champs stockés en base pour un utilisateur"
  echo
  sql "SELECT name, type FROM pragma_table_info('users')"
  sql "SELECT * FROM users WHERE id = 7"
  call "Ce que renvoie l'API : seulement id, displayName, memberSince" "$BASE/users/7"
  echo "Aucune autre route ne renvoie d'utilisateur : les commandes ne contiennent que \`userId\`."
  echo
} > "$OUT/etape-5.md"

# ---------------------------------------------------------------- Étape 7
{
  echo "# Étape 7 — Une évolution sans casse"
  echo
  echo "Contrat passé en 1.1.0 (openapi.yaml) : ajouts uniquement, rien de renommé ni supprimé."
  echo
  call "Sans code promo : même requête et mêmes champs qu'avant (+ nouveaux champs)" -X POST "$BASE/restaurants/1/orders" -H "$J" -d '{"userId":1,"items":[{"dishId":1,"quantity":2}]}'
  call "Avec code promo BIENVENUE10 (-10 %, appliqué une seule fois)" -X POST "$BASE/restaurants/1/orders" -H "$J" -d '{"userId":1,"items":[{"dishId":1,"quantity":2}],"promoCode":"BIENVENUE10"}'
  call "Code expiré → 422" -X POST "$BASE/restaurants/1/orders" -H "$J" -d '{"userId":1,"items":[{"dishId":1,"quantity":2}],"promoCode":"NOEL2025"}'
} > "$OUT/etape-7.md"

# ---------------------------------------------------------------- Étape 6 (en dernier : il épuise la limite du client)
{
  echo "# Étape 6 — Un compteur à l'entrée"
  echo
  echo "Limite : 100 requêtes / 60 s par client. Boucle : \`scripts/rate-limit-loop.sh\`."
  echo
  echo '```console'
  echo '$ scripts/rate-limit-loop.sh http://localhost:3000/v1/orders/1 client-a'
  scripts/rate-limit-loop.sh "$BASE/orders/1" client-a
  echo '```'
  echo
  call "Réponse quand la limite est dépassée : 429 + Retry-After" -H 'X-Api-Key: client-a' "$BASE/orders/1"
  call "Un deuxième client n'est pas bloqué" -H 'X-Api-Key: client-b' "$BASE/orders/1"
  echo "Une requête refusée ne touche pas la base : le contrôle est dans \`server/middleware/1.rate-limit.ts\`, exécuté avant les routes."
  echo "Fonctionnement avec 3 serveurs : voir DECISIONS.md (étape 6)."
  echo
} > "$OUT/etape-6.md"

# ---------------------------------------------------------------- Bonus étape 9
{
  echo "# Bonus étape 9 — Le téléphone du livreur"
  echo
  echo "Deux livreurs simulés pendant 10 s (\`scripts/drivers-demo.mjs\`) : limite par livreur de 3 positions / 5 s."
  echo
  echo '```console'
  echo '$ node --env-file=.env scripts/drivers-demo.mjs http://localhost:3000/v1'
  node scripts/drivers-demo.mjs "$BASE"
  echo '```'
  echo
  echo "Le livreur 2 (50 positions/s) reçoit des 429, le livreur 1 n'en reçoit aucun : chacun a son propre compteur."
  echo
} > "$OUT/etape-9-bonus.md"

echo "Preuves écrites dans $OUT/"
