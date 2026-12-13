# Études de cas, bloc 2 — Groupe : ..............

## Cas 1 — Le bulletin de Léa
- **Le problème :** la route vérifie que Léa est connectée et que le bulletin existe, mais pas que le bulletin est le sien.
- **Ce que l'attaquant peut faire, concrètement :** en appelant `/v1/bulletins/2088`, il reçoit le bulletin d'un autre élève. En quelques secondes, un script qui fait défiler les numéros récupère les bulletins de toute l'école.
- **La règle du cours :** règle 1, « Connecté ne veut pas dire autorisé. »
- **Notre correction :**

```javascript
app.get('/v1/bulletins/:id', verifierJeton, async (req, res) => {
  const bulletin = await db.bulletins.findOne({ id: req.params.id, eleveId: req.user.id });
  if (!bulletin) return res.status(404).end();
  res.json(bulletin);
});
```

On renvoie 404 : on ne confirme même pas que le bulletin existe.

## Cas 2 — Deux réponses, une nuit agitée
- **Le problème :** les essais de connexion ne sont jamais bloqués, et les messages (et les codes) sont différents selon que le compte existe ou non.
- **Ce que l'attaquant peut faire, concrètement :** une attaque par force brute : un script a essayé des milliers de mots de passe sur la connexion. En comparant les deux réponses, il sait quels e-mails ont un compte, et peut concentrer ses essais sur ceux-là.
- **La règle du cours :** règle 2, « On ne laisse jamais essayer à l'infini. »
- **Notre correction :** limiter les essais par compte et par adresse IP, ajouter un second facteur, et lever une alerte quand les échecs s'enchaînent.

```http
HTTP/1.1 401 Unauthorized
{ "title": "Identifiants incorrects", "status": 401 }

# après 5 échecs
HTTP/1.1 429 Too Many Requests
Retry-After: 900
{ "title": "Trop de tentatives", "detail": "Compte verrouillé 15 minutes.", "status": 429 }
```

## Cas 3 — Qui es-tu ? Je te crois sur parole
- **Le problème :** la fonction décode le contenu du jeton et le lit, sans jamais vérifier la signature. Il manque aussi l'expiration (`exp`).
- **Ce que l'attaquant peut faire, concrètement :** il copie son jeton, décode le morceau du milieu, remplace `"membre"` par `"coach"`, le réencode, le recolle et l'envoie : l'API l'accepte. Et un jeton volé marche pour toujours.
- **La règle du cours :** règle 3, « Un jeton se vérifie à chaque requête. »
- **Notre correction :** vérifier l'algorithme attendu, puis la signature avec la clé, puis l'expiration, et seulement ensuite lire `sub` et `role` ; sinon 401.

```javascript
const contenu = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
```

## Cas 4 — Le partenaire nutrition
- **Le problème :** la clé de NutriApp donne accès aux 12 000 adhérents, alors qu'elle ne devrait voir que les 300 qui utilisent NutriApp. Personne n'a donné son accord : ce sont des données de santé qui sortent sans le consentement des adhérents (RGPD).
- **Ce que l'attaquant peut faire, concrètement :** si la clé fuit, il lit les données de santé des 12 000 adhérents. Il faut révoquer la clé tout de suite, mais comme il n'y en a qu'une, les 300 utilisateurs perdent tous le service d'un coup.
- **La règle du cours :** règle 4, « On délègue un accès limité. »
- **Notre correction :** dans NutriApp, l'adhérent clique « Connecter ma salle », il est renvoyé sur le site de la salle, se connecte et accepte « lire mes données santé » ; NutriApp reçoit un jeton limité à cet adhérent, à la lecture, pour une durée donnée (OAuth 2).

## Cas 5 — Le bouton invisible
- **Le problème :** la règle de sécurité est dans le front (le bouton caché) ; elle doit être dans l'API, devant la route. Le cas 1, c'est un objet qui n'est pas à soi ; ici, c'est une action réservée à un rôle.
- **Ce que l'attaquant peut faire, concrètement :** un vendeur connecté trouve l'adresse dans le code JavaScript du front, que tout le monde télécharge, et exporte tous les clients : la route ne vérifie que le jeton.
- **La règle du cours :** règle 5, « Une route sans règle est fermée. »
- **Notre correction :**

```javascript
app.get('/v1/admin/export-clients', verifierJeton, exigerRole('admin'), async (req, res) => {
  res.json(await db.clients.findAll());
});
```

Le vendeur reçoit `403 Forbidden`.

## Cas 6 — Le tarif qui n'existe pas
- **Le problème :** l'API enregistre tout ce qu'elle reçoit. Dans la requête d'hier, le tarif `agent` n'existe pas, le prix est envoyé par le client (0), et `valide: true` est un champ qu'il n'a pas à envoyer.
- **Ce que l'attaquant peut faire, concrètement :** il n'utilise pas l'appli (la liste déroulante n'empêche donc rien) : il envoie directement la requête qu'il veut à l'API, et obtient un billet valide à 0 €.
- **La règle du cours :** règle 6, « Le formulaire aide, l'API vérifie. »
- **Notre correction :** le client envoie seulement `trajet` et `tarif` ; le serveur calcule `prix`, `valide` et `userId`.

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

## Cas 7 — La recherche
- **Le problème :** le texte tapé est collé dans la requête SQL.
  - `harry` : `SELECT * FROM livres WHERE titre LIKE '%harry%'`
  - `%' OR '1'='1` : `SELECT * FROM livres WHERE titre LIKE '%%' OR '1'='1%'`
- **Ce que l'attaquant peut faire, concrètement :** `LIKE '%%'` est vrai pour tout, la base renvoie tous les livres. Avec la même technique (un `UNION SELECT`), il peut lire la table `adherents`, voire l'effacer.
- **La règle du cours :** règle 7, « Une donnée n'est jamais du code. »
- **Notre correction :**

```javascript
db.query("SELECT * FROM livres WHERE titre LIKE ?", ['%' + req.query.q + '%']);
```

Un ORM protège avec ses méthodes normales, mais pas si on y écrit du SQL brut en collant du texte.

## Cas 8 — « C'est bon, je l'ai retirée »
- **Le problème :** la clé est toujours accessible : le commit `7be0d13` est dans l'historique. En plus, le mot de passe de la base est très faible (`admin123`), et lui aussi est écrit dans le code.
- **Ce que l'attaquant peut faire, concrètement :** `git show` affiche la clé et le mot de passe à n'importe qui. Il peut envoyer des e-mails au nom de la startup et essayer de se connecter à la base.
- **La règle du cours :** règle 8, « Un secret dans le code n'en est plus un. »
- **Notre correction :** changer la clé (et le mot de passe de la base) tout de suite. Ensuite, les ranger dans des variables d'environnement : `process.env.MAIL_API_KEY`, un `.env` ignoré par Git et un `.env.example` sans valeurs.

## Cas 9 — Neuf lignes, combien de failles ?
- **Le problème, ce que l'attaquant peut faire et la règle du cours, ligne par ligne :**
  - Ligne 2, `jwt.decode` : le jeton n'est pas vérifié, n'importe qui peut en fabriquer un. Règle 3.
  - Ligne 6, `req.body.id` : l'identité vient du corps, on modifie le profil de n'importe qui. Règle 1.
  - Lignes 4-5, `fields` : tous les champs sont modifiables, on peut se mettre `role='admin'`. Règle 6.
  - Lignes 4-6 et 9, SQL collé : injection, on lit ou modifie toute la table `users`. Règle 7.
  - Ligne 8, `JWT_SECRET` dans les logs : quiconque lit les journaux peut signer ses propres jetons. Règle 8.
  - Ligne 9, `SELECT *` renvoyé : le hash du mot de passe et les champs privés sortent (bloc 1, règle 5).
  - Défauts du bloc 1 : un verbe dans l'URL avec POST au lieu de PATCH (règle 1), et pas de version `/v1` (règle 7).
- **La plus grave :** l'injection SQL : sans même avoir de compte, on lit, modifie ou efface toute la table des utilisateurs.
- **Notre correction :**

```javascript
app.patch('/v1/users/me', verifierJeton, async (req, res) => {   // verifierJeton utilise jwt.verify
  const { nom, telephone } = validerProfil(req.body);             // champs et valeurs du contrat, sinon 422
  await db.query("UPDATE users SET nom = ?, telephone = ? WHERE id = ?", [nom, telephone, req.user.id]);
  const [user] = await db.query("SELECT id, nom, telephone FROM users WHERE id = ?", [req.user.id]);
  res.json(user);
});
```

- **Les consignes à donner à une IA :** l'identité vient du jeton vérifié (`verify`, pas `decode`), seuls les champs du contrat sont acceptés, requêtes préparées uniquement, aucun secret dans le code ni dans les logs, ne renvoyer que les champs affichés, et un test : modifier le profil d'un autre doit échouer.
