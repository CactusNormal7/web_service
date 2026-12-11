# CAS 3 — Qui es-tu ? Je te crois sur parole

> Appli d'une salle de sport (12 min). Cette fonction est appelée au début de chaque route pour savoir qui fait la requête. Les jetons sont émis à la connexion et ne sont jamais renouvelés.

```javascript
function utilisateurCourant(req) {
  const token = req.headers.authorization.split(' ')[1];
  const contenu = JSON.parse(atob(token.split('.')[1]));
  return { id: contenu.sub, role: contenu.role };
}

// Un jeton emis par l'appli, une fois decode :
// { "sub": 318, "role": "membre" }
```

## Questions
1. Que fait exactement cette fonction avec le jeton ? Que ne fait-elle pas ?
2. Un membre veut devenir coach. Décrivez précisément ce qu'il fait, étape par étape.
3. Regardez le contenu du jeton : quelle information manque ? Quel est le risque si un jeton est volé ?
4. Que doit faire la fonction à la place ? Décrivez les vérifications, dans l'ordre.

<details><summary>Pistes</summary>

- Un JWT a trois parties. Combien cette fonction en utilise-t-elle ?
- Lire et vérifier, ce n'est pas le même verbe.

</details>

## Réponses
1. 
2. 
3. 
4. 
