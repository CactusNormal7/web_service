# Partie 1 — Études de cas (~2 h 30, 10 cas)

Source : https://ic-etagsolutions.com/cours/web-services/chapitre-1/tp.html#partie1

Pas de code, pas d'IA. Une réponse sans « parce que » ne rapporte rien.

Pour chaque cas :
- où est le problème ;
- le dégât concret (prix, sécurité, montée en charge) ;
- le principe du cours qui s'applique ;
- la réécriture / correction ;
- la question de suivi propre au cas.

Les extraits sont en JavaScript, à lire comme du pseudo-code.

## Cas 1 — Les routes de l'intranet (12 min)
App de notes d'une école, 5 routes. Plusieurs utilisent GET pour des actions qui modifient des données (dont une suppression en GET).
→ Réécrire les routes avec les bonnes méthodes HTTP.

## Cas 2 — La place F7 (12 min)
API de réservation de cinéma : place déjà prise → HTTP 200 avec `{ ok: false, error: "E42" }`. L'app affiche « confirmé ».
→ Réécrire la réponse complète (status, header, body). Expliquer E42 et qui doit le connaître.

## Cas 3 — La page d'accueil met 9 secondes (12 min)
Route produits d'une boutique en ligne qui charge tous les produits, sans pagination (80 000 aujourd'hui).
→ Écrire la requête du front et la réponse de l'API.

## Cas 4 — Trois dons de 20 € (12 min)
API de dons : insère un enregistrement puis débite la carte, sans idempotence. Un retry réseau = trois débits.
→ Décrire la correction étape par étape.

## Cas 5 — La fiche du conducteur (12 min)
Endpoint conducteur d'une app de covoiturage qui expose des champs sensibles (téléphone, adresse, IBAN, hash du mot de passe, n° de permis…).
→ Trier les 8 champs : public / conducteur seulement / jamais exposé. Répondre à « le front ne les affiche pas ».

## Cas 6 — La facture de mars (15 min)
API météo gratuite sans rate limit. Un partenaire interroge chaque seconde par visiteur → facture du fournisseur × 40.
→ Proposer une limite (qui est compté, la limite, la réponse quand elle est dépassée).
→ Cas d'une école derrière une seule IP.
→ La météo change-t-elle vraiment chaque seconde ? Un 2ᵉ problème n'est pas dans la liste des 9 règles du cours.

## Cas 7 — La mise à jour du 3 mars (15 min)
Changelog d'une API bancaire mobile, 5 changements : champ ajouté, champ renommé, champ supprimé, nouveau paramètre obligatoire, nouvelle route.
→ Classer chaque changement : cassant ou non.
→ Planifier v1 / v2.
→ Pour la ligne cassante, obtenir le même résultat métier sans rien casser.

## Cas 8 — La conversation (12 min)
Échange front / back. Prix et date envoyés dans des formats non documentés (centimes en entier, timestamp Unix) → « 2490 € » et « Invalid Date ».
→ Quel document aurait dû exister dès le premier jour ?
→ Lister au moins 4 malentendus.

## Cas 9 — Le test qui dit toujours oui (12 min)
Test de checkout qui vérifie seulement le HTTP 200, alors qu'un code promo est appliqué deux fois (panier de 50 € → 40,50 € au lieu de 45 €).
→ Réécrire le test pour attraper le bug.
→ Citer deux autres cas à tester.

## Cas 10 — Sept lignes, combien de problèmes ? (20 min)
Route de prod `/getUserOrders` : cherche un user via un id en query, puis liste ses commandes, sans vérifier si le user existe.
→ Trouver au moins 6 problèmes, les classer par gravité, réécrire la route.

## Mise en commun
Chaque groupe présente un cas tiré au sort au tableau, en 2 minutes.

## Livrable
`REPONSES.md` — 7 points (diagnostic juste, dégât concret, correction solide).
