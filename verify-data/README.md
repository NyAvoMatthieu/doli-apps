# Scripts de vérification — Doli App

Trois scripts Node.js autonomes (aucune dépendance à installer, Node ≥ 18 requis
pour le `fetch` natif) pour vérifier les données sans repasser par l'UI.

**Prérequis commun** : le serveur Vite (`npm run dev`, port 5173 par défaut) doit
tourner, puisque c'est lui qui proxifie `/api/dolibarr/*` avec la clé `DOLAPIKEY`
(cf. `contexte-projet.md`). Le serveur Spring Boot (port 8080, proxifié via
`/api/sqlite`) doit tourner aussi pour `verify-generation.mjs` (jours fériés).

---

## 1. `verify-import.mjs` — vérifier l'import CSV

Compare le contenu des deux CSV (Feuille 1 = employés, Feuille 2 = salaires/paiements)
à ce qui existe réellement dans Dolibarr, et signale : employés introuvables,
salaires manquants ou avec un montant/date différent, paiements manquants.

```bash
node verify-import.mjs \
  --employes import-data-serie3-6-juin-26-info_-_Feuille_1.csv \
  --salaires import-data-serie3-6-juin-26-info_-_Feuille_2.csv \
  --base http://localhost:5173 \
  --tolerance 1
```

- `--tolerance` (jours, défaut 1) : marge acceptée sur les dates, pour absorber
  d'éventuels petits décalages sans les remonter comme une vraie erreur.
- Matching employé ↔ Dolibarr : par `lastname` exact (insensible à la casse).
  Si tes noms Dolibarr diffèrent légèrement du CSV, adapte cette partie du script.

---

## 2. `verify-generation.mjs` — vérifier la génération par mois

Recalcule **indépendamment** les intervalles manquants et les montants attendus
(même logique que `GenerateSalaireMoisView.vue` : jours ouvrés × tarif, jours
fériés majorés), puis compare à ce qui existe réellement dans Dolibarr pour
chaque salarié/mois.

```bash
node verify-generation.mjs \
  --mois 3 --annee 2024 \
  --tarifJour 20 --majoration 100 \
  --employes "Rasoabe,Rajenja" \
  --base http://localhost:5173
```

- `--employes` : liste de noms séparés par des virgules. Le filtrage
  poste/genre/heures de l'UI n'est **pas** reproduit ici (les extrafields
  Dolibarr exacts n'étaient pas visibles) — indique directement qui doit être
  généré.
- Chaque intervalle attendu est comparé à une entrée Dolibarr ayant les mêmes
  `datesp`/`dateep` (arrondis au jour) pour ce salarié. Trois résultats possibles :
  `✓ OK`, `⏳ pas encore généré`, ou `✗ écart de montant`.

---

## 3. `rapport-masse-salariale.mjs` — chiffres façon Dashboard

Reproduit les mêmes chiffres que `useDashboard.js` (total, masse salariale par
genre, masse salariale par mois) en sortie texte, sans graphique — pratique pour
comparer avec ce qu'affiche l'UI et confirmer (ou infirmer) un écart.

```bash
node rapport-masse-salariale.mjs --base http://localhost:5173
```

---

## Limitations connues

- Les scripts ne modifient rien : ils sont en lecture seule (`GET` uniquement).
- Le regroupement "par mois" utilise les composantes **UTC** de `dateep`
  (`getUTCFullYear`/`getUTCMonth`), cohérent avec le correctif `Date.UTC()`
  appliqué à la génération de salaires. Si d'anciennes entrées ont encore
  l'ancien bug de décalage d'un jour, elles peuvent apparaître dans le mauvais
  mois si leur date de fin tombe en tout début de mois.
- `verify-import.mjs` matche les employés par `lastname` : si Dolibarr a été
  peuplé avec un nom légèrement différent (espace, casse, homonyme), le script
  le signalera comme "introuvable" alors qu'il existe sous une autre forme.
