# Doli App — Vue.js Frontend

Application Vue 3 pour la gestion RH / salaires, liée à Dolibarr et une API Spring Boot SQLite.

## Stack

- **Vue 3** (Composition API + `<script setup>`)
- **Vite 5**
- **Vue Router 4** avec navigation guard
- **Pinia** (state management)
- **Chart.js 4** (graphiques)
- **fetch natif** (aucun axios)
- **CSS natif scoped** (aucun framework UI)

## Démarrage rapide

```bash
npm install
npm run dev
```

L'app tourne sur http://localhost:5173

## Accès backoffice

Code secret par défaut : **ADMIN2026**

Se connecter sur `/backoffice/login`

## Proxy API (vite.config.js)

| Préfixe | Cible |
|---|---|
| `/api/dolibarr` | `http://localhost:80` (Dolibarr) |
| `/api/sqlite` | `http://localhost:8080` (Spring Boot SQLite) |

## Structure

```
src/
├── views/
│   ├── backoffice/
│   │   ├── LoginView.vue       — Authentification (code unique)
│   │   ├── DashboardView.vue   — Graphiques RH
│   │   ├── ImportView.vue      — Import CSV + ZIP
│   │   └── ResetView.vue       — Réinitialisation BDD (avec modale)
│   └── frontoffice/
│       ├── SalariesListView.vue — Liste + recherche multi-critère
│       └── SalaireFormView.vue  — Création + paiements partiels
├── stores/        — Pinia (auth, salaires, import)
├── composables/   — Logique métier réutilisable
├── services/      — fetch vers SQLite API et Dolibarr
└── components/
    ├── AppNavBar.vue
    └── charts/    — Chart.js (genre, mois)
```

## Notes

- En l'absence d'API SQLite, des données de démo sont chargées automatiquement.
- La page de réinitialisation inclut une modale de confirmation avant exécution.
- Les routes `/backoffice/*` (sauf `/login`) sont protégées par `meta: { requiresAuth: true }`.
