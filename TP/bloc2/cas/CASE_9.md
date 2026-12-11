# CAS 9 — Neuf lignes, combien de failles ?

> Synthèse (25 min). Cette route permet à un utilisateur de modifier son profil. Elle fonctionne : les tests manuels passent. Trouvez au moins cinq failles de sécurité, et deux défauts vus au bloc 1.

```javascript
app.post('/api/updateUser', async (req, res) => {
  const moi = jwt.decode(req.headers.authorization);

  const champs = Object.entries(req.body.fields)
    .map(([nom, valeur]) => nom + "='" + valeur + "'").join(', ');
  await db.query("UPDATE users SET " + champs + " WHERE id=" + req.body.id);

  console.log('update par', moi, 'cle =', process.env.JWT_SECRET);
  res.json(await db.query("SELECT * FROM users WHERE id=" + req.body.id));
});
```

## Questions
1. Listez chaque faille : la ligne concernée, la règle du cours, et ce qu'un attaquant peut faire.
2. Laquelle est la plus grave, selon vous ? Justifiez.
3. Réécrivez la route, en pseudo-code ou dans votre langage.
4. Quelles consignes auriez-vous données à une IA pour qu'elle ne produise pas ce code ?

<details><summary>Pistes</summary>

- Regardez d'où vient l'identité, d'où vient l'id, et ce que contient fields.
- Regardez aussi ce qui est écrit dans les journaux, et ce qui est renvoyé.

</details>

## Réponses
1. 
2. 
3. 
4. 
