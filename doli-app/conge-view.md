# Création de congé — Vue + Composable

## Fichiers à créer

```
src/
├── composables/
│   └── useConge.js                          ← nouveau
└── views/
    └── frontoffice/
        └── CongeCreateView.vue              ← nouveau
```

Et à modifier :
- `router/index.js` — nouvelle route
- `AppNavBar.vue` — nouveau lien
- `dolibarr.service.js` — nouveaux endpoints (si API Dolibarr disponible)
- `sqlite.service.js` — stockage local des congés

---

## Étape 1 — Entité + endpoint Spring Boot

### `Conge.java`

```java
package com.doliapp.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "conges")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Conge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dolibarr_user_id", nullable = false)
    private String dolibarrUserId;   // ID Dolibarr de l'employé

    @Column(name = "nom_employe")
    private String nomEmploye;        // Dénormalisation pour affichage rapide

    @Column(nullable = false)
    private String type;              // "annuel" | "maladie" | "maternite" | "sans_solde" | "autre"

    @Column(name = "date_debut", nullable = false)
    private String dateDebut;         // format "yyyy-MM-dd"

    @Column(name = "date_fin", nullable = false)
    private String dateFin;

    @Column(name = "nb_jours")
    private Integer nbJours;          // calculé automatiquement

    @Column
    private String motif;

    @Column(nullable = false)
    private String statut;            // "en_attente" | "approuve" | "refuse"

    @Column(name = "created_at")
    private String createdAt;
}
```

### `CongeRepository.java`

```java
package com.doliapp.repository;

import com.doliapp.model.Conge;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CongeRepository extends JpaRepository<Conge, Long> {
    List<Conge> findByDolibarrUserIdOrderByDateDebutDesc(String dolibarrUserId);
    List<Conge> findAllByOrderByDateDebutDesc();
}
```

### `CongeController.java`

```java
package com.doliapp.controller;

import com.doliapp.model.Conge;
import com.doliapp.repository.CongeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/conges")
@RequiredArgsConstructor
public class CongeController {

    private final CongeRepository repository;

    @GetMapping
    public ResponseEntity<List<Conge>> getAll() {
        return ResponseEntity.ok(repository.findAllByOrderByDateDebutDesc());
    }

    @GetMapping("/employe/{dolibarrUserId}")
    public ResponseEntity<List<Conge>> getByEmploye(@PathVariable String dolibarrUserId) {
        return ResponseEntity.ok(
            repository.findByDolibarrUserIdOrderByDateDebutDesc(dolibarrUserId)
        );
    }

    @PostMapping
    public ResponseEntity<Conge> create(@RequestBody Conge conge) {
        // Calcul automatique du nombre de jours
        long nbJours = ChronoUnit.DAYS.between(
            LocalDate.parse(conge.getDateDebut()),
            LocalDate.parse(conge.getDateFin())
        ) + 1;
        conge.setNbJours((int) nbJours);
        conge.setStatut("en_attente");
        conge.setCreatedAt(LocalDateTime.now().toString());
        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(conge));
    }

    @PutMapping("/{id}/statut")
    public ResponseEntity<Conge> updateStatut(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return repository.findById(id).map(c -> {
            c.setStatut(body.get("statut"));
            return ResponseEntity.ok(repository.save(c));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) return ResponseEntity.notFound().build();
        repository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Congé supprimé."));
    }
}
```

---

## Étape 2 — `sqlite.service.js` — ajouter les fonctions congé

```js
// ── Congés ──
export function getConges() {
  return apiFetch(`${BASE}/conges`)
}

export function getCongesByEmploye(dolibarrUserId) {
  return apiFetch(`${BASE}/conges/employe/${dolibarrUserId}`)
}

export function createConge(data) {
  return apiFetch(`${BASE}/conges`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function updateStatutConge(id, statut) {
  return apiFetch(`${BASE}/conges/${id}/statut`, {
    method: 'PUT',
    body: JSON.stringify({ statut })
  })
}

export function deleteConge(id) {
  return apiFetch(`${BASE}/conges/${id}`, { method: 'DELETE' })
}
```

---

## Étape 3 — `useConge.js`

```js
/**
 * useConge.js
 * Composable de gestion des congés
 *
 * RESPONSABILITÉS :
 * - Charger la liste des employés depuis Dolibarr
 * - Recherche multi-critère côté client
 * - Calcul du nombre de jours de congé
 * - Validation du formulaire
 * - Création du congé via Spring Boot SQLite
 */

import { ref, computed } from 'vue'
import { getEmployes } from '../services/dolibarr.service.js'
import { createConge, getJoursFeries } from '../services/sqlite.service.js'

export function useConge() {

  // ── État ──
  const employes = ref([])
  const loadingEmployes = ref(false)
  const saving = ref(false)
  const errors = ref({})
  const submitStatus = ref('idle')   // 'idle' | 'loading' | 'success' | 'error'
  const submitMessage = ref('')

  // ── Recherche employés ──
  const search = ref('')
  const filterGenre = ref('')

  // ── Formulaire ──
  const form = ref({
    dolibarrUserId: '',
    nomEmploye: '',
    type: '',
    dateDebut: '',
    dateFin: '',
    motif: ''
  })

  // ── Jours fériés (pour info dans le calcul) ──
  const joursFeriesBD = ref([])

  // ══════════════════════════════════════
  //  CHARGEMENT
  // ══════════════════════════════════════

  async function chargerEmployes() {
    loadingEmployes.value = true
    try {
      const all = await getEmployes()
      employes.value = all.filter(u => String(u.id) !== '1')
    } catch (e) {
      console.error('Erreur chargement employés:', e)
    } finally {
      loadingEmployes.value = false
    }
  }

  async function chargerJoursFeries() {
    try {
      joursFeriesBD.value = await getJoursFeries()
    } catch (e) {
      joursFeriesBD.value = []
    }
  }

  // ══════════════════════════════════════
  //  RECHERCHE / FILTRAGE
  //  Méthode : filtrage côté client en temps réel via computed
  //  Critères : nom (lastname), genre (gender)
  // ══════════════════════════════════════

  const employesFiltres = computed(() => {
    let list = [...employes.value]

    if (search.value.trim()) {
      const q = search.value.toLowerCase()
      list = list.filter(e =>
        (e.lastname || '').toLowerCase().includes(q) ||
        (e.login || '').toLowerCase().includes(q) ||
        (e.job || '').toLowerCase().includes(q)
      )
    }

    if (filterGenre.value) {
      list = list.filter(e => e.gender === filterGenre.value)
    }

    return list
  })

  // ══════════════════════════════════════
  //  SÉLECTION D'UN EMPLOYÉ
  // ══════════════════════════════════════

  function selectionnerEmploye(emp) {
    form.value.dolibarrUserId = emp.id
    form.value.nomEmploye = emp.lastname
    errors.value.dolibarrUserId = ''
  }

  function deselectionnerEmploye() {
    form.value.dolibarrUserId = ''
    form.value.nomEmploye = ''
  }

  // ══════════════════════════════════════
  //  CALCUL DES JOURS
  //  Méthode : différence en jours entre dateDebut et dateFin
  //  + décompte des jours fériés dans la période (informatif)
  //  + décompte des week-ends
  // ══════════════════════════════════════

  const infoJours = computed(() => {
    if (!form.value.dateDebut || !form.value.dateFin) return null
    if (form.value.dateFin < form.value.dateDebut) return null

    const debut = new Date(form.value.dateDebut + 'T00:00:00')
    const fin = new Date(form.value.dateFin + 'T00:00:00')

    let joursTotal = 0
    let joursWeekend = 0
    let joursFeries = 0
    const current = new Date(debut)
    const feriesDansPeriode = []

    while (current <= fin) {
      joursTotal++
      const jour = current.getDay()
      if (jour === 0 || jour === 6) {
        joursWeekend++
      } else {
        // Vérifier si c'est un jour férié
        for (const jf of joursFeriesBD.value) {
          const dateJF = new Date(jf.date + 'T00:00:00')
          const dateAComparer = jf.recurrent
            ? new Date(current.getFullYear(), dateJF.getMonth(), dateJF.getDate())
            : dateJF

          if (
            dateAComparer.getDate() === current.getDate() &&
            dateAComparer.getMonth() === current.getMonth() &&
            (!jf.recurrent ? dateAComparer.getFullYear() === current.getFullYear() : true)
          ) {
            joursFeries++
            feriesDansPeriode.push({ ...jf, dateEffective: current.toISOString().split('T')[0] })
            break
          }
        }
      }
      current.setDate(current.getDate() + 1)
    }

    const joursOuvres = joursTotal - joursWeekend - joursFeries

    return {
      joursTotal,
      joursWeekend,
      joursFeries,
      joursOuvres,
      feriesDansPeriode
    }
  })

  // ══════════════════════════════════════
  //  VALIDATION
  //  Règles :
  //  - employé obligatoire
  //  - type obligatoire
  //  - dateDebut obligatoire
  //  - dateFin obligatoire et >= dateDebut
  //  - motif obligatoire si type = 'autre'
  // ══════════════════════════════════════

  function valider() {
    const e = {}

    if (!form.value.dolibarrUserId)
      e.dolibarrUserId = 'Veuillez sélectionner un employé.'

    if (!form.value.type)
      e.type = 'Le type de congé est obligatoire.'

    if (!form.value.dateDebut)
      e.dateDebut = 'La date de début est obligatoire.'

    if (!form.value.dateFin)
      e.dateFin = 'La date de fin est obligatoire.'

    if (form.value.dateDebut && form.value.dateFin && form.value.dateFin < form.value.dateDebut)
      e.dateFin = 'La date de fin doit être après la date de début.'

    if (form.value.type === 'autre' && !form.value.motif?.trim())
      e.motif = 'Le motif est obligatoire pour le type "Autre".'

    errors.value = e
    return Object.keys(e).length === 0
  }

  // ══════════════════════════════════════
  //  SOUMISSION
  // ══════════════════════════════════════

  async function soumettre() {
    if (!valider()) return false

    saving.value = true
    submitStatus.value = 'loading'
    submitMessage.value = ''

    try {
      await createConge({ ...form.value })
      submitStatus.value = 'success'
      submitMessage.value = 'Congé enregistré avec succès.'
      resetForm()
      return true
    } catch (e) {
      submitStatus.value = 'error'
      submitMessage.value = `Erreur : ${e.message}`
      return false
    } finally {
      saving.value = false
    }
  }

  function resetForm() {
    form.value = {
      dolibarrUserId: '',
      nomEmploye: '',
      type: '',
      dateDebut: '',
      dateFin: '',
      motif: ''
    }
    errors.value = {}
    search.value = ''
    filterGenre.value = ''
  }

  // ══════════════════════════════════════
  //  TYPES DE CONGÉ (référentiel)
  // ══════════════════════════════════════

  const typesConge = [
    { value: 'annuel',     label: 'Congé annuel',       icon: '🏖' },
    { value: 'maladie',    label: 'Congé maladie',      icon: '🏥' },
    { value: 'maternite',  label: 'Congé maternité',    icon: '👶' },
    { value: 'sans_solde', label: 'Congé sans solde',   icon: '📋' },
    { value: 'autre',      label: 'Autre',               icon: '📝' },
  ]

  return {
    // État
    employes,
    loadingEmployes,
    saving,
    errors,
    submitStatus,
    submitMessage,
    form,

    // Recherche
    search,
    filterGenre,
    employesFiltres,

    // Calcul
    infoJours,

    // Référentiel
    typesConge,

    // Actions
    chargerEmployes,
    chargerJoursFeries,
    selectionnerEmploye,
    deselectionnerEmploye,
    soumettre,
    resetForm
  }
}
```

---

## Étape 4 — `CongeCreateView.vue`

```vue
<template>
  <div class="conge-page">
    <div class="page-header">
      <div>
        <h1>Créer un congé</h1>
        <p class="page-subtitle">Sélectionner un employé et renseigner les informations du congé</p>
      </div>
    </div>

    <div class="conge-grid">

      <!-- ── Colonne gauche : liste employés ── -->
      <div class="card employes-card">
        <h2 class="section-title">Sélectionner un employé</h2>

        <!-- Recherche -->
        <div class="search-row">
          <input
            v-model="search"
            type="text"
            placeholder="Rechercher par nom, login, poste..."
            class="search-input"
          />
          <select v-model="filterGenre" class="genre-select">
            <option value="">Tous</option>
            <option value="man">Homme</option>
            <option value="woman">Femme</option>
          </select>
        </div>

        <p v-if="errors.dolibarrUserId" class="field-error">
          {{ errors.dolibarrUserId }}
        </p>

        <!-- Loading -->
        <div v-if="loadingEmployes" class="loading-state">
          <span class="spinner"></span> Chargement...
        </div>

        <!-- Liste -->
        <div v-else class="employes-list">
          <div
            v-for="emp in employesFiltres"
            :key="emp.id"
            class="employe-item"
            :class="{ selected: form.dolibarrUserId === emp.id }"
            @click="selectionnerEmploye(emp)"
          >
            <div class="employe-avatar">{{ emp.lastname[0] }}</div>
            <div class="employe-info">
              <span class="employe-nom">{{ emp.lastname }}</span>
              <span class="employe-sub">{{ emp.job || emp.login }}</span>
            </div>
            <span :class="emp.gender === 'woman' ? 'tag tag-femme' : 'tag tag-homme'">
              {{ emp.gender === 'woman' ? 'F' : 'H' }}
            </span>
          </div>

          <div v-if="employesFiltres.length === 0" class="empty-list">
            <span>🔍</span> Aucun employé trouvé
          </div>
        </div>
      </div>

      <!-- ── Colonne droite : formulaire ── -->
      <div class="form-col">

        <!-- Employé sélectionné -->
        <div class="card selected-card" :class="{ empty: !form.dolibarrUserId }">
          <template v-if="form.dolibarrUserId">
            <div class="selected-header">
              <div class="employe-avatar large">{{ form.nomEmploye[0] }}</div>
              <div>
                <div class="selected-nom">{{ form.nomEmploye }}</div>
                <div class="selected-sub">Employé sélectionné</div>
              </div>
              <button class="btn-ghost btn-sm" @click="deselectionnerEmploye">✕</button>
            </div>
          </template>
          <template v-else>
            <div class="empty-selected">
              👈 Sélectionnez un employé dans la liste
            </div>
          </template>
        </div>

        <!-- Formulaire congé -->
        <div class="card form-card">
          <h2 class="section-title">Informations du congé</h2>

          <!-- Type de congé -->
          <div class="field-group">
            <label>Type de congé <span class="req">*</span></label>
            <div class="type-selector">
              <div
                v-for="t in typesConge"
                :key="t.value"
                class="type-option"
                :class="{ active: form.type === t.value }"
                @click="form.type = t.value; errors.type = ''"
              >
                <span class="type-icon">{{ t.icon }}</span>
                <span class="type-label">{{ t.label }}</span>
              </div>
            </div>
            <p v-if="errors.type" class="field-error">{{ errors.type }}</p>
          </div>

          <!-- Dates -->
          <div class="dates-row">
            <div class="field-group">
              <label>Date début <span class="req">*</span></label>
              <input
                v-model="form.dateDebut"
                type="date"
                @change="errors.dateDebut = ''"
              />
              <p v-if="errors.dateDebut" class="field-error">{{ errors.dateDebut }}</p>
            </div>
            <div class="field-group">
              <label>Date fin <span class="req">*</span></label>
              <input
                v-model="form.dateFin"
                type="date"
                :min="form.dateDebut"
                @change="errors.dateFin = ''"
              />
              <p v-if="errors.dateFin" class="field-error">{{ errors.dateFin }}</p>
            </div>
          </div>

          <!-- Info jours calculés -->
          <div v-if="infoJours" class="jours-info">
            <div class="jours-stats">
              <div class="jours-stat">
                <span class="jours-val">{{ infoJours.joursTotal }}</span>
                <span class="jours-label">Total</span>
              </div>
              <div class="jours-sep">−</div>
              <div class="jours-stat">
                <span class="jours-val">{{ infoJours.joursWeekend }}</span>
                <span class="jours-label">Week-ends</span>
              </div>
              <div class="jours-sep">−</div>
              <div class="jours-stat">
                <span class="jours-val">{{ infoJours.joursFeries }}</span>
                <span class="jours-label">Fériés</span>
              </div>
              <div class="jours-sep">=</div>
              <div class="jours-stat jours-ouvres">
                <span class="jours-val">{{ infoJours.joursOuvres }}</span>
                <span class="jours-label">Jours ouvrés</span>
              </div>
            </div>

            <div
              v-if="infoJours.feriesDansPeriode.length > 0"
              class="feries-mini"
            >
              📅 Jours fériés dans la période :
              <span
                v-for="jf in infoJours.feriesDansPeriode"
                :key="jf.dateEffective"
                class="ferie-chip"
              >
                {{ jf.label }} ({{ formatDate(jf.dateEffective) }})
              </span>
            </div>
          </div>

          <!-- Motif -->
          <div class="field-group">
            <label>
              Motif
              <span v-if="form.type === 'autre'" class="req">*</span>
            </label>
            <textarea
              v-model="form.motif"
              rows="3"
              placeholder="Motif du congé..."
              @input="errors.motif = ''"
            ></textarea>
            <p v-if="errors.motif" class="field-error">{{ errors.motif }}</p>
          </div>

          <!-- Statut -->
          <div v-if="submitStatus === 'success'" class="alert alert-success">
            ✓ {{ submitMessage }}
          </div>
          <div v-if="submitStatus === 'error'" class="alert alert-error">
            ✗ {{ submitMessage }}
          </div>

          <!-- Actions -->
          <div class="form-actions">
            <button class="btn-ghost" @click="resetForm">Réinitialiser</button>
            <button
              class="btn-primary"
              @click="soumettre"
              :disabled="saving"
            >
              {{ saving ? 'Enregistrement...' : '✓ Créer le congé' }}
            </button>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useConge } from '../../composables/useConge.js'

const {
  loadingEmployes,
  saving,
  errors,
  submitStatus,
  submitMessage,
  form,
  search,
  filterGenre,
  employesFiltres,
  infoJours,
  typesConge,
  chargerEmployes,
  chargerJoursFeries,
  selectionnerEmploye,
  deselectionnerEmploye,
  soumettre,
  resetForm
} = useConge()

onMounted(async () => {
  await Promise.all([chargerEmployes(), chargerJoursFeries()])
})

function formatDate(str) {
  if (!str) return '—'
  return new Date(str + 'T00:00:00').toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short'
  })
}
</script>

<style scoped>
.conge-page { display: flex; flex-direction: column; gap: 1.5rem; }
.page-header h1 { font-size: 22px; font-weight: 700; }
.page-subtitle { color: var(--color-text-muted); font-size: 14px; margin-top: 0.2rem; }

/* Layout 2 colonnes */
.conge-grid {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 1.25rem;
  align-items: start;
}

/* Colonne employés */
.employes-card { display: flex; flex-direction: column; gap: 0.75rem; padding: 1.25rem; }
.section-title { font-size: 15px; font-weight: 600; }

.search-row { display: flex; gap: 0.5rem; }
.search-input { flex: 1; }
.genre-select { width: 100px; flex-shrink: 0; }

.employes-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-height: 480px;
  overflow-y: auto;
}

.employe-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 0.75rem;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
  border: 1px solid transparent;
}

.employe-item:hover { background: var(--color-surface-2); }
.employe-item.selected {
  background: rgba(108,99,255,0.1);
  border-color: var(--color-primary);
}

.employe-avatar {
  width: 36px; height: 36px;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.employe-avatar.large { width: 44px; height: 44px; font-size: 18px; }

.employe-info { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.employe-nom { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.employe-sub { font-size: 12px; color: var(--color-text-muted); }

.tag { display: inline-block; padding: 0.1rem 0.5rem; border-radius: 20px; font-size: 11px; font-weight: 700; }
.tag-homme { background: rgba(108,99,255,0.15); color: #a09bff; }
.tag-femme { background: rgba(233,30,140,0.15); color: #f06eb0; }

.empty-list { text-align: center; color: var(--color-text-muted); font-size: 13px; padding: 1.5rem; }

/* Colonne formulaire */
.form-col { display: flex; flex-direction: column; gap: 1.25rem; }

.selected-card { padding: 1rem 1.25rem; min-height: 72px; display: flex; align-items: center; }
.selected-card.empty { border: 2px dashed var(--color-border); }
.selected-header { display: flex; align-items: center; gap: 0.75rem; width: 100%; }
.selected-nom { font-size: 15px; font-weight: 700; }
.selected-sub { font-size: 12px; color: var(--color-text-muted); }
.empty-selected { color: var(--color-text-muted); font-size: 14px; width: 100%; text-align: center; }

.form-card { display: flex; flex-direction: column; gap: 1.1rem; }

/* Type de congé */
.type-selector { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.type-option {
  display: flex; align-items: center; gap: 0.4rem;
  padding: 0.45rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text-muted);
  transition: all 0.15s;
}
.type-option:hover { background: var(--color-surface-2); color: var(--color-text); }
.type-option.active {
  border-color: var(--color-primary);
  background: rgba(108,99,255,0.1);
  color: var(--color-primary);
  font-weight: 600;
}
.type-icon { font-size: 16px; }

/* Dates */
.dates-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }

/* Info jours */
.jours-info {
  background: var(--color-surface-2);
  border-radius: var(--radius);
  padding: 0.85rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.jours-stats {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.jours-stat { display: flex; flex-direction: column; align-items: center; gap: 0.1rem; }
.jours-val { font-size: 20px; font-weight: 700; }
.jours-label { font-size: 10px; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
.jours-ouvres .jours-val { color: var(--color-primary); }
.jours-ouvres .jours-label { color: var(--color-primary); }
.jours-sep { font-size: 18px; color: var(--color-text-muted); padding-bottom: 12px; }

.feries-mini {
  font-size: 12px;
  color: var(--color-text-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.ferie-chip {
  background: rgba(243,156,18,0.12);
  color: var(--color-warning);
  padding: 0.1rem 0.5rem;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
}

/* Champs */
.field-group { display: flex; flex-direction: column; gap: 0.35rem; }
.field-group label { font-size: 12px; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
.req { color: var(--color-danger); }
.field-error { color: var(--color-danger); font-size: 12px; margin: 0; }

textarea {
  font-family: inherit;
  font-size: 14px;
  background: var(--color-surface-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  color: var(--color-text);
  padding: 0.6rem 0.9rem;
  width: 100%;
  resize: vertical;
  transition: border-color 0.2s;
}
textarea:focus { outline: none; border-color: var(--color-primary); }

/* Alertes */
.alert { padding: 0.75rem 1rem; border-radius: var(--radius); font-size: 14px; font-weight: 500; }
.alert-success { background: rgba(46,204,113,0.12); color: var(--color-success); border: 1px solid rgba(46,204,113,0.3); }
.alert-error   { background: rgba(231,76,60,0.12);  color: var(--color-danger);  border: 1px solid rgba(231,76,60,0.3); }

.form-actions { display: flex; justify-content: flex-end; gap: 0.75rem; }
.btn-sm { padding: 0.3rem 0.7rem; font-size: 12px; }

/* Loading */
.loading-state { display: flex; align-items: center; gap: 0.5rem; color: var(--color-text-muted); font-size: 13px; padding: 1rem; }
.spinner { width: 14px; height: 14px; border: 2px solid var(--color-border); border-top-color: var(--color-primary); border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 768px) {
  .conge-grid { grid-template-columns: 1fr; }
  .dates-row  { grid-template-columns: 1fr; }
}
</style>
```

---

## Étape 5 — Route et navbar

### `router/index.js`

```js
{
  path: '/frontoffice/conge/new',
  name: 'CongeCreate',
  component: () => import('../views/frontoffice/CongeCreateView.vue')
}
```

### `AppNavBar.vue`

```html
<RouterLink to="/frontoffice/conge/new" class="nav-link">
  🏖 Créer un congé
</RouterLink>
```

---

## Récapitulatif des fichiers

| Fichier | Action |
|---|---|
| `Conge.java` | Nouveau — entité SQLite |
| `CongeRepository.java` | Nouveau — repository |
| `CongeController.java` | Nouveau — CRUD REST |
| `sqlite.service.js` | Modifier — ajouter 5 fonctions congé |
| `useConge.js` | Nouveau — composable |
| `CongeCreateView.vue` | Nouveau — vue |
| `router/index.js` | Modifier — ajouter route |
| `AppNavBar.vue` | Modifier — ajouter lien |
