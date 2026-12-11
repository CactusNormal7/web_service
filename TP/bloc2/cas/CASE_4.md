# CAS 4 — Le partenaire nutrition

> La même salle de sport, un an plus tard (12 min). La salle signe un partenariat avec NutriApp, une appli de suivi alimentaire. Pour aller vite, on lui donne une clé d'API. Seuls 300 adhérents sur 12 000 utilisent NutriApp.

```http
GET /v1/members/88/health-data
X-Api-Key: partner-nutriapp-7d1f

HTTP/1.1 200 OK
{ "memberId": 88, "weight": 71.5, "heartRate": 64, "injuries": ["genou"] }

GET /v1/members/89/health-data
X-Api-Key: partner-nutriapp-7d1f

HTTP/1.1 200 OK
{ "memberId": 89, ... }
```

## Questions
1. À combien d'adhérents NutriApp a-t-elle accès ? À combien devrait-elle avoir accès ?
2. Qui a donné son accord pour que ces données sortent ? Est-ce un problème au regard du RGPD ?
3. NutriApp se fait pirater et sa clé fuit. Que faut-il faire, et quelles sont les conséquences pour les 300 utilisateurs ?
4. Décrivez le fonctionnement qu'il aurait fallu : qui clique où, et que reçoit NutriApp ?

<details><summary>Pistes</summary>

- Pensez à l'écran « Cette application souhaite accéder à votre compte ».
- Un jeton peut être limité de trois façons : à qui, à quoi, pour combien de temps.

</details>

## Réponses
1. Aux 12 000 adhérents, alors qu'elle ne devrait voir que les 300 qui utilisent NutriApp.

2. Personne ; oui, ce sont des données de santé qui sortent sans le consentement des adhérents.

3. Il faut révoquer la clé tout de suite, mais comme il n'y en a qu'une, les 300 utilisateurs perdent tous le service d'un coup.

4. Dans NutriApp, l'adhérent clique « Connecter ma salle », il est renvoyé sur le site de la salle, se connecte et accepte « lire mes données santé » ; NutriApp reçoit un jeton limité à cet adhérent, à la lecture, pour une durée donnée (OAuth 2).

Règle 4 : « On délègue un accès limité. »
