# CAS 1 — Le bulletin de Léa

> Intranet d'une école (12 min). Léa, élève de terminale, consulte son bulletin à l'adresse /v1/bulletins/2087. Elle est connectée, la route vérifie bien son jeton.

```javascript
app.get('/v1/bulletins/:id', verifierJeton, async (req, res) => {
  const bulletin = await db.bulletins.findById(req.params.id);
  if (!bulletin) return res.status(404).end();
  res.json(bulletin);
});
```

## Questions
1. Que reçoit Léa si elle appelle /v1/bulletins/2088 ?
2. Qu'est-ce que cette route vérifie ? Qu'est-ce qu'elle ne vérifie pas ?
3. Combien de temps faut-il pour récupérer les bulletins de toute l'école ?
4. Écrivez la correction. Quel code renvoyez-vous quand le bulletin n'est pas le sien, et pourquoi celui-là ?

<details><summary>Pistes</summary>

- Être connecté et avoir le droit, ce sont deux questions différentes.
- D'où doit venir l'identité de l'élève : de l'URL, ou d'ailleurs ?

</details>

## Réponses
1. Elle reçoit le bulletin d'un autre élève.

2. La route vérifie que Léa est connectée et que le bulletin existe, mais pas que le bulletin est le sien.

3. Quelques secondes : un script qui fait défiler les numéros récupère les bulletins de toute l'école.

4.
```javascript
app.get('/v1/bulletins/:id', verifierJeton, async (req, res) => {
  const bulletin = await db.bulletins.findOne({ id: req.params.id, eleveId: req.user.id });
  if (!bulletin) return res.status(404).end();
  res.json(bulletin);
});
```
On renvoie 404 : on ne confirme même pas que le bulletin existe.

Règle 1 : « Connecté ne veut pas dire autorisé. »
