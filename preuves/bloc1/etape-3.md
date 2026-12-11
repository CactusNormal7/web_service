# Étape 3 — Une liste qui ne déborde jamais

Par défaut 20, maximum 100. La requête SQL exécutée est dans DECISIONS.md (étape 3).

### Demande de 100 000 commandes

```console
$ curl -s 'http://localhost:3000/v1/orders?limit=100000'   # résumé : nombre d'éléments reçus + page
{
  "nombre": 100,
  "page": {
    "limit": 100,
    "nextCursor": "NDkwMg"
  }
}
```

### Sans paramètre : 20 par défaut, puis page suivante avec le curseur

```console
$ curl -s 'http://localhost:3000/v1/orders'   # résumé : nombre, ids reçus + page
{
  "nombre": 20,
  "ids": "5001, 5000, 4999, 4998, 4997, 4996, 4995, 4994, 4993, 4992, 4991, 4990, 4989, 4988, 4987, 4986, 4985, 4984, 4983, 4982",
  "page": {
    "limit": 20,
    "nextCursor": "NDk4Mg"
  }
}
$ curl -s 'http://localhost:3000/v1/orders?cursor=NDk4Mg'   # résumé : nombre, ids reçus + page
{
  "nombre": 20,
  "ids": "4981, 4980, 4979, 4978, 4977, 4976, 4975, 4974, 4973, 4972, 4971, 4970, 4969, 4968, 4967, 4966, 4965, 4964, 4963, 4962",
  "page": {
    "limit": 20,
    "nextCursor": "NDk2Mg"
  }
}
```

