#!/usr/bin/env bash
# Étape 6 : envoie 200 requêtes d'un même client et compte les 200 et les 429.
# Usage : scripts/rate-limit-loop.sh [url] [clé-api]
URL="${1:-http://localhost:3000/v1/orders/1}"
KEY="${2:-client-a}"
for i in $(seq 1 200); do
  curl -s -o /dev/null -w '%{http_code}\n' -H "X-Api-Key: $KEY" "$URL"
done | sort | uniq -c
