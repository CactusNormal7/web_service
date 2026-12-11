# Bonus étape 9 — Le téléphone du livreur

Deux livreurs simulés pendant 10 s (`scripts/drivers-demo.mjs`) : limite par livreur de 3 positions / 5 s.

```console
$ node scripts/drivers-demo.mjs http://localhost:3000/v1
Livreur 1 (normal, 1 position / 2,5 s) : { '200': 4 }
Livreur 2 (bugué, 50 positions / s)    : { '200': 3, '429': 474 }
Le client lit la position du livreur 1 : {
  driverId: 1,
  lat: 45.90203009164374,
  lng: 6.1215065752498745,
  updatedAt: '2026-12-10T08:46:25.411Z'
}
```

Le livreur 2 (50 positions/s) reçoit des 429, le livreur 1 n'en reçoit aucun : chacun a son propre compteur.

