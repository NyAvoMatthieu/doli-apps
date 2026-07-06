<template>
  <div class="form-page">
    <div class="page-header">
      <RouterLink to="/frontoffice/salaries" class="btn-ghost btn-back">← Retour</RouterLink>
      <div>
        <h1>Nouveau salaire</h1>
        <p class="page-subtitle">Sélectionner un salarié et renseigner les informations</p>
      </div>
    </div>

    <div class="form-grid">

      <!-- ── Sélection salarié ── -->
      <div class="card form-section">
        <h2 class="section-title">Sélectionner un salarié</h2>

        <input
          v-model="search"
          type="text"
          placeholder="Rechercher par nom, poste..."
          class="search-input"
        />

        <div v-if="loadingEmployes" class="loading-state">
          <span class="spinner"></span> Chargement...
        </div>

        <div v-else class="employes-list">
          <div
            v-for="emp in employesFiltres"
            :key="emp.id"
            class="employe-item"
            :class="{ selected: form.fk_user === emp.id }"
            @click="selectionner(emp)"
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
            🔍 Aucun salarié trouvé
          </div>
        </div>

        <p v-if="errors.fk_user" class="field-error">{{ errors.fk_user }}</p>

        <!-- Salarié sélectionné -->
        <div v-if="form.fk_user" class="selected-banner">
          <div class="employe-avatar">{{ form.nomEmploye[0] }}</div>
          <div class="employe-info">
            <span class="employe-nom">{{ form.nomEmploye }}</span>
            <span class="employe-sub">Sélectionné</span>
          </div>
          <button class="btn-ghost btn-sm" @click="deselectionner">✕</button>
        </div>

        <!-- Paramètres salaire -->
        <div class="field-group">
          <label>Date début <span class="req">*</span></label>
          <input v-model="form.dateDebut" type="date" />
          <span v-if="errors.dateDebut" class="field-error">{{ errors.dateDebut }}</span>
        </div>

        <div class="field-group">
          <label>Date fin <span class="req">*</span></label>
          <input v-model="form.dateFin" type="date" :min="form.dateDebut" />
          <span v-if="errors.dateFin" class="field-error">{{ errors.dateFin }}</span>
        </div>

        <div class="field-group">
          <label>Montant brut (MGA) <span class="req">*</span></label>
          <input v-model.number="form.montant" type="number" min="0" placeholder="1500000" />
          <span v-if="errors.montant" class="field-error">{{ errors.montant }}</span>
          <span v-if="form.montant" class="field-hint">= {{ formatAmount(form.montant) }}</span>
        </div>
      </div>

      <!-- ── Paiements ── -->
      <div class="card form-section">
        <div class="section-header-row">
          <h2 class="section-title">Paiements partiels</h2>
          <button class="btn-ghost btn-sm" @click="addPaiement">＋ Ajouter un paiement</button>
        </div>

        <div v-if="form.paiements.length === 0" class="no-paiements">
          Aucun paiement enregistré. Cliquez sur "Ajouter un paiement" pour commencer.
        </div>

        <div v-for="(p, i) in form.paiements" :key="i" class="paiement-row">
          <div class="paiement-num">#{{ i + 1 }}</div>
          <div class="field-group flex-1">
            <label>Montant (MGA)</label>
            <input v-model.number="p.montant" type="number" min="0" placeholder="500000" />
          </div>
          <div class="field-group flex-1">
            <label>Date de règlement</label>
            <input v-model="p.date_reglement" type="date" />
          </div>
          <button class="btn-remove" @click="removePaiement(i)" title="Supprimer">✕</button>
        </div>

        <!-- Totaux -->
        <div v-if="form.paiements.length > 0" class="totaux">
          <div class="totaux-row">
            <span>Total payé</span>
            <span :class="totalPaye > form.montant ? 'amount-over' : 'amount-ok'">
              {{ formatAmount(totalPaye) }}
            </span>
          </div>
          <div class="totaux-row">
            <span>Montant brut</span>
            <span>{{ formatAmount(form.montant || 0) }}</span>
          </div>
          <div class="totaux-row totaux-reste">
            <span>Reste à payer</span>
            <span :class="reste < 0 ? 'amount-over' : reste === 0 ? 'amount-ok' : ''">
              {{ formatAmount(reste) }}
            </span>
          </div>
          <div v-if="totalPaye > form.montant" class="totaux-warning">
            ⚠️ Le total des paiements dépasse le montant brut.
          </div>
        </div>
      </div>
    </div>

    <!-- Submit -->
    <div class="form-footer">
      <div v-if="submitStatus === 'success'" class="alert alert-success">
        ✓ Salaire enregistré avec succès.
      </div>
      <div v-if="submitStatus === 'error'" class="alert alert-error">
        ✗ {{ submitError }}
      </div>
      <div class="footer-actions">
        <RouterLink to="/frontoffice/salaries" class="btn-ghost">Annuler</RouterLink>
        <button
          class="btn-primary btn-submit"
          @click="handleSubmit"
          :disabled="submitStatus === 'loading'"
        >
          {{ submitStatus === 'loading' ? 'Enregistrement...' : '✓ Enregistrer' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getEmployes, createSalaire, createPaiement } from '../../services/dolibarr.service.js'

const router = useRouter()

// ── Employés ──
const employes = ref([])
const loadingEmployes = ref(false)
const search = ref('')

const employesFiltres = computed(() => {
  const q = search.value.toLowerCase()
  return employes.value.filter(e =>
    (e.lastname || '').toLowerCase().includes(q) ||
    (e.job || '').toLowerCase().includes(q) ||
    (e.login || '').toLowerCase().includes(q)
  )
})

onMounted(async () => {
  loadingEmployes.value = true
  try {
    const all = await getEmployes()
    employes.value = all.filter(u => String(u.id) !== '1')
  } catch (e) {
    console.error(e)
  } finally {
    loadingEmployes.value = false
  }
})

// ── Formulaire ──
const form = ref({
  fk_user: null,
  nomEmploye: '',
  dateDebut: '',
  dateFin: '',
  montant: null,
  paiements: []
})

const errors = ref({})
const submitStatus = ref('idle')
const submitError = ref('')

function selectionner(emp) {
  form.value.fk_user = emp.id
  form.value.nomEmploye = emp.lastname
  errors.value.fk_user = ''
}

function deselectionner() {
  form.value.fk_user = null
  form.value.nomEmploye = ''
}

function addPaiement() {
  form.value.paiements.push({ montant: null, date_reglement: '' })
}

function removePaiement(i) {
  form.value.paiements.splice(i, 1)
}

const totalPaye = computed(() =>
  form.value.paiements.reduce((sum, p) => sum + (Number(p.montant) || 0), 0)
)

const reste = computed(() => (form.value.montant || 0) - totalPaye.value)

function toTimestamp(dateStr) {
  if (!dateStr) return null
  return Math.floor(new Date(dateStr + 'T00:00:00').getTime() / 1000)
}

function validate() {
  const e = {}
  if (!form.value.fk_user)  e.fk_user  = 'Veuillez sélectionner un salarié.'
  if (!form.value.dateDebut) e.dateDebut = 'La date début est requise.'
  if (!form.value.dateFin)   e.dateFin   = 'La date fin est requise.'
  if (form.value.dateDebut && form.value.dateFin && form.value.dateFin < form.value.dateDebut)
    e.dateFin = 'La date fin doit être après la date début.'
  if (!form.value.montant || form.value.montant <= 0)
    e.montant = 'Le montant doit être supérieur à 0.'
  errors.value = e
  return Object.keys(e).length === 0
}

async function handleSubmit() {
  if (!validate()) return
  submitStatus.value = 'loading'
  submitError.value = ''
  try {
    const salaireId = await createSalaire({
      fk_user: form.value.fk_user,
      label: `Salaire ${form.value.nomEmploye} — ${form.value.dateDebut} / ${form.value.dateFin}`,
      datesp: toTimestamp(form.value.dateDebut),
      dateep: toTimestamp(form.value.dateFin),
      amount: form.value.montant,
      paye: 0,
      entity: 1
    })

    // Créer les paiements partiels
    for (const p of form.value.paiements) {
      if (p.montant && p.montant > 0) {
        await createPaiement(salaireId, {
          date: toTimestamp(p.date_reglement),
          amount: p.montant
        })
      }
    }

    submitStatus.value = 'success'
    setTimeout(() => router.push({ name: 'SalariesList' }), 1200)
  } catch (e) {
    submitStatus.value = 'error'
    submitError.value = e.message
  }
}

function formatAmount(val) {
  if (!val && val !== 0) return '—'
  return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 0 }).format(val) + ' MGA'
}
</script>

<style scoped>
.form-page { display: flex; flex-direction: column; gap: 1.5rem; }
.page-header { display: flex; align-items: flex-start; gap: 1rem; }
.btn-back { font-size: 13px; margin-top: 4px; }
.page-header h1 { font-size: 22px; font-weight: 700; }
.page-subtitle { color: var(--color-text-muted); font-size: 14px; margin-top: 0.2rem; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; align-items: start; }
.form-section { display: flex; flex-direction: column; gap: 1rem; }
.section-title { font-size: 15px; font-weight: 600; }
.section-header-row { display: flex; align-items: center; justify-content: space-between; }

.search-input { width: 100%; }

/* Liste employés */
.employes-list {
  display: flex; flex-direction: column; gap: 0.35rem;
  max-height: 260px; overflow-y: auto;
}

.employe-item {
  display: flex; align-items: center; gap: 0.75rem;
  padding: 0.6rem 0.75rem; border-radius: 8px;
  cursor: pointer; transition: background 0.15s;
  border: 1px solid transparent;
}
.employe-item:hover { background: var(--color-surface-2); }
.employe-item.selected { background: rgba(108,99,255,0.1); border-color: var(--color-primary); }

.employe-avatar {
  width: 34px; height: 34px; border-radius: 50%;
  background: var(--color-primary); color: #fff;
  font-size: 14px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}

.employe-info { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.employe-nom { font-size: 14px; font-weight: 600; }
.employe-sub { font-size: 12px; color: var(--color-text-muted); }

.tag { display: inline-block; padding: 0.1rem 0.5rem; border-radius: 20px; font-size: 11px; font-weight: 700; }
.tag-homme { background: rgba(108,99,255,0.15); color: #a09bff; }
.tag-femme { background: rgba(233,30,140,0.15); color: #f06eb0; }

.empty-list { text-align: center; color: var(--color-text-muted); font-size: 13px; padding: 1rem; }

/* Salarié sélectionné */
.selected-banner {
  display: flex; align-items: center; gap: 0.75rem;
  padding: 0.75rem; border-radius: var(--radius);
  background: rgba(46,204,113,0.08);
  border: 1px solid rgba(46,204,113,0.3);
}

/* Champs */
.field-group { display: flex; flex-direction: column; gap: 0.3rem; }
.field-group label { font-size: 12px; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
.req { color: var(--color-danger); }
.field-error { color: var(--color-danger); font-size: 12px; }
.field-hint { color: var(--color-text-muted); font-size: 12px; }

/* Paiements */
.no-paiements { color: var(--color-text-muted); font-size: 13px; text-align: center; padding: 1.5rem; border: 2px dashed var(--color-border); border-radius: var(--radius); }
.paiement-row { display: flex; align-items: flex-end; gap: 0.75rem; padding: 0.75rem; background: var(--color-surface-2); border-radius: var(--radius); }
.paiement-num { font-size: 12px; font-weight: 700; color: var(--color-text-muted); min-width: 24px; padding-bottom: 0.5rem; }
.flex-1 { flex: 1; }
.btn-remove { background: transparent; color: var(--color-text-muted); font-size: 14px; padding: 0.5rem; border-radius: 6px; margin-bottom: 2px; }
.btn-remove:hover { background: rgba(231,76,60,0.12); color: var(--color-danger); }

/* Totaux */
.totaux { border-top: 1px solid var(--color-border); padding-top: 1rem; display: flex; flex-direction: column; gap: 0.4rem; }
.totaux-row { display: flex; justify-content: space-between; font-size: 13px; color: var(--color-text-muted); }
.totaux-reste { font-weight: 700; font-size: 14px; color: var(--color-text); border-top: 1px solid var(--color-border); padding-top: 0.4rem; margin-top: 0.2rem; }
.amount-ok { color: var(--color-success); }
.amount-over { color: var(--color-danger); }
.totaux-warning { font-size: 12px; color: var(--color-warning); background: rgba(243,156,18,0.1); padding: 0.4rem 0.6rem; border-radius: 6px; }

/* Footer */
.form-footer { display: flex; flex-direction: column; gap: 0.75rem; }
.alert { padding: 0.75rem 1rem; border-radius: var(--radius); font-size: 14px; font-weight: 500; }
.alert-success { background: rgba(46,204,113,0.12); color: var(--color-success); border: 1px solid rgba(46,204,113,0.3); }
.alert-error   { background: rgba(231,76,60,0.12);  color: var(--color-danger);  border: 1px solid rgba(231,76,60,0.3); }
.footer-actions { display: flex; justify-content: flex-end; gap: 0.75rem; }
.btn-submit { padding: 0.7rem 2rem; font-size: 15px; font-weight: 600; }
.btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sm { padding: 0.35rem 0.8rem; font-size: 12px; }

/* Loading */
.loading-state { display: flex; align-items: center; gap: 0.5rem; color: var(--color-text-muted); font-size: 13px; }
.spinner { width: 14px; height: 14px; border: 2px solid var(--color-border); border-top-color: var(--color-primary); border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>  