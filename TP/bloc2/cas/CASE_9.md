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
- Ligne 2, `jwt.decode` : le jeton n'est pas vérifié, n'importe qui peut en fabriquer un. Règle 3.
- Ligne 6, `req.body.id` : l'identité vient du corps, on modifie le profil de n'importe qui. Règle 1.
- Lignes 4-5, `fields` : tous les champs sont modifiables, on peut se mettre `role='admin'`. Règle 6.
- Lignes 4-6 et 9, SQL collé : injection, on lit ou modifie toute la table `users`. Règle 7.
- Ligne 8, `JWT_SECRET` dans les logs : quiconque lit les journaux peut signer ses propres jetons. Règle 8.
- Ligne 9, `SELECT *` renvoyé : le hash du mot de passe et les champs privés sortent (bloc 1, règle 5).
- Défauts du bloc 1 : un verbe dans l'URL avec POST au lieu de PATCH (règle 1), et pas de version `/v1` (règle 7).

2. L'injection SQL : sans même avoir de compte, on lit, modifie ou efface toute la table des utilisateurs.

3.
```javascript
app.patch('/v1/users/me', verifierJeton, async (req, res) => {   // verifierJeton utilise jwt.verify
  const { nom, telephone } = validerProfil(req.body);             // champs et valeurs du contrat, sinon 422
  await db.query("UPDATE users SET nom = ?, telephone = ? WHERE id = ?", [nom, telephone, req.user.id]);
  const [user] = await db.query("SELECT id, nom, telephone FROM users WHERE id = ?", [req.user.id]);
  res.json(user);
});
```

4. L'identité vient du jeton vérifié (`verify`, pas `decode`), seuls les champs du contrat sont acceptés, requêtes préparées uniquement, aucun secret dans le code ni dans les logs, ne renvoyer que les champs affichés, et un test : modifier le profil d'un autre doit échouer.
