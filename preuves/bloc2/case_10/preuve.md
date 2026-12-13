# Étape 10 — Un jeton partenaire en lecture seule

Images générées à partir de vraies requêtes `curl`, sur une copie de la base (port 3977).

## L'admin émet le jeton

![Émission](emission.png)

## 1. Lire les commandes de ce restaurant → 200

![Lecture : 200](lecture.png)

## 2. Créer ou payer une commande → 403

![Écriture : 403](ecriture.png)

## 3. Lire les commandes d'un autre restaurant → 403

![Autre restaurant : 403](autre_restaurant.png)

## Retirer l'accès sans toucher aux autres

![Révocation](revocation.png)
