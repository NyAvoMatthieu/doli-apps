# Intégration `useGenerateSalaire.js` dans `GenerateSalaireView.vue`

## Prérequis

- `useGenerateSalaire.js` placé dans `src/composables/`
- `getJoursFeries()` disponible dans `sqlite.service.js`
- Spring Boot en cours d'exécution (pour les jours fériés SQLite)

---

## Étape 1 — Importer le composable

Dans `GenerateSalaireView.vue`, remplace :

```js
import { ref, computed, onMounted, watch } from 'vue'
import { getEmployes, createSalaire } from '../../services/dolibarr.service.js'
```

Par :

```js
import { ref, computed, onMounted, watch } from 'vue'
import { getEmployes, createSalaire } from '../../services/dolibarr.service.js'
import { useGenerateSalaire } from '../../composables/useGenerateSalaire.js'
```

---

## Étape 2 — Initialiser le composable

Dans `<script setup>`, après les déclarations existantes, ajoute :

```js
const {
  chargerJoursFeries,
  getJoursFeriesDansPeriode,
  calculerJoursOuvres,
  calculer
} = useGenerateSalaire()

// Mode de calcul sélectionné
// Valeurs possibles : 'fixe' | 'journalier' | 'deduction' | 'bonus'
const modeCalcul = ref('fixe')

// Tarif journalier (utilisé pour les modes 'journalier' et 'bonus')
const tarifJour = ref(null)

// Coefficient bonus (utilisé pour le mode 'bonus', défaut 1.0 = double paie)
const coeffBonus = ref(1.0)

// Résultat du calcul courant (mis à jour à chaque changement de paramètres)
const resultatCalcul = ref(null)

// Jours fériés dans la période sélectionnée (mis à jour dynamiquement)
const joursFeriesPeriode = ref([])
```

---

## Étape 3 — Charger les jours fériés au montage

Dans `onMounted`, ajoute l'appel à `chargerJoursFeries()` :

```js
onMounted(async () => {
  loading.value = true
  try {
    const all = await getEmployes()
    employes.value = all.filter(u => String(u.id) !== '1')
    await chargerJoursFeries()   // ← ajouter cette ligne
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})
```

---

## Étape 4 — Recalculer automatiquement quand les paramètres changent

Ajoute un `watch` sur les paramètres du salaire et le mode de calcul :

```js
watch(
  [() => salaire.value.dateDebut, () => salaire.value.dateFin, 
   () => salaire.value.montant, modeCalcul, tarifJour, coeffBonus],
  () => {
    if (!salaire.value.dateDebut || !salaire.value.dateFin) {
      resultatCalcul.value = null
      joursFeriesPeriode.value = []
      return
    }

    try {
      resultatCalcul.value = calculer(modeCalcul.value, {
        montant: salaire.value.montant,
        tarifJour: tarifJour.value,
        dateDebut: salaire.value.dateDebut,
        dateFin: salaire.value.dateFin,
        coeffBonus: coeffBonus.value
      })
      joursFeriesPeriode.value = resultatCalcul.value.joursFeriesPeriode
    } catch (e) {
      console.error('Erreur calcul:', e)
      resultatCalcul.value = null
    }
  }
)
```

---

## Étape 5 — Utiliser le montant calculé lors de la génération

Dans `handleGenerate()`, remplace la construction du payload :

```js
// ❌ Avant
const payload = {
  fk_user: emp.id,
  label: `Salaire ${emp.lastname} — ${salaire.value.dateDebut} / ${salaire.value.dateFin}`,
  datesp: toTimestamp(salaire.value.dateDebut),
  dateep: toTimestamp(salaire.value.dateFin),
  amount: salaire.value.montant,
  paye: 0,
  entity: 1
}
```

```js
// ✅ Après — utilise le montant calculé selon le mode
const montantFinal = resultatCalcul.value
  ? resultatCalcul.value.montantFinal
  : salaire.value.montant

const payload = {
  fk_user: emp.id,
  label: `Salaire ${emp.lastname} — ${salaire.value.dateDebut} / ${salaire.value.dateFin}`,
  datesp: toTimestamp(salaire.value.dateDebut),
  dateep: toTimestamp(salaire.value.dateFin),
  amount: montantFinal,
  paye: 0,
  entity: 1
}
```

---

## Étape 6 — Ajouter les éléments UI dans le template

### 6a — Sélecteur de mode de calcul

Ajoute dans la section "Étape 3 — Paramètres du salaire", avant les champs existants :

```html
<div class="field-group field-group-full">
  <label>Mode de calcul</label>
  <div class="mode-selector">
    <label class="mode-option" :class="{ active: modeCalcul === 'fixe' }">
      <input type="radio" v-model="modeCalcul" value="fixe" />
      Montant fixe
    </label>
    <label class="mode-option" :class="{ active: modeCalcul === 'journalier' }">
      <input type="radio" v-model="modeCalcul" value="journalier" />
      Tarif journalier
    </label>
    <label class="mode-option" :class="{ active: modeCalcul === 'deduction' }">
      <input type="radio" v-model="modeCalcul" value="deduction" />
      Déduction jours fériés
    </label>
    <label class="mode-option" :class="{ active: modeCalcul === 'bonus' }">
      <input type="radio" v-model="modeCalcul" value="bonus" />
      Bonus jours fériés
    </label>
  </div>
</div>
```

### 6b — Champ tarif journalier (modes 'journalier' et 'bonus')

Ajoute après les champs `dateDebut`, `dateFin`, `montant` :

```html
<div class="field-group" v-if="modeCalcul === 'journalier' || modeCalcul === 'bonus'">
  <label>Tarif journalier (MGA) <span class="req">*</span></label>
  <input
    v-model.number="tarifJour"
    type="number"
    min="0"
    placeholder="50000"
    :disabled="selected.length === 0"
  />
</div>

<div class="field-group" v-if="modeCalcul === 'bonus'">
  <label>Coefficient bonus</label>
  <input
    v-model.number="coeffBonus"
    type="number"
    min="0"
    step="0.1"
    placeholder="1.0"
    :disabled="selected.length === 0"
  />
  <span class="field-hint">1.0 = double paie · 0.5 = majoration 50%</span>
</div>
```

### 6c — Panneau informatif jours fériés + résultat calcul

Ajoute après les champs de paramètres, avant le bouton générer :

```html
<!-- Jours fériés dans la période -->
<div
  v-if="joursFeriesPeriode.length > 0"
  class="feries-info"
>
  <span class="feries-icon">📅</span>
  <div>
    <strong>{{ joursFeriesPeriode.length }} jour(s) férié(s) dans cette période :</strong>
    <ul class="feries-list">
      <li v-for="jf in joursFeriesPeriode" :key="jf.dateEffective">
        {{ formatDateSimple(jf.dateEffective) }} — {{ jf.label }}
        <span v-if="jf.recurrent" class="recurrent-badge">récurrent</span>
      </li>
    </ul>
  </div>
</div>

<div v-else-if="salaire.dateDebut && salaire.dateFin" class="feries-info feries-none">
  <span class="feries-icon">✓</span>
  Aucun jour férié dans cette période
</div>

<!-- Résultat du calcul -->
<div v-if="resultatCalcul" class="calcul-result">
  <div class="calcul-stats">
    <span>Jours total : <strong>{{ resultatCalcul.stats?.joursTotal }}</strong></span>
    <span>Week-ends : <strong>{{ resultatCalcul.stats?.joursWeekend }}</strong></span>
    <span>Jours fériés : <strong>{{ resultatCalcul.stats?.joursFeries }}</strong></span>
    <span>Jours ouvrés : <strong>{{ resultatCalcul.stats?.joursOuvres }}</strong></span>
  </div>
  <div class="calcul-description">
    🧮 {{ resultatCalcul.description }}
  </div>
  <div class="calcul-final">
    Montant final : <strong>{{ formatAmount(resultatCalcul.montantFinal) }}</strong>
  </div>
</div>
```

### 6d — CSS à ajouter dans `<style scoped>`

```css
/* Mode selector */
.mode-selector {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.mode-option {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-muted);
}

.mode-option.active {
  border-color: var(--color-primary);
  background: rgba(108, 99, 255, 0.1);
  color: var(--color-primary);
  font-weight: 600;
}

.mode-option input[type="radio"] { display: none; }

/* Jours fériés */
.feries-info {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  background: rgba(243, 156, 18, 0.08);
  border: 1px solid rgba(243, 156, 18, 0.25);
  border-radius: var(--radius);
  font-size: 13px;
  color: var(--color-text);
}

.feries-none {
  background: rgba(46, 204, 113, 0.08);
  border-color: rgba(46, 204, 113, 0.25);
  color: var(--color-success);
}

.feries-icon { font-size: 18px; flex-shrink: 0; margin-top: 1px; }

.feries-list {
  margin-top: 0.4rem;
  padding-left: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.recurrent-badge {
  font-size: 10px;
  background: rgba(243, 156, 18, 0.2);
  color: var(--color-warning);
  padding: 0.1rem 0.4rem;
  border-radius: 10px;
  margin-left: 0.4rem;
  font-weight: 600;
}

/* Résultat calcul */
.calcul-result {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1rem;
  background: rgba(108, 99, 255, 0.06);
  border: 1px solid rgba(108, 99, 255, 0.2);
  border-radius: var(--radius);
}

.calcul-stats {
  display: flex;
  gap: 1.5rem;
  font-size: 13px;
  color: var(--color-text-muted);
  flex-wrap: wrap;
}

.calcul-stats strong { color: var(--color-text); }

.calcul-description {
  font-size: 13px;
  color: var(--color-text-muted);
  font-style: italic;
}

.calcul-final {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary);
}
```

---

## Étape 7 — Ajouter `formatDateSimple` dans le script

```js
function formatDateSimple(str) {
  if (!str) return '—'
  return new Date(str + 'T00:00:00').toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric'
  })
}
```

---

## Résumé des modifications par fichier

| Fichier | Modifications |
|---|---|
| `GenerateSalaireView.vue` | Import composable, 6 nouvelles refs, watch, payload mis à jour, UI mode/fériés/résultat |
| `useGenerateSalaire.js` | Nouveau fichier (déjà créé) |
| `sqlite.service.js` | Aucune modification (`getJoursFeries` déjà présent) |
| `dolibarr.service.js` | Aucune modification |

---

## Test rapide

1. Ajouter quelques jours fériés via `Backoffice → Jours fériés`
2. Aller sur `Frontoffice → Générer salaires`
3. Sélectionner une période couvrant un jour férié
4. Vérifier que le panneau informatif affiche le jour férié
5. Changer le mode de calcul et vérifier que le montant final change
6. Générer → vérifier dans Dolibarr que le montant créé correspond au calcul
