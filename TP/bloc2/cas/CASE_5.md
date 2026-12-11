# CAS 5 — Le bouton invisible

> Logiciel de gestion d'un magasin (12 min). Le bouton d'export n'apparaît que pour les administrateurs. L'équipe considère donc que la fonction est protégée.

```javascript
// Dans le front
{user.isAdmin && <button onClick={exporter}>Exporter tous les clients</button>}

// Dans l'API
app.get('/v1/admin/export-clients', verifierJeton, async (req, res) => {
  res.json(await db.clients.findAll());
});
```

## Questions
1. Un vendeur connecté peut-il obtenir l'export ? Comment trouve-t-il l'adresse ?
2. Où se trouve la règle de sécurité aujourd'hui ? Où devrait-elle être ?
3. Quelle différence avec le cas 1 ? Les deux sont des problèmes d'autorisation, mais pas le même.
4. Écrivez la correction, et la réponse HTTP reçue par le vendeur.

<details><summary>Pistes</summary>

- Le code du front est téléchargé par tous les utilisateurs.
- Que devrait-il se passer pour une route à laquelle on a oublié de mettre une règle ?

</details>

## Réponses
1. 
2. 
3. 
4. 
