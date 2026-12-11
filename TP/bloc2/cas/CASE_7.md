# CAS 7 — La recherche

> Catalogue d'une bibliothèque (12 min). La barre de recherche du site appelle cette route. Elle n'est pas protégée : tout le monde peut chercher un livre.

```javascript
app.get('/v1/livres', async (req, res) => {
  const sql = "SELECT * FROM livres WHERE titre LIKE '%" + req.query.q + "%'";
  res.json(await db.query(sql));
});
```

## Questions
1. Écrivez la requête SQL réellement envoyée à la base quand q vaut harry.
2. Écrivez-la quand q vaut %' OR '1'='1. Que renvoie la base ?
3. La même base contient une table adherents. Est-elle en danger ? Pourquoi ?
4. Écrivez la correction. Si l'équipe utilisait un ORM, serait-elle protégée d'office ?

<details><summary>Pistes</summary>

- Le texte tapé par l'utilisateur est devenu autre chose que du texte.
- Requête d'un côté, données de l'autre.

</details>

## Réponses
1. 
2. 
3. 
4. 
