<template>
  <div class="jf-page">
    <div class="page-header">
      <div>
        <h1>Jours fériés</h1>
        <p class="page-subtitle">Gérer les jours fériés stockés localement</p>
      </div>
      <button class="btn-primary" @click="openForm()">＋ Ajouter</button>
    </div>

    <!-- Formulaire ajout / édition -->
    <div v-if="showForm" class="card form-card">
      <h2 class="form-title">{{ editing ? 'Modifier' : 'Nouveau jour férié' }}</h2>
      <div class="form-grid">
        <div class="field-group">
          <label>Libellé <span class="req">*</span></label>
          <input v-model="form.label" type="text" placeholder="Ex: Fête de l'Indépendance" />
        </div>
        <div class="field-group">
          <label>Date <span class="req">*</span></label>
          <input v-model="form.date" type="date" />
        </div>
        <div class="field-group field-check">
          <label class="check-label">
            <input v-model="form.recurrent" type="checkbox" />
            Récurrent chaque année
          </label>
        </div>
      </div>
      <div v-if="formError" class="alert alert-error">{{ formError }}</div>
      <div class="form-actions">
        <button class="btn-ghost" @click="closeForm">Annuler</button>
        <button class="btn-primary" @click="handleSubmit" :disabled="saving">
          {{ saving ? 'Enregistrement...' : (editing ? 'Mettre à jour' : 'Enregistrer') }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="loading-state">
      <span class="spinner"></span> Chargement...
    </div>

    <!-- Table -->
    <div v-else class="card table-card">
      <table v-if="joursFeries.length > 0">
        <thead>
          <tr>
            <th>Libellé</th>
            <th>Date</th>
            <th>Récurrent</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="jf in joursFeries" :key="jf.id">
            <td class="td-bold">{{ jf.label }}</td>
            <td>{{ formatDate(jf.date) }}</td>
            <td>
              <span :class="jf.recurrent ? 'badge badge-yes' : 'badge badge-no'">
                {{ jf.recurrent ? '✓ Oui' : '✗ Non' }}
              </span>
            </td>
            <td class="td-actions">
              <button class="btn-ghost btn-sm" @click="openForm(jf)">✏ Modifier</button>
              <button class="btn-danger btn-sm" @click="handleDelete(jf.id)">🗑 Supprimer</button>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-else class="empty-state">
        <span class="empty-icon">📅</span>
        <p>Aucun jour férié enregistré.</p>
        <button class="btn-primary" @click="openForm()">Ajouter le premier</button>
      </div>
    </div>

    <!-- Confirmation suppression -->
    <Teleport to="body">
      <div v-if="confirmDeleteId" class="modal-overlay" @click.self="confirmDeleteId = null">
        <div class="modal-box">
          <h2>Confirmer la suppression</h2>
          <p>Cette action est irréversible.</p>
          <div class="modal-footer">
            <button class="btn-ghost" @click="confirmDeleteId = null">Annuler</button>
            <button class="btn-danger" @click="confirmDelete">Supprimer</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import {
  getJoursFeries,
  createJourFerie,
  updateJourFerie,
  deleteJourFerie
} from '../../services/sqlite.service.js'

const joursFeries = ref([])
const loading = ref(false)
const saving = ref(false)
const showForm = ref(false)
const editing = ref(null) // null = création, sinon id
const confirmDeleteId = ref(null)
const formError = ref('')

const form = ref({ label: '', date: '', recurrent: false })

onMounted(fetchAll)

async function fetchAll() {
  loading.value = true
  try {
    joursFeries.value = await getJoursFeries()
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

function openForm(jf = null) {
  formError.value = ''
  if (jf) {
    editing.value = jf.id
    form.value = { label: jf.label, date: jf.date, recurrent: jf.recurrent }
  } else {
    editing.value = null
    form.value = { label: '', date: '', recurrent: false }
  }
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editing.value = null
  formError.value = ''
}

async function handleSubmit() {
  formError.value = ''
  if (!form.value.label.trim()) { formError.value = 'Le libellé est requis.'; return }
  if (!form.value.date) { formError.value = 'La date est requise.'; return }

  saving.value = true
  try {
    if (editing.value) {
      await updateJourFerie(editing.value, form.value)
    } else {
      await createJourFerie(form.value)
    }
    closeForm()
    await fetchAll()
  } catch (e) {
    formError.value = `Erreur : ${e.message}`
  } finally {
    saving.value = false
  }
}

function handleDelete(id) {
  confirmDeleteId.value = id
}

async function confirmDelete() {
  try {
    await deleteJourFerie(confirmDeleteId.value)
    confirmDeleteId.value = null
    await fetchAll()
  } catch (e) {
    console.error(e)
  }
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d + 'T00:00:00').toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric'
  })
}
</script>

<style scoped>
.jf-page { display: flex; flex-direction: column; gap: 1.5rem; }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; }
.page-header h1 { font-size: 22px; font-weight: 700; }
.page-subtitle { color: var(--color-text-muted); font-size: 14px; margin-top: 0.2rem; }

.form-card { display: flex; flex-direction: column; gap: 1rem; border: 1px solid var(--color-primary); }
.form-title { font-size: 15px; font-weight: 600; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr auto; gap: 1rem; align-items: end; }
.field-group { display: flex; flex-direction: column; gap: 0.35rem; }
.field-group label { font-size: 12px; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
.field-check { justify-content: flex-end; padding-bottom: 0.5rem; }
.check-label { display: flex; align-items: center; gap: 0.5rem; font-size: 14px; cursor: pointer; color: var(--color-text); }
.check-label input[type="checkbox"] { width: 16px; height: 16px; accent-color: var(--color-primary); }
.req { color: var(--color-danger); }
.form-actions { display: flex; justify-content: flex-end; gap: 0.75rem; }

.loading-state { display: flex; align-items: center; gap: 0.75rem; color: var(--color-text-muted); padding: 2rem; }
.spinner { width: 16px; height: 16px; border: 2px solid var(--color-border); border-top-color: var(--color-primary); border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }

.table-card { overflow-x: auto; padding: 0; }
th { font-size: 12px; padding: 0.9rem 1rem; }
td { padding: 0.8rem 1rem; font-size: 14px; }
.td-bold { font-weight: 600; }
.td-actions { display: flex; gap: 0.5rem; }

.badge { display: inline-block; padding: 0.15rem 0.65rem; border-radius: 20px; font-size: 12px; font-weight: 600; }
.badge-yes { background: rgba(46,204,113,0.15); color: var(--color-success); }
.badge-no  { background: rgba(139,143,168,0.15); color: var(--color-text-muted); }

.btn-sm { padding: 0.3rem 0.7rem; font-size: 12px; }

.alert { padding: 0.75rem 1rem; border-radius: var(--radius); font-size: 14px; }
.alert-error { background: rgba(231,76,60,0.12); color: var(--color-danger); border: 1px solid rgba(231,76,60,0.3); }

.empty-state { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 3rem; color: var(--color-text-muted); }
.empty-icon { font-size: 32px; }

/* Modal */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(4px); }
.modal-box { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 14px; padding: 2rem; max-width: 380px; width: 100%; display: flex; flex-direction: column; gap: 1rem; }
.modal-box h2 { font-size: 17px; font-weight: 700; }
.modal-box p { font-size: 14px; color: var(--color-text-muted); }
.modal-footer { display: flex; justify-content: flex-end; gap: 0.75rem; }

@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>