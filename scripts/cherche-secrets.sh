#!/usr/bin/env bash
# Cherche les secrets dans TOUT l'historique Git (toutes les branches, tous les commits).
# Les valeurs viennent de .env et ne sont jamais affichées. Code de sortie 1 si un secret est trouvé.
set -uo pipefail
cd "$(dirname "$0")/.."

fail=0
ok() { echo "  OK     $1"; }
ko() { echo "  FUITE  $1"; fail=1; }
# Lu par Node, comme le fait l'API : guillemets et commentaires de fin de ligne compris.
value() { node --env-file=.env -p "process.env.$1 ?? ''"; }
commits=$(git rev-list --all)

echo "Historique : $(echo "$commits" | wc -l | tr -d ' ') commits"

echo "1. Les valeurs de .env"
for name in JWT_SECRET DEMO_PASSWORD; do
  secret=$(value "$name")
  if [ -z "$secret" ]; then echo "  --     $name est vide dans .env"; continue; fi
  if [ "${#secret}" -lt 12 ]; then
    echo "  !!     $name (${#secret} caractères) : trop court pour être cherché, à réserver à une démo locale"
    continue
  fi
  # La valeur passe par l'entrée standard : elle n'apparaît pas dans la liste des programmes.
  hits=$(printf '%s\n' "$secret" | git grep -lF -f - $commits -- | wc -l | tr -d ' ')
  [ "$hits" = 0 ] && ok "$name (${#secret} caractères) : 0 résultat" || ko "$name : $hits résultat(s), il faut le changer"
done
secret=$(value JWT_SECRET)
[ "${#secret}" -ge 32 ] && ok "JWT_SECRET fait au moins 32 caractères" || ko "JWT_SECRET est trop court"

echo "2. Les fichiers qui ne doivent jamais être commités"
files=$(git log --all --format= --name-only | sort -u | grep -E '(^|/)\.env($|\.)|\.(sqlite|pem|key)$' | grep -v '\.env\.example$')
[ -z "$files" ] && ok "aucun .env, aucune base, aucune clé" || ko "$files"
git check-ignore -q .env && ok ".env est ignoré par Git" || ko ".env n'est pas ignoré par Git"
grep -qE '^(JWT_SECRET|DEMO_PASSWORD)=.+' .env.example && ko ".env.example contient une valeur" || ok ".env.example ne contient aucune valeur secrète"

echo "3. Les formes de secrets connues (hors TP/, qui contient les faux secrets du cours)"
pattern='-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}|sk_live_[A-Za-z0-9]+|(SECRET|PASSWORD)=["'"'"']?[A-Za-z0-9+/_-]{8,}'
hits=$(git grep -hIE -e "$pattern" $commits -- . ':!TP' | sort -u)
[ -z "$hits" ] && ok "0 résultat" || ko "à vérifier : $hits"

echo "4. Les jetons (un jeton expiré ne sert plus à rien)"
git grep -hoE 'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*' $commits -- | sort -u | node -e '
  const tokens = require("node:fs").readFileSync(0, "utf8").split("\n").filter(Boolean)
  const live = tokens.filter((t) => {
    try { return !(JSON.parse(Buffer.from(t.split(".")[1], "base64url")).exp * 1000 < Date.now()) } catch { return false }
  })
  console.log(`  ${live.length ? "FUITE " : "OK    "} ${tokens.length} jeton(s) trouvé(s), dont ${live.length} encore valable(s)`)
  process.exit(live.length ? 1 : 0)' || fail=1

[ "$fail" = 0 ] && echo "Résultat : aucune fuite trouvée. Le texte des images n'est pas lu." || echo "Résultat : un secret a fui, il faut le CHANGER (l'effacer du fichier ne suffit pas)."
exit "$fail"
