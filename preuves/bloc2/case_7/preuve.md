# Étape 7 — Des champs et des valeurs vérifiés

Images générées à partir de vraies requêtes `curl`, sur une copie de la base (port 3977).

Le tableau des champs acceptés et des valeurs permises est dans `DECISIONS.md` (bloc 2, étape 7). Les tests automatiques sont dans `tests/api.test.mjs`.

## 1. Modifier son profil avec `"role": "admin"` → le rôle reste `client`

![Rôle inchangé](role_admin.png)

## 2. Commande avec une quantité négative → 422

![Quantité négative : 422](quantite_negative.png)

## 3. Commande avec son propre prix → prix ignoré

Le client envoie 1 centime, l'API facture 2290 centimes (le prix en base).

![Prix envoyé ignoré](prix_envoye.png)

## 4. Statut de commande inexistant → 422

![Statut inconnu : 422](statut_inconnu.png)
