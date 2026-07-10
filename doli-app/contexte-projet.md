# Contexte Projet — Doli App (S6 DSP4)
## À coller en début de session pour reprendre exactement où on était

---

## ARCHITECTURE GÉNÉRALE

```
Vue.js (Doli App)         Spring Boot (SQLite)
localhost:5173            localhost:8080
       |                         |
       |-- /api/dolibarr/*  -->  Dolibarr REST API (localhost:80)
       |-- /api/sqlite/*    -->  Spring Boot (localhost:8080)
                                         |
                                    SQLite (./data/doli_app.db)
                                    Images (./data/images/)
```

Vite proxy configuré dans `vite.config.js` :
- `/api/dolibarr` → `http://localhost:80/dolibarr-23.0.0/htdocs/api/index.php`
- `/api/sqlite` → `http://localhost:8080`

DOLAPIKEY injectée dans le proxy Vite (headers), pas dans le JS client.

---

## STACK TECHNIQUE

### Vue.js (doli-app)
- Vue 3 Composition API + `<script setup>`
- Vite 5, Vue Router 4, Pinia (auth store uniquement)
- fetch natif (pas d'axios)
- Chart.js 4 (graphiques dashboard)
- @zip.js/zip.js via CDN (extraction ZIP côté client)

### Spring Boot (doli-sqlite)
- Java 17, Spring Boot 3.2.5
- Spring Data JPA + SQLite (Xerial sqlite-jdbc 3.45.3.0)
- Hibernate Community Dialects (SQLiteDialect)
- OpenCSV 5.9
- Lombok
- Port : 8080

---

## STRUCTURE VUE.JS

```
src/
├── main.js
├── App.vue                          ← CSS global (:root variables)
├── router/index.js                  ← routes + beforeEach auth guard
├── stores/
│   └── auth.store.js                ← code unique ADMIN2026 + sessionStorage
├── composables/
│   ├── useAuth.js
│   ├── useSalaires.js               ← appelle dolibarr.service directement (plus de store)
│   ├── useImport.js                 ← import CSV+ZIP → Dolibarr + Spring Boot
│   ├── useReset.js                  ← reset Dolibarr (salaires+users) + SQLite
│   ├── useDashboard.js              ← données depuis Dolibarr (salaires + users)
│   ├── useConge.js                  ← CRUD congés SQLite
│   └── useGenerateSalaire.js        ← calcul salaires avec jours fériés (4 approches) — voir bug corrigé plus bas
├── services/
│   ├── api.js                       ← apiFetch wrapper (gère FormData)
│   ├── dolibarr.service.js          ← tous les appels Dolibarr REST (contenu exact ci-dessous)
│   └── sqlite.service.js            ← tous les appels Spring Boot
└── views/
    ├── backoffice/
    │   ├── LoginView.vue            ← code ADMIN2026 pré-rempli
    │   ├── DashboardView.vue        ← graphiques Chart.js (genre + mois)
    │   ├── DashboardTableView.vue   ← même données en tableaux
    │   ├── ImportView.vue           ← import CSV (2 fichiers) + ZIP photos
    │   ├── ResetView.vue            ← modale confirmation + reset complet
    │   └── JoursFeriesView.vue      ← CRUD jours fériés (Spring Boot SQLite)
    └── frontoffice/
        ├── SalariesListView.vue     ← liste users Dolibarr (sans filtre) + lien détail
        ├── SalarieDetailView.vue    ← fiche salarié + historique salaires + paiements
        ├── SalaireFormView.vue      ← créer 1 salaire (sélection employé + paiements partiels)
        ├── GenerateSalaireView.vue  ← génération masse (filtres poste/genre/heures) — legacy, peu utilisé
        ├── GenerateSalaireMoisView.vue ← génération par mois (intervalles manquants) — EN COURS, voir section dédiée
        ├── GeneratePaiementView.vue ← paiement en masse par poste prioritaire — EN COURS, voir section dédiée
        └── CongeCreateView.vue      ← créer congé (liste employés + calcul jours ouvrés)
```

---

## STRUCTURE SPRING BOOT

```
src/main/java/com/doliapp/
├── DoliSqliteApplication.java
├── config/
│   ├── CorsConfig.java              ← CORS autorisé pour localhost:5173
│   ├── GlobalExceptionHandler.java
│   └── DataInitializer.java         ← crée data/ et data/images/ au démarrage
├── controller/
│   ├── SalaireController.java       ← CRUD /salaires (legacy, peu utilisé)
│   ├── ImportController.java        ← POST /import/csv, /import/zip, /import/photo, GET /import/photo/{dolibarrId}
│   ├── ResetController.java         ← DELETE /reset
│   ├── ImageController.java         ← GET /images/{filename}
│   ├── JourFerieController.java     ← CRUD /jours-feries
│   └── CongeController.java         ← CRUD /conges
├── service/
│   ├── SalaireService.java
│   ├── ImportService.java
│   ├── ResetService.java
│   └── ImageService.java
├── repository/
│   ├── SalaireRepository.java
│   ├── PaiementRepository.java
│   ├── ImportLogRepository.java
│   ├── JourFerieRepository.java
│   ├── CongeRepository.java
│   └── RefEmployeRepository.java    ← mapping dolibarrId ↔ refCsv (pour photos)
└── model/
    ├── Salaire.java
    ├── Paiement.java
    ├── SalaireDTO.java
    ├── ImportLog.java
    ├── JourFerie.java               ← id, label, date (yyyy-MM-dd), recurrent (boolean)
    ├── Conge.java                   ← id, dolibarrUserId, type, dateDebut, dateFin, nbJours, statut, createdAt
    └── RefEmploye.java              ← id, dolibarrId, refCsv
```

---

## ENDPOINTS SPRING BOOT (port 8080)

| Méthode | URL | Description |
|---|---|---|
| GET | `/salaires` | Liste salaires SQLite |
| POST | `/salaires` | Créer salaire SQLite |
| DELETE | `/reset` | Supprime tout (salaires, paiements, logs, images, RefEmploye) |
| POST | `/import/csv` | Importe 2 CSV (file1, file2) |
| POST | `/import/zip` | Importe ZIP images |
| POST | `/import/photo` | Upload 1 photo (file, refEmploye, dolibarrId) |
| GET | `/import/photo/{dolibarrId}` | Retrouve le filename depuis dolibarrId |
| GET | `/import/logs` | 20 derniers imports |
| GET | `/images/{filename}` | Sert une image |
| GET/POST/PUT/DELETE | `/jours-feries` | CRUD jours fériés |
| GET | `/jours-feries/{id}` | Un jour férié |
| GET/POST/PUT/DELETE | `/conges` | CRUD congés |
| GET | `/conges/employe/{dolibarrId}` | Congés d'un employé |
| PUT | `/conges/{id}/statut` | Changer statut congé |

---

## ENDPOINTS DOLIBARR UTILISÉS

| Méthode | URL | Description |
|---|---|---|
| GET | `/users?limit=500` | Liste tous les users/employés |
| GET | `/users/{id}` | Un user |
| POST | `/users` | Créer un user (employé) |
| PUT | `/users/{id}` | Modifier un user |
| DELETE | `/users/{id}` | Supprimer un user |
| GET | `/salaries?limit=500` | Liste tous les salaires |
| POST | `/salaries` | Créer un salaire |
| PUT | `/salaries/{id}` | Modifier un salaire |
| DELETE | `/salaries/{id}` | Supprimer (nécessite @url DELETE {id} dans api_salaries.class.php) |
| GET | `/salaries/payments?limit=500` | Tous les paiements |
| POST | `/salaries/{id}/payments` | Créer un paiement |
| DELETE | `/salaries/payments/{id}` | Supprimer (nécessite @url DELETE payments/{id}) |
| GET | `/bankaccounts` | Comptes bancaires (ACCOUNT_ID = 1) |

---

## FICHIERS DOLIBARR MODIFIÉS

Fichier : `/dolibarr-23.0.0/htdocs/api/class/api_salaries.class.php`

Deux méthodes décommentées et annotées :

```php
/**
 * @url DELETE {id}
 */
public function deleteSalary($id) { ... }

/**
 * @url DELETE payments/{id}
 */
public function deletePayment($id) { ... }
```

Après modification → vider le cache Restler :
```bash
rm -rf /chemin/dolibarr/htdocs/documents/restler_cache/*
```

---

## dolibarr.service.js — CONTENU EXACT ACTUEL (source de vérité, ne pas réinventer les noms)

```js
const DOLAPIKEY = import.meta.env.DOLAPIKEY
const headers = {
  'DOLAPIKEY': DOLAPIKEY,
  'Content-Type': 'application/json'
}

async function doFetch(url, options = {}) {
  const res = await fetch(url, { headers, ...options })
  if (!res.ok) {
    const text = await res.text()
    console.error('Dolibarr error:', res.status, text)
    throw new Error(`HTTP ${res.status} — ${text}`)
  }
  const text = await res.text()
  if (!text || text.trim() === '') return []
  try {
    return JSON.parse(text)
  } catch (e) {
    console.error('JSON parse error:', text)
    return []
  }
}

export function getEmployes() {
  return doFetch('/api/dolibarr/users?limit=500&sortfield=t.rowid&sortorder=ASC')
}
export function getAllSalaires() {
  return doFetch('/api/dolibarr/salaries?limit=100')
}
export function getSalaireById(id) {
  return doFetch(`/api/dolibarr/salaries/${id}`)
}
export function createEmploye(data) {
  return doFetch('/api/dolibarr/users', { method: 'POST', body: JSON.stringify(data) })
}
export function createSalaire(data) {
  return doFetch('/api/dolibarr/salaries', { method: 'POST', body: JSON.stringify(data) })
}
export function deleteSalaire(id) {
  return doFetch(`/api/dolibarr/salaries/${id}`, { method: 'DELETE' })
}
export function deleteEmploye(id) {
  return doFetch(`/api/dolibarr/users/${id}`, { method: 'DELETE' })
}
export function getUserById(id) {
  return doFetch(`/api/dolibarr/users/${id}`)
}
export function deletePaiement(id) {
  return doFetch(`/api/dolibarr/salaries/${id}/payments`, { method: 'DELETE' })
}
export function getSalairesByUser(fkUser) {
  return doFetch(`/api/dolibarr/salaries?sortfield=t.datesp&sortorder=DESC&limit=500`)
    .then(list => list.filter(s => String(s.fk_user) === String(fkUser)))
}
export function getAllPayments() {
  return doFetch('/api/dolibarr/salaries/payments?limit=500')
}
export function getPaymentsBySalaire(salaireId) {
  return getAllPayments().then(payments =>
    payments.filter(p => String(p.fk_salary) === String(salaireId))
  )
}
const ACCOUNT_ID = 1
export function createPaiement(salaireId, data) {
  const id = String(salaireId)
  return doFetch(`/api/dolibarr/salaries/${salaireId}/payments`, {
    method: 'POST',
    body: JSON.stringify({
      paiementtype: 6,
      datepaye: Number(data.date),
      chid: Number(salaireId),
      amounts: { [id]: Number(data.amount) },
      accountid: ACCOUNT_ID
    })
  })
}
```

⚠️ **Piège connu** : `createPaiement` ATTEND `{ date, amount }` (timestamp en secondes + montant), pas `{ montant }` seul. Toute vue qui l'appelle doit respecter cette signature exacte.

---

## FLUX D'IMPORT (useImport.js)

1. Détecter quelle feuille est employés (commence par `ref_employe`) vs salaires
2. Parser les employés → `POST /api/dolibarr/users` → stocker `refToDolibarrId` (ref_csv → id Dolibarr)
3. Parser les salaires → `POST /api/dolibarr/salaries`
4. Parser les paiements (format `{["dd/MM/yy",montant]}`) → `POST /api/dolibarr/salaries/{id}/payments`
   - Payload paiement : `{ paiementtype:6, datepaye:timestamp, chid:salaireId, amounts:{[salaireId]:montant}, accountid:1 }`
5. Extraire le ZIP (via @zip.js/zip.js CDN) → `POST /api/sqlite/import/photo` avec `file`, `refEmploye`, `dolibarrId`

---

## FLUX DE RESET (useReset.js)

1. `GET /api/dolibarr/salaries/payments` → `DELETE /api/dolibarr/salaries/payments/{id}` pour chaque
2. `GET /api/dolibarr/salaries` → `DELETE /api/dolibarr/salaries/{id}` pour chaque
3. `GET /api/dolibarr/users` → `DELETE /api/dolibarr/users/{id}` pour chaque (sauf id=1 admin)
4. `DELETE /api/sqlite/reset` → vide tables SQLite + images disque

---

## COMPOSABLE useGenerateSalaire.js

4 approches de calcul de salaire avec jours fériés :
- `calculMontantFixe(montant, dateDebut, dateFin)` — montant fixe + info jours fériés
- `calculJournalier(tarifJour, dateDebut, dateFin)` — tarif/jour × jours ouvrés
- `calculAvecDeduction(montantBrut, dateDebut, dateFin)` — déduit les jours fériés
- `calculAvecBonus(montantBrut, dateDebut, dateFin, coeffBonus)` — majore les jours fériés travaillés
- `calculer(mode, params)` — dispatcher

Fonctions utilitaires exposées :
- `getJoursFeriesDansPeriode(dateDebut, dateFin)` — retourne jours fériés dans la période (gère récurrence)
- `calculerJoursOuvres(dateDebut, dateFin)` — retourne `{ joursTotal, joursWeekend, joursFeries, joursOuvres }`
- `chargerJoursFeries()` — charge depuis Spring Boot SQLite

### 🐛 BUG IDENTIFIÉ (session en cours) — jours fériés tombant un week-end ignorés

Dans `getJoursFeriesDansPeriode`, les deux branches (récurrent / non-récurrent) filtrent avec `&& !estWeekend(...)` :

```js
if (dateAjustee >= debut && dateAjustee <= fin && !estWeekend(dateAjustee)) { ... }
// et
if (dateJF >= debut && dateJF <= fin && !estWeekend(dateJF)) { ... }
```

**Conséquence** : un jour férié tombant un samedi ou un dimanche n'est **jamais** retourné dans `feries`, même s'il existe en base (`jours_feries`). C'était voulu à l'origine pour `calculerJoursOuvres` (un jour weekend est déjà exclu, pas besoin de le compter deux fois). Mais `GenerateSalaireMoisView.vue` réutilise cette même fonction pour savoir si un jour weekend *travaillé* (samedi/dimanche coché) est *aussi* férié, afin d'appliquer `Math.max(tarifFerie, tarifWeekend)` — et dans ce cas le filtre casse tout : le jour disparaît silencieusement de `feriesSet`.

**Symptôme observé** : test avec jour férié le 11/02/2024 (dimanche) → écart de -10 MGA par occurrence sur la masse salariale, alors que le code de calcul (`calculerMontantIntervalle`) est correct.

**Correctif à appliquer** : retirer `&& !estWeekend(...)` des deux conditions dans `getJoursFeriesDansPeriode`. Sans impact sur `calculerJoursOuvres` (qui exclut déjà les weekends via un `continue` avant même de vérifier les jours fériés) — le filtre était redondant à cet endroit, jamais contradictoire.

**Statut : à corriger, pas encore appliqué dans le fichier.**

---

## GenerateSalaireMoisView.vue — Logique clé

Paramètres : mois, année, tarif journalier, % majoration jours fériés, **+ (nouveau) inclure samedi / inclure dimanche (checkboxes) / % majoration weekend**

**`getIntervallesManquants(mois, annee, salairesEmploye)`**
- Construit un Set des jours couverts (union de tous les salaires existants, tronqués au mois)
- Itère jour par jour → trouve les séquences de jours non couverts
- Retourne `[{ dateDebut, dateFin }]`
- Cas particuliers : aucun salaire → tout le mois, mois entier couvert → []
- **Bug corrigé (session précédente)** : `salDebut`/`salFin` mélangeaient un timestamp UTC (`sal.datesp * 1000`) avec une `Date` locale à minuit pile, causant un résidu d'heure qui faisait sauter le dernier jour d'un intervalle couvert (ex : le 29/02 réapparaissait comme "à générer" alors que déjà payé). **Corrigé** en ajoutant un helper `toMidnight()` appliqué à `salDebut` et `salFin` avant toute comparaison.

**`calculerMontantIntervalle(dateDebut, dateFin, tarifJour, pctMajoration, samedi, dimanche, majWknd)`** *(signature étendue)*
- Itère jour par jour
- Jour de semaine : férié → `tarifFerie` (`tarifJour × (1+pctMajoration/100)`), sinon `tarifJour`
- Jour weekend (samedi/dimanche) : payé **seulement si** la checkbox correspondante est cochée (`samedi==1` ou `dimanche==1`)
  - Si payé et férié en même temps → `Math.max(tarifFerie, tarifWeekend)`
  - Si payé et pas férié → `tarifWeekend` (`tarifJour × (1+majWknd/100)`)
  - Si non coché → jour ignoré (non payé), comme avant
- Retourne `{ montantTotal, joursOuvres, joursFeries, joursWeekend, feriesDetail }`
- **Dépend du correctif `getJoursFeriesDansPeriode` ci-dessus** pour détecter correctement un jour férié tombant un weekend.

**Flux en 4 étapes :**
1. Filtres employés (poste, genre, heures)
2. Sélection par checkboxes
3. Saisie paramètres (mois/année/tarif/majoration férié + **samedi/dimanche/majoration weekend**) + bouton "Analyser" → calcule aperçu
4. Tableau aperçu des intervalles + bouton "Générer" → `POST /salaries` pour chaque intervalle

**IMPORTANT :** `handleGenerate` reçoit les intervalles déjà calculés dans `apercuAGenerer` (computed depuis `apercu`), pas besoin de recalculer.

### 🐛 BUGS IDENTIFIÉS sur les checkboxes samedi/dimanche (à corriger, pas encore appliqués)

Implémentation actuelle de `watchCheckboxes` :
```js
function watchCheckboxes() {
    if (samedi.checked == true) {
        salaire.samedi = 1
        console.log(Math.max(14,20)) // debug oublié
    }
    if (dimanche.checked == true) {
        salaire.dimanche = 1
    }
}
```
Problèmes :
1. `salaire.samedi = 1` → manque `.value` (`salaire` est un `ref`) : écrit sur une propriété fantôme, sans effet sur `salaire.value.samedi` lu ailleurs.
2. État initial déclare `dmanche` (typo) au lieu de `dimanche` → les deux clés ne se rencontrent jamais.
3. Pas de `else` → décocher une case ne remet jamais la valeur à `0`.
4. `samedi.checked` / `dimanche.checked` s'appuient sur l'exposition globale des éléments DOM par leur `id` (`window.samedi`), pas sur Vue → fragile, non réactif.
5. L'appel à `calculerMontantIntervalle(..., salaire.samedi, salaire.dimanche, salaire.majWeekend)` a le même bug `.value` manquant → les 3 arguments arrivent `undefined`.

**Correctif proposé (pas encore appliqué)** :
```js
// état initial
samedi: 0,
dimanche: 0,   // et non "dmanche"
majWeekend: 0

// handler
function watchCheckboxes(jour, event) {
    salaire.value[jour] = event.target.checked ? 1 : 0
}

// template
<input type="checkbox" id="samedi" @change="watchCheckboxes('samedi', $event)">
<input type="checkbox" id="dimanche" @change="watchCheckboxes('dimanche', $event)">

// appel calcul
calculerMontantIntervalle(
    intv.dateDebut, intv.dateFin,
    salaire.value.montant, salaire.value.pourcentage,
    salaire.value.samedi, salaire.value.dimanche, salaire.value.majWeekend
)
```

**Statut : diagnostiqué en détail, correctif rédigé, pas encore réappliqué au fichier réel (l'utilisateur travaille avec sa propre copie).**

### CSS ajouté pour les checkboxes (`.weekend-options`)

```css
.weekend-options {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    margin: 0.4rem 0 0.6rem;
}
.weekend-options .check-label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--text-secondary, #4b5563);
    cursor: pointer;
    user-select: none;
}
.weekend-options .check-label input[type="checkbox"] {
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: var(--primary, #4f46e5);
    cursor: pointer;
}
.weekend-options .check-label:hover {
    color: var(--text-primary, #111827);
}
```
Avec le HTML associé (label `for` propre au lieu de texte brut collé à l'input) :
```html
<div class="field-group">
    <label>Majoration weekend (%)</label>
    <div class="weekend-options">
        <label class="check-label" for="samedi">
            <input type="checkbox" id="samedi" @change="watchCheckboxes('samedi', $event)">
            <span>Samedi</span>
        </label>
        <label class="check-label" for="dimanche">
            <input type="checkbox" id="dimanche" @change="watchCheckboxes('dimanche', $event)">
            <span>Dimanche</span>
        </label>
    </div>
    <input v-model.number="salaire.majWeekend" type="number" min="0" max="500" placeholder="100"
        :disabled="selected.length === 0" />
    <span v-if="salaire.majWeekend" class="field-hint">
        Weekend = {{ formatAmount(salaire.montant * (1 + salaire.majWeekend / 100)) }} MGA
    </span>
</div>
```

---

## GeneratePaiementView.vue — Paiement en masse (NOUVEAU, session en cours)

**Objectif** : payer les salaires du mois en respectant un ordre de priorité métier :
1. Payer d'abord tous les salaires du **poste prioritaire**, du plus ancien au plus récent (tri sur `datesp`)
2. Puis payer les autres salaires, même logique d'ancienneté
3. Le paiement s'arrête dès que le **budget disponible** (`montant` saisi dans le formulaire) est épuisé
4. Chaque salaire est complété jusqu'à son reste-à-payer, sans jamais dépasser le budget restant

**Imports utilisés** (alignés sur `dolibarr.service.js` réel) :
```js
import {
    getEmployes,
    createSalaire,
    getAllSalaires,
    getPaymentsBySalaire, // GET /salaries/payments?limit=500 puis filtre par fk_salary
    createPaiement        // POST /salaries/{id}/payments — attend { date, amount }
} from '../../services/dolibarr.service.js'
```

**Fonctions clés :**

- `getAllOrderedSalaire(mois, annee)` — tous les salaires qui chevauchent le mois/année choisi (`s.datesp <= finMoisTs && s.dateep >= debutMoisTs`), triés par `datesp` croissant (plus ancien en premier)
- `calculerResteAPayer` (inline dans la boucle) — `montant du salaire - somme des paiements déjà existants`
- `genererPaiements(mois, annee, montant, postePrioritaire)` — fonction principale :
  1. Sépare `salairesPrioritaires` (poste == prioritaire) / `autresSalaires`, chaque groupe déjà trié par ancienneté
  2. Concatène : prioritaires d'abord, puis les autres → `ordrePaiement`
  3. Parcourt **tous** les salaires de `ordrePaiement` (ne s'arrête pas prématurément avec un `break`, pour pouvoir construire un récap complet même sur les salaires non payés faute de budget)
  4. Pour chaque salaire : si `montantRestant > 0 && reste > 0`, paie `min(montantRestant, reste)` via `createPaiement(s.id, { date, amount })`, sinon `montantPayeIci = 0`
  5. Alimente en parallèle un `Map` `resume` (clé = `fk_user`) : `{ montantDu, dejaPaye, payeGeneration }` cumulés sur tous les salaires du mois de cet employé
  6. À la fin : `resumeParEmploye` = tableau `{ empId, nom, poste, montantDu, dejaPaye, payeGeneration, reste }` (reste = montantDu - dejaPaye - payeGeneration), trié par nom
  7. `budgetRestant` = ce qu'il reste non affecté du montant saisi

**Template — deux tableaux de résultats :**
1. **Récapitulatif par employé** (le nouveau, demandé cette session) : Employé / Poste / Montant dû / Déjà payé / Payé (génération) / Reste à payer + ligne de totaux + `budgetRestant` affiché en en-tête
2. **Détail des paiements** : log salaire par salaire (succès ✓ / échec ✗) avec message explicite

**Statut : fonctionnel, fichier à jour livré à l'utilisateur (dernière version copiée dans `/mnt/user-data/outputs/GeneratePaiementView.vue` de la session précédente).**

⚠️ **Dépendance non vérifiée** : la logique suppose que `getEmployePoste(fk_user)` / `getEmployeNom(fk_user)` retrouvent bien l'employé via `employes.value` chargé au `onMounted`. Pas de filtre sur une éventuelle "sélection" d'employés (les sections Étape 1/2 de filtre/sélection ne sont pas branchées sur `genererPaiements` actuellement — la génération porte sur **tous** les salaires du mois, tous employés confondus).

---

## POINT OUVERT — Décalage masse salariale (résolu, pas de bug — ancien test)

Avec les données de test (fév 2024, tarif 20 MGA, majoration 100%) :
- Total attendu : 4377.56 MGA
- Total calculé : 4217.56 MGA
- Différence : 160 MGA

**Cause identifiée :** les montants dans le CSV source (ref5=300, ref6=200, ref9=200) ont été saisis indépendamment du tarif journalier de 20 MGA. Notre algorithme est mathématiquement correct. L'écart vient de l'incohérence entre les montants CSV et le tarif paramétré, pas d'un bug.

---

## DONNÉES DE TEST

Fichiers CSV :
- Feuille 1 : `ref_employe, nom, genre, identifiant, mdp, heure_travail_semaine, poste`
  - 4 employés : Rakotobe (Comptable), Rasoabe (Technicien), Rajao (Vente), Rajenja (Technicien)
- Feuille 2 : `ref_salaire, ref_employe, date_debut, date_fin, montant, paiement`
  - Format paiement : `{["dd/MM/yy",montant],["dd/MM/yy",montant]}`
  - Montant peut avoir virgule décimale (`677,56`)

Compte bancaire Dolibarr : ACCOUNT_ID = 1 (Caisse principale, MGA)

Jeu de données actuellement en base (`jours_feries`) :
```
id=1  date=2024-02-11  recurrent=0   (dimanche — révèle le bug !estWeekend)
id=2  date=2024-02-14  recurrent=0   (mercredi)
```

Jeu de salaires actuellement en base (exemple de scénario de test complet, utile pour reproduire les bugs) :
```
ref_salaire,ref_employe,date_debut,date_fin,montant,paiement
1,1,01/03/2026,08/03/2026,890,"{[""08/03/26"",890]}"
2,1,02/03/2026,21/03/2026,780,"{[""08/03/26"",480],[""08/03/26"",300]}"
3,1,01/02/2024,29/02/2024,500,"{[""08/05/26"",200]}"
4,2,01/03/2026,08/03/2026,677.56,
5,2,02/02/2024,15/02/2024,300,
6,4,10/02/2024,20/02/2024,200,
7,2,20/02/2024,21/02/2024,100,
8,2,27/02/2024,29/02/2024,150,
```
---

## ResumeView.vue — Tableaux de synthèse mensuels (NOUVEAU, session en cours)

**Objectif** : deux tableaux croisés mois × employé — un pour le **reste à payer**, un pour les **paiements déjà effectués** — avec détail cliquable par cellule.

**Imports utilisés** (alignés sur `dolibarr.service.js` réel) :
```js
import {
    getEmployes,
    getAllSalaires,
    getAllPayments,
    getPaymentsBySalaire,
    createPaiement
} from '../../services/dolibarr.service.js'
```

**Fonctions clés :**

- `tableauMois` (computed) — liste des mois présents, dérivée de `salaires.value` via `dateep`. Sert uniquement à obtenir `{ key, label }` par mois ; le `total` calculé dedans n'est pas utilisé par le tableau croisé (agrégat trop global, un total par salarié était nécessaire).
- `getSalaireEmployeParMois(id, mois, annee)` — salaires d'un employé qui chevauchent un mois donné, triés par ancienneté (inchangée, réutilisée telle quelle).
- `construireResumeTableau()` — construit `resumeTableau.value` = tableau de lignes `{ mois, annee, label, cells }`, où `cells[emp.id] = { montantDu, dejaPaye, reste, paiements }`.
  - **Optimisation appliquée** : `getAllPayments()` est appelé **une seule fois** en début de fonction et indexé dans une `Map` `paiementsMap` (clé `fk_salary`), au lieu d'un appel `getPaymentsBySalaire` par salaire (qui refaisait un `getAllPayments()` à chaque fois en interne). Réduit fortement le nombre de requêtes réseau.
  - `paiements` (par cellule) est une liste plate `{ salaireId, date, amount }` — nécessaire pour le détail poussé.
- `totauxParEmploye` / `totauxPaiementsParEmploye` (computed) — somme de `reste` (ou `dejaPaye`) par employé sur tous les mois, pour la ligne de total en bas de tableau.
- `afficherDetail(emp, row)` / `afficherDetailPaiement(emp, row)` — alimentent `detail.value` affiché sous le tableau (montant dû, déjà payé, et pour le paiement : liste des paiements individuels avec `salaireId`/`date`/`amount`).

**Template — deux tableaux distincts** (reste à payer / paiements), structure commune :
Mois | Employé 1 | Employé 2 | ...
-----+-----------+-----------
02/2026 | X Ar (lien) | X Ar (lien)
-----+-----------+-----------
Total | ΣX Ar | ΣX Ar

- Cellule à `0` → affichage `Soldé` / `Aucun` (non cliquable) au lieu d'un lien vers un détail vide.
- Clic sur une cellule non nulle → remplit `detail.value`, affiché dans un bloc sous le tableau (liste `<ul>` des paiements pour la vue "paiements").

### 🐛 BUG IDENTIFIÉ ET CORRIGÉ (session en cours) — paiements imbriqués au lieu d'être aplatis

Dans `construireResumeTableau`, la construction de `paiementsEmploye` utilisait :
```js
paiementsEmploye.push(paiements.map(pay => ({ ... })))
```
`push()` avec un tableau en argument insère ce tableau comme **un seul élément** → `paiementsEmploye` devenait un tableau de tableaux (`[[...], [...]]`) au lieu d'une liste plate d'objets `{ salaireId, date, amount }`. Conséquence : dans le détail, `p.salaireId` était `undefined` (chaque `p` étant lui-même un tableau).

**Correctif appliqué** :
```js
paiementsEmploye.push(...paiements.map(pay => ({
    salaireId: s.id,
    date: pay.date,
    amount: parseFloat(pay.amount) || 0
})))
```

**Statut : corrigé.**

⚠️ **Point non vérifié** : `formatDateAff` est utilisé conditionnellement dans le template (`formatDateAff ? formatDateAff(p.date) : p.date`) — la fonction existe bien dans le fichier donc l'appel se fait toujours, mais `p.date` est un timestamp Dolibarr (secondes), alors que `formatDateAff` attend une string `YYYY-MM-DD` (`new Date(str + 'T00:00:00')`). À corriger si le formatage de date dans le détail paiement s'affiche mal — il faudra soit convertir le timestamp avant affichage, soit adapter `formatDateAff` pour accepter les deux formats.

**Statut global de la vue : fonctionnelle, bug d'aplatissement corrigé, formatage de date dans le détail à vérifier.**