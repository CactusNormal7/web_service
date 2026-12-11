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
1. Oui : la route ne vérifie que le jeton, et l'adresse se trouve dans le code JavaScript du front, que tout le monde télécharge.

2. Aujourd'hui elle est dans le front (le bouton caché) ; elle doit être dans l'API, devant la route.

3. Le cas 1, c'est un objet qui n'est pas à soi ; ici, c'est une action réservée à un rôle.

4.
```javascript
app.get('/v1/admin/export-clients', verifierJeton, exigerRole('admin'), async (req, res) => {
  res.json(await db.clients.findAll());
});
```
Le vendeur reçoit `403 Forbidden`.

Règle 5 : « Une route sans règle est fermée. »
