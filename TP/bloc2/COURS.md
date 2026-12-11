# Chapitre 2 — Sécuriser une API (résumé)

Source : `sources/cours.html` (fil rouge : **Tirelio**, une néobanque fictive. Hugo est le client curieux qui essaie.)

## L'idée de départ
- L'attaquant n'utilise pas l'appli : il parle directement à l'API (curl, Postman, script).
- **Tout ce que le front cache, l'API doit le refuser.**
- L'API se pose deux questions :
  1. **Authentification**, « Qui es-tu ? » → échec = **401**
  2. **Autorisation**, « As-tu le droit ? » → échec = **403** ou **404**
- La plupart des failles : on pose la 1re question et on oublie la 2e.

## Vocabulaire
| Mot | En bref |
|---|---|
| Jeton (token) | Preuve présentée à chaque requête à la place du mot de passe |
| JWT | Jeton en 3 morceaux, lisible par tous, signé par le serveur |
| Hachage | Empreinte de taille fixe, irréversible (SHA-256 pour signer, bcrypt/Argon2 pour les mots de passe) |
| Signature | Empreinte calculée avec une clé secrète : prouve que le contenu n'a pas changé |
| OAuth 2 | Une appli accède à un compte avec l'accord du propriétaire, sans son mot de passe |
| Scope | Ce qu'un jeton a le droit de faire (`transactions:read`) |
| SSO | Un seul compte pour plusieurs applis (« Se connecter avec Google ») |
| Injection | Une donnée du client exécutée comme une commande |
| Secret | Tout ce qui donne un accès (clé d'API, mot de passe BDD, clé de signature) |

## Les 8 notions

### 1. Contrôle d'accès par objet — OWASP API1 (BOLA / IDOR)
- Hugo change `/accounts/1042` en `1043` → il lit le compte d'Inès.
- Il manque l'étape « est-ce le sien ? ».
- **Correction** : l'identité vient du jeton, jamais de l'URL ; on cherche « cet objet ET ce propriétaire » dans la requête à la base.
- 404 par défaut (ne confirme pas l'existence), 403 si l'existence n'est pas un secret.
- Un UUID ne remplace pas le contrôle d'accès.
- **Règle 1 : Connecté ne veut pas dire autorisé.**

### 2. Authentification — OWASP API2
- Script qui essaie des mots de passe en boucle → au 7 312e essai : 200.
- 3 attaques : **force brute** (tous les mdp sur un compte), **credential stuffing** (couples volés ailleurs), **password spraying** (un mdp courant sur des milliers de comptes).
- 4 protections :
  1. Limiter les essais **par compte ET par IP** → `429` + `Retry-After`. Blocage temporaire, pas définitif. Pendant le blocage, même le bon mdp est refusé.
  2. Second facteur (2 familles différentes : sais / possède / suis).
  3. Stocker les mdp avec **bcrypt ou Argon2** (lent exprès, sel unique). Pas SHA-256 (trop rapide).
  4. Surveiller (alertes).
- Même message dans tous les cas : `401 "Identifiants incorrects"`.
- **Règle 2 : On ne laisse jamais essayer à l'infini.**

### 3. JWT
- Hugo remplace `"role": "client"` par `"admin"` dans son jeton → 200. L'API a lu le jeton sans vérifier la signature.
- 3 morceaux : **en-tête** (`alg`), **contenu** (`sub`, `role`, `exp`…), **signature**.
- **Signé ≠ chiffré** : tout le monde lit le contenu → rien de sensible dedans.
- Champs standard : `sub`, `exp`, `iat`, `iss`, `aud`, `jti`.
- Algorithmes : HS256 (1 clé), RS256 / ES256 (clé privée signe, clé publique vérifie). MD5 et SHA-1 sont cassés.
- Le serveur vérifie, dans l'ordre : algorithme imposé → signature → expiration → émetteur/audience. Ensuite seulement il lit le contenu.
- `jwt.decode` lit, `jwt.verify(token, CLE, { algorithms: ['HS256'] })` vérifie.
- Pièges : algo `none`, clé faible (≥ 32 caractères aléatoires), pas d'expiration (15 min), données sensibles, clé dans le code.
- Jeton d'accès (15 min) + jeton de rafraîchissement (quelques jours, révocable côté serveur).
- **Règle 3 : Un jeton se vérifie à chaque requête.**

### 4. OAuth 2
- Une clé d'API donnée au partenaire FactuPro ouvre tous les comptes : pas d'accord du client, pas de limite de comptes ni d'actions, impossible de couper pour un seul client.
- 4 acteurs : propriétaire (Inès), client (FactuPro), serveur d'autorisation, serveur de ressources.
- Parcours **Authorization Code** (+ **PKCE** pour mobile/SPA) : redirection → connexion chez la banque → accord → code → échange code contre jeton entre serveurs.
- Le jeton est lié à un utilisateur, des **scopes**, une durée.
- Scope manquant → **403** (jeton valide, droit manquant).
- OAuth 2 = « que peut faire l'appli ? », OpenID Connect = « qui est l'utilisateur ? », SSO = un service, pas un protocole.
- Machine à machine : **Client Credentials**. Implicit et Password : déconseillés.
- **Règle 4 : On délègue un accès limité.**

### 5. Autorisation par fonction — OWASP API5 (BFLA) + API9
- Hugo n'a pas le bouton « Rembourser » mais appelle `POST /v1/admin/refunds` → 200.
- Par objet (« sur cet objet ? ») ≠ par fonction (« cette action ? »). Il faut les deux.
- L'adresse se trouve facilement (JS du front, doc, devinette, onglet réseau) : la sécurité par l'obscurité ne protège pas.
- **Correction** : `exigerRole('conseiller')` devant la route. Modèle **RBAC**.
- **Refus par défaut** : une route sans règle est fermée.
- Tenir la liste des API en ligne (vieilles versions, routes de test).
- **Règle 5 : Le front affiche, l'API décide. Une route sans règle est fermée.**

### 6. Validation côté serveur — OWASP API3 (mass assignment)
- Hugo envoie `"overdraft": 1000000` et `"role": "admin"` → 200.
- Deux listes côté serveur : **champs autorisés** (le reste ignoré/refusé) et **valeurs autorisées** (sinon **422**).
- `db.update(id, req.body)` = affectation de masse. Faire `const { overdraft } = req.body`.
- Contrôles : type, liste, bornes, format, longueur, règle métier.
- Jamais du client : prix/total/solde, rôle/statut, id du propriétaire.
- Valider par un schéma (OpenAPI, Zod, Joi, Pydantic…) avec `additionalProperties: false`.
- **Règle 6 : Le formulaire aide, l'API vérifie.**

### 7. Injection (OWASP Top 10 web)
- `loyer' OR '1'='1` → toute la table.
- L'apostrophe ferme la chaîne, la suite devient du SQL.
- **Correction** : **requête préparée** `WHERE owner = ? AND label = ?` : structure et valeurs voyagent séparément.
- ORM : protégé avec ses méthodes normales et le SQL brut paramétré, **pas** avec du SQL brut concaténé.
- Variantes : NoSQL (`{"$ne": null}`), commande, XSS, prompt.
- En plus : valider les entrées, compte BDD à droits minimum, ne pas renvoyer les erreurs SQL.
- **Règle 7 : Une donnée n'est jamais du code.**

### 8. Gestion des secrets — OWASP API8
- Clé de paiement en clair dans le `app.js` du site.
- Fuites : code, **historique Git**, front, journaux, images Docker, captures d'écran.
- Ranger : `process.env`, `.env` ignoré par Git + `.env.example` sans valeurs, secrets de la CI, coffre (Vault…).
- Rien de secret côté client : le front appelle l'API, c'est l'API qui a la clé.
- Si fuite : 1) **la changer** (rotation), 2) regarder les journaux, 3) nettoyer l'historique, 4) prévenir (RGPD).
- Outils : gitleaks, secret scanning GitHub.
- Config : HTTPS partout, CORS restreint (pas `*`), pas de détail technique dans les erreurs, pas de comptes par défaut, pas de routes de debug.
- **Règle 8 : Un secret dans le code n'en est plus un.**

## Les 8 règles (à citer dans les réponses)
| # | Règle | Notion | Refus typique |
|---|---|---|---|
| 1 | Connecté ne veut pas dire autorisé | Contrôle d'accès par objet | 404 |
| 2 | On ne laisse jamais essayer à l'infini | Authentification | 429 |
| 3 | Un jeton se vérifie à chaque requête | JWT | 401 |
| 4 | On délègue un accès limité | OAuth 2, scopes | 403 |
| 5 | Une route sans règle est fermée | Autorisation par fonction | 403 |
| 6 | Le formulaire aide, l'API vérifie | Validation côté serveur | 422 |
| 7 | Une donnée n'est jamais du code | Injection | — |
| 8 | Un secret dans le code n'en est plus un | Gestion des secrets | — |

## Les codes de refus
| Code | Sens | Exemple |
|---|---|---|
| 401 | On ne sait pas qui vous êtes | Pas de jeton, jeton modifié ou expiré |
| 403 | On sait qui vous êtes, et c'est non | Rôle insuffisant, scope manquant |
| 404 | Rien à voir ici | L'objet de quelqu'un d'autre |
| 422 | Requête lisible mais invalide | Valeur hors liste, champ interdit |
| 429 | Trop d'essais | 5 échecs de connexion |

## Checklist avant mise en ligne
- [ ] L'identité vient du jeton, jamais de l'URL ni du corps
- [ ] Chaque objet est cherché avec son propriétaire
- [ ] Connexion limitée, mots de passe hachés (Argon2 / bcrypt)
- [ ] Jetons vérifiés (signature, algorithme, expiration) et courts
- [ ] Partenaires avec jetons limités, pas une clé unique
- [ ] Chaque route sensible vérifie le rôle, refus par défaut
- [ ] Champs et valeurs validés côté serveur
- [ ] Aucune requête construite en collant du texte reçu
- [ ] Aucun secret dans le code, dans Git ou dans le front
- [ ] HTTPS, CORS restreint, pas de détail technique dans les erreurs

## Prompt IA « avec les règles »
> Ajoute une route pour modifier son profil. L'identité vient du jeton, pas de l'URL. Champs et valeurs acceptés : ceux du contrat. Requêtes préparées uniquement. Aucun secret dans le code. Un test : modifier le profil d'un autre → 404.

Puis relire : `decode` au lieu de `verify`, corps recopié tel quel, route sans contrôle de rôle.
