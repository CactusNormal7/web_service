# Étape 12 (bonus) — L'écran d'autorisation

Captures du vrai parcours dans un navigateur lancé par un script, sur une copie de la base (port 3977). L'image 3 vient de vraies requêtes `curl`.

## 1. L'application partenaire demande l'accès

![Écran d'autorisation](1_ecran_autorisation.png)

Si le client refuse, StatMiam ne reçoit rien :

![Refus](refus.png)

## 2. Le client autorise → un jeton limité à ses commandes

![Accès accordé](2_acces_accorde.png)

## 3. Le client retire son accord

![Révocation](3_revocation.png)

Le jeton de StatMiam est ensuite refusé (401) :

![Accès refusé](4_acces_refuse.png)
