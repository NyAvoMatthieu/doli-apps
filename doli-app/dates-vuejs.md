# Manipulation des dates en Vue.js / JS — Guide pratique

Basé sur les patterns utilisés (et les bugs rencontrés) dans Doli App.

---

## 1. Le piège n°1 : UTC vs heure locale

`new Date()` en JS a **deux comportements différents** selon comment on la construit :

```js
new Date('2024-02-29')            // → minuit UTC
new Date('2024-02-29T00:00:00')   // → minuit LOCAL
new Date(1709164800 * 1000)       // → dépend du timestamp d'origine (souvent UTC)
```

**Règle d'or : ne jamais mélanger une `Date` construite depuis un timestamp UTC avec une `Date` construite depuis une string locale, puis les comparer directement.** C'est exactement le bug qu'on a eu : un salaire stocké en timestamp UTC (`sal.dateep * 1000`) gardait un résidu d'heure (`03h00` au lieu de `00h00`) une fois converti en heure locale, ce qui faisait échouer une comparaison `<=` au jour près.

### Le correctif qui marche à tous les coups : normaliser à minuit local avant de comparer

```js
function toMidnight(msOrDate) {
  const d = new Date(msOrDate)
  d.setHours(0, 0, 0, 0)
  return d
}
```

Dès qu'on compare deux `Date`, on les fait passer par `toMidnight()` d'abord — plus jamais de surprise liée à l'heure.

---

## 2. String ↔ Date ↔ Timestamp : les 3 conversions de base

### String `"yyyy-MM-dd"` → Date locale à minuit

```js
function toDate(str) {
  return new Date(str + 'T00:00:00')
}
```
Le `T00:00:00` force l'interprétation en heure **locale**. Sans lui, `new Date('2024-02-29')` (format ISO court) est traité comme **UTC** par le moteur JS, ce qui peut décaler le jour affiché si le fuseau local est négatif par rapport à UTC.

### Date → String `"yyyy-MM-dd"`

```js
function dateToStr(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
```
⚠️ Ne jamais utiliser `date.toISOString().split('T')[0]` pour ça : `toISOString()` convertit en UTC avant de formater, donc si l'heure locale est proche de minuit, on peut se retrouver avec le jour d'avant ou d'après.

### String `"yyyy-MM-dd"` → Timestamp (secondes), sans ambiguïté

```js
function toTimestamp(dateStr) {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 1000)
}
```
On utilise `Date.UTC(...)` avec les composants numériques explicites : aucun risque de parsing ambigu, contrairement à `new Date(string)` qui dépend du moteur JS et du format.

---

## 3. Comparer deux dates (jour uniquement, sans l'heure)

```js
function memJour(d1, d2) {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}
```
Plus fiable que de comparer des timestamps ou des `Date` bruts, puisqu'on ignore complètement l'heure — impossible à faire planter par un résidu de fuseau horaire.

---

## 4. Itérer sur une plage de dates

```js
function tousLesJours(dateDebut, dateFin) {
  const jours = []
  const current = new Date(dateDebut)
  while (current <= dateFin) {
    jours.push(new Date(current))       // copie, jamais la même référence
    current.setDate(current.getDate() + 1)
  }
  return jours
}
```
Points importants :
- `jours.push(new Date(current))` — on pousse une **copie**, sinon toutes les entrées du tableau pointeraient vers le même objet muté en boucle.
- `current.setDate(current.getDate() + 1)` gère automatiquement les fins de mois (31 → 1er du mois suivant) et les années bissextiles, pas besoin de gérer ça à la main.

---

## 5. Détecter un week-end

```js
function estWeekend(date) {
  const jour = date.getDay() // 0 = dimanche, 6 = samedi
  return jour === 0 || jour === 6
}
```

---

## 6. Bornes d'un mois (début / fin), avec année bissextile

```js
function estBissextile(annee) {
  return annee % 4 === 0 && (annee % 100 !== 0 || annee % 400 === 0)
}

function getDebutMois(mois, annee) {
  const m = String(mois).padStart(2, '0')
  return `${annee}-${m}-01`
}

function getFinMois(mois, annee) {
  let jour
  if (mois === 2) {
    jour = estBissextile(annee) ? 29 : 28
  } else if ([4, 6, 9, 11].includes(mois)) {
    jour = 30
  } else {
    jour = 31
  }
  const m = String(mois).padStart(2, '0')
  const j = String(jour).padStart(2, '0')
  return `${annee}-${m}-${j}`
}
```
⚠️ Toujours retourner le même format (`YYYY-MM-DD`) entre `getDebutMois` et `getFinMois`, sinon toute comparaison ou concaténation entre les deux devient incohérente (c'est un bug qu'on a eu : `getFinMois` retournait un format différent au départ).

Alternative plus courte pour la fin de mois (moins lisible mais évite de coder les jours à la main) :
```js
function getFinMoisAlt(mois, annee) {
  // jour 0 du mois suivant = dernier jour du mois courant
  const d = new Date(annee, mois, 0)
  return dateToStr(d)
}
```

---

## 7. Formater une date pour l'affichage (français)

```js
function formatDateAff(str) {
  if (!str) return '—'
  return new Date(str + 'T00:00:00').toLocaleDateString('fr-FR')
  // → "29/02/2024"
}
```
Toujours passer par `toDate()`/`+'T00:00:00'` avant `toLocaleDateString`, pour la même raison qu'au point 1 : éviter qu'un parsing UTC décale le jour affiché.

---

## 8. Récapitulatif — les erreurs classiques à ne plus refaire

| Erreur | Symptôme | Fix |
|---|---|---|
| `new Date('2024-02-29')` sans heure | Décalage d'un jour selon le fuseau | Toujours ajouter `T00:00:00` |
| Comparer une Date issue d'un timestamp UTC à une Date locale | Comparaisons `<=`/`>=` qui échouent au jour de bascule | `toMidnight()` avant de comparer |
| `toISOString().split('T')[0]` pour formater | Décalage d'un jour près de minuit | `dateToStr()` maison (composants locaux) |
| Muter un seul objet `Date` dans une boucle et le pousser dans un tableau | Toutes les entrées du tableau ont la même valeur (la dernière) | `new Date(current)` à chaque push |
| Formats de date incohérents entre deux fonctions (`YYYY-MM-DD` vs autre) | Comparaisons de strings qui semblent aléatoires | Toujours le même format partout, si possible ISO `YYYY-MM-DD` |
| `new Date(string)` pour parser une date métier | Comportement dépendant du moteur JS/navigateur | Parser à la main (`split('-').map(Number)`) puis `Date.UTC(...)` ou `new Date(y, m-1, d)` |

---

## 9. Dans Vue : où mettre tout ça

- Fonctions pures (`toDate`, `dateToStr`, `toTimestamp`, `estWeekend`, `memJour`...) → pas besoin d'être dans le `setup()`, elles peuvent vivre en dehors du composant ou dans un composable dédié (`useDates.js`), sans état réactif.
- Si un calcul de date dépend d'un `ref` (ex: `mois`, `annee` sélectionnés dans un formulaire), utiliser un `computed` plutôt que de recalculer à chaque appel :

```js
const debutMoisStr = computed(() => getDebutMois(salaire.value.mois, salaire.value.annee))
```

- Éviter de stocker des objets `Date` directement dans un `ref` réactif si possible — préférer stocker des strings `YYYY-MM-DD` ou des timestamps (nombres), et ne construire la `Date` qu'au moment du calcul. Les objets `Date` mutables + réactivité Vue peuvent donner des comportements surprenants (mutation qui ne déclenche pas toujours la réactivité comme attendu).