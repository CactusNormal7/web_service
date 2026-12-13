# Études de cas, bloc 1 — Groupe : Jules BESSON

L'énoncé de chaque cas est dans `TP/bloc1/cas/`.

## Cas 1 — Les routes de l'intranet

[Énoncé](TP/bloc1/cas/CASE_1.md)

1. Le nommage des routes n'est pas cohérent et met l'action dans l'URL au lieu du verbe HTTP.

2. Sécurité : Des actions peuvent mener à des résultats inattendus, s'il y a une différence entre l'action et le verbe.

3. Règle 1 : « Des noms dans l'URL, l'action dans le verbe HTTP. »

4.
```http
GET     /students
DELETE  /students/4
GET     /notes
PATCH   /notes/{id}
GET     /students/4/notes
```

5. La dernière route supprime avec un GET : quelqu'un qui veut juste récupérer les notes d'un étudiant peut supprimer des données sans le vouloir.

## Cas 2 — La place F7

[Énoncé](TP/bloc1/cas/CASE_2.md)

1. L'API renvoie 200 OK alors que la réservation a échoué.

2. La seconde personne pense avoir sa place alors qu'elle n'a rien / deux personnes se retrouvent devant la même place F7 le jour de la séance

3. Règle 2 : « Le code HTTP dit la vérité. »

4.
```http
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "response": "Place déjà réservée",
  "status": 409,
  "detail": "La place F7 est déjà réservée pour la séance 12."
}
```

5. E42 voulait dire « place déjà prise ». Seuls les développeurs le savent, voire uniquement le développeur responsable de ce message.

## Cas 3 — La page d'accueil met 9 secondes

[Énoncé](TP/bloc1/cas/CASE_3.md)

1. La route récupère les 80 000 produits à chaque fois alors que la page en affiche que 12.

2. Plus il y a de produits, plus la page est lente, et à un moment le serveur ne tient plus.

3. Règle 3 : « Jamais de liste sans limite. »

4.
```http
GET /v1/products?limit=12

HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": [ ...les 12 produits... ],
  "nextCursor": "abc123"
}
```

5. L'API plafonne à son maximum (par exemple 100), elle n'en renvoie jamais plus.

## Cas 4 — Trois dons de 20 €

[Énoncé](TP/bloc1/cas/CASE_4.md)

1. À chaque nouvel essai le serveur recrée un don et redébite, il ne sait pas que c'est la même demande.

2. Léa a payé 60 € au lieu de 20 €, elle doit demander à se faire rembourser.

3. Règle 4 : « Rejouer une requête ne rejoue pas l'effet. »

4.
- L'appli crée une clé unique et l'envoie dans l'en-tête `Idempotency-Key`, la même à chaque essai.
- Au premier envoi le serveur ne connaît pas la clé, il crée le don, débite et garde la clé avec la réponse.
- Au deuxième envoi il connaît déjà la clé, il renvoie juste la même réponse sans rien refaire.

5. Le don est enregistré mais l'argent n'est pas débité, donc la cagnotte affiche un don qui n'existe pas.

## Cas 5 — La fiche du conducteur

[Énoncé](TP/bloc1/cas/CASE_5.md)

1. L'API renvoie toute la fiche du conducteur alors que l'écran a juste besoin du prénom et de la note.

2. N'importe quel passager peut récupérer le téléphone, l'adresse, l'IBAN et même le mot de passe haché du conducteur.

3. Règle 5 : « Ne renvoyer que ce que l'écran affiche. »

4.

| Visible par tous | Réservé au conducteur | Ne sort jamais |
|------------------|-----------------------|----------------|
| id               | phone                 | passwordHash   |
| firstName        | homeAddress           |                |
| rating           | iban                  |                |
|                  | licenseNumber         |                |

5. Les données passent quand même sur le réseau, n'importe qui peut les voir avec les outils du navigateur ou un curl.

## Cas 6 — La facture de mars

[Énoncé](TP/bloc1/cas/CASE_6.md)

1. L'API est ouverte à tout le monde sans limite, alors que chaque appel nous coûte de l'argent.

2. Un seul site partenaire suffit à faire exploser la facture, et rien ne l'en empêche.

3. Règle 6 : « Un compteur à l'entrée. »

4. On compte par clé d'API (inscription gratuite), avec une limite de 60 requêtes par minute. Au-delà l'API répond `429 Too Many Requests` avec un en-tête `Retry-After`.

5. Les 800 étudiants partagent le même compteur, donc ils se retrouvent bloqués ensemble alors que chacun fait peu de requêtes.

6. Non, on peut garder la météo de chaque ville en cache quelques minutes et appeler le fournisseur une seule fois.

## Cas 7 — La mise à jour du 3 mars

[Énoncé](TP/bloc1/cas/CASE_7.md)

1.
- Ajout de `currency` : non cassant, l'ancienne appli ignore juste le champ.
- `balance` renommé : cassant, l'ancienne appli ne trouve plus le solde.
- Suppression de `iban` : cassant, l'ancienne appli qui l'affichait ne l'a plus.
- `reason` obligatoire : cassant, l'ancienne appli ne l'envoie pas donc ses virements sont refusés.
- Nouvelle route `/cards` : non cassant, l'ancienne appli ne l'appelle pas.

2. Les clients ne voient plus leur solde et n'arrivent plus à faire de virement, d'où les 4 000 appels au support.

3. Règle 7 : « On ajoute, on ne casse pas. »

4.
- Version 1 : ajout de `currency`, la route `/cards`, et `reason` en optionnel.
- Version 2 : le renommage de `balance`, la suppression de `iban`, `reason` obligatoire.
- La version 1 reste en ligne, marquée comme dépréciée avec une date de fin (en-tête `Sunset`).

5. On ajoute `availableBalance` en gardant `balance` avec la même valeur, et on marque `balance` comme déprécié.

## Cas 8 — La conversation

[Énoncé](TP/bloc1/cas/CASE_8.md)

1. Le front et le back ne se sont jamais mis d'accord par écrit sur ce que renvoie la route, chacun a fait à sa façon.

2. Tous les écrans affichent un prix faux et une date invalide, et il faut reprendre trois semaines de travail.

3. Règle 8 : « Le contrat d'abord, le code ensuite. »

4. Un contrat OpenAPI dans le dépôt Git, avec la route `GET /v1/orders/{id}`, le nom et le type de chaque champ (par exemple `amount_cents` en entier et en centimes, `created_at` en date ISO 8601), et les erreurs possibles.

5.
- « en gros » : la réponse est vague, rien n'est précis.
- Le nom du prix : `price` annoncé, `amount_cents` reçu.
- L'unité du prix : Sarah attend des euros, elle reçoit des centimes.
- Le nom de la date : `date` annoncé, `created` reçu.
- Le format de la date : elle attend une date lisible, elle reçoit un timestamp Unix.
- Le renommage a été annoncé à Karim mais pas au front.

## Cas 9 — Le test qui dit toujours oui

[Énoncé](TP/bloc1/cas/CASE_9.md)

1. Le test vérifie juste que la route répond 200, pas que le total est bon.

2. Les clients paient moins que prévu depuis deux mois et personne ne s'en est rendu compte.

3. Règle 9 : « Ce qui n'est pas testé est déjà cassé. »

4.
```js
test('le panier applique la remise de 10 %', async () => {
  // le panier 7 vaut 50 €
  const res = await api.post('/v1/carts/7/checkout', { promoCode: 'BIENVENUE10' });
  expect(res.status).toBe(200);
  expect(res.body.total).toBe(45);
});
```

5. Un code promo invalide doit renvoyer une erreur 4xx sans remise, et le même code envoyé deux fois ne doit appliquer la remise qu'une fois.

## Cas 10 — Sept lignes, combien de problèmes ?

[Énoncé](TP/bloc1/cas/CASE_10.md)

1.
- Un verbe dans l'URL et l'id en paramètre (`/getUserOrders?id=`) : règle 1.
- Pas de version dans l'URL : règle 7.
- Si l'utilisateur n'existe pas ça plante au lieu de renvoyer un 404 : règle 2.
- Toutes les commandes sont renvoyées sans limite : règle 3.
- L'utilisateur est renvoyé en entier, mot de passe haché compris : règle 5.
- Aucune limite de requêtes : règle 6.
- Pas de contrat ni de test : règles 8 et 9.

2. `findById` renvoie `null`, puis `user.id` plante. Le client reçoit une erreur 500 (ou pas de réponse du tout) au lieu d'un 404.

3.
1. L'utilisateur renvoyé en entier, parce que des données sensibles fuitent.
2. La liste sans limite, parce qu'elle peut ralentir tout le serveur.
3. Le plantage sur un id qui n'existe pas, parce que le client reçoit une 500 au lieu d'un 404.
4. Pas de limite de requêtes, parce que n'importe qui peut surcharger l'API.
5. L'URL et la version, c'est gênant mais rien ne casse aujourd'hui.
6. Pas de contrat ni de test, le problème arrivera à la prochaine modif.

4.
```js
app.get('/v1/users/:id/orders', rateLimit, async (req, res) => {
  const user = await db.users.findById(req.params.id);
  if (!user) {
    return res.status(404).type('application/problem+json').json({
      title: 'Utilisateur introuvable',
      status: 404,
      detail: `Aucun utilisateur avec l'id ${req.params.id}.`,
    });
  }

  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const orders = await db.orders.find(
    { userId: user.id },
    { limit, cursor: req.query.cursor },
  );

  res.status(200).json({
    user: { id: user.id, firstName: user.firstName },
    orders: orders.items.map(o => ({ id: o.id, total: o.total, createdAt: o.createdAt })),
    nextCursor: orders.nextCursor,
  });
});
```
