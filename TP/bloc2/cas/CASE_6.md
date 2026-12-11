# CAS 6 — Le tarif qui n'existe pas

> Billetterie de train (12 min). Dans l'appli, le voyageur choisit son tarif dans une liste déroulante. Le prix s'affiche, il valide.

```javascript
// Le formulaire propose une liste : tarif "plein", "jeune" ou "senior".
// Le prix est calcule et affiche par l'appli.

app.post('/v1/billets', verifierJeton, async (req, res) => {
  const billet = await db.billets.insert({ ...req.body, userId: req.user.id });
  res.status(201).json(billet);
});

// Une requete recue hier :
// { "trajet": 12, "tarif": "agent", "prix": 0, "valide": true }
```

## Questions
1. Qu'est-ce que la requête reçue hier contient d'anormal ? Il y a trois choses.
2. Pourquoi la liste déroulante n'a-t-elle rien empêché ?
3. Quels champs le client a-t-il le droit d'envoyer ? Lesquels doivent être calculés par le serveur ?
4. Écrivez la correction, et la réponse HTTP pour un tarif inconnu.

<details><summary>Pistes</summary>

- Deux listes à écrire côté serveur : celle des champs, celle des valeurs.
- Un prix ne devrait jamais venir du client.

</details>

## Réponses
1. Le tarif `agent` n'existe pas, le prix est envoyé par le client (0), et `valide: true` est un champ qu'il n'a pas à envoyer.

2. L'attaquant n'utilise pas l'appli : il envoie directement la requête qu'il veut à l'API.

3. Le client envoie seulement `trajet` et `tarif` ; le serveur calcule `prix`, `valide` et `userId`.

4.
```javascript
const TARIFS = ['plein', 'jeune', 'senior'];

app.post('/v1/billets', verifierJeton, async (req, res) => {
  const { trajet, tarif } = req.body;
  if (!TARIFS.includes(tarif)) return erreur(res, 422, 'Tarif inconnu');
  const prix = await calculerPrix(trajet, tarif);
  const billet = await db.billets.insert({ trajet, tarif, prix, valide: false, userId: req.user.id });
  res.status(201).json(billet);
});
```
Un tarif inconnu renvoie `422 Unprocessable Content`.

Règle 6 : « Le formulaire aide, l'API vérifie. »
