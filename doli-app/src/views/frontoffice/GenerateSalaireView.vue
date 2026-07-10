<template>
    <div class="generate-page">
        <div class="page-header">
            <div>
                <h1>Génération de salaires en masse</h1>
                <p class="page-subtitle">Filtrer les salariés puis générer leurs salaires en une seule action</p>
            </div>
        </div>

        <!-- Étape 1 : Filtres -->
        <div class="card step-card">
            <div class="step-label">Étape 1 — Filtrer les salariés</div>
            <div class="filters-grid">
                <div class="field-group">
                    <label>Poste</label>
                    <select v-model="filterPoste">
                        <option value="">Tous les postes</option>
                        <option v-for="p in postes" :key="p" :value="p">{{ p }}</option>
                    </select>
                </div>
                <div class="field-group">
                    <label>Genre</label>
                    <select v-model="filterGenre">
                        <option value="">Tous</option>
                        <option value="man">Homme</option>
                        <option value="woman">Femme</option>
                    </select>
                </div>
                <div class="field-group">
                    <label>Heures min / semaine</label>
                    <input v-model.number="filterHeuresMin" type="number" min="0" placeholder="0" />
                </div>
                <div class="field-group">
                    <label>Heures max / semaine</label>
                    <input v-model.number="filterHeuresMax" type="number" min="0" placeholder="168" />
                </div>
            </div>
            <div class="filter-actions">
                <button class="btn-ghost" @click="clearFilters">✕ Réinitialiser</button>
            </div>
        </div>

        <!-- Étape 2 : Sélection salariés -->
        <div class="card step-card">
            <div class="step-label">
                Étape 2 — Sélectionner les salariés
                <span class="selection-count" v-if="selected.length > 0">
                    {{ selected.length }} sélectionné{{ selected.length > 1 ? 's' : '' }}
                </span>
            </div>

            <div v-if="loading" class="loading-state">
                <span class="spinner"></span> Chargement...
            </div>

            <template v-else>
                <div class="select-all-row">
                    <label class="check-label">
                        <input type="checkbox" :checked="allSelected" :indeterminate="someSelected && !allSelected"
                            @change="toggleAll" />
                        Tout sélectionner ({{ filtered.length }} salarié{{ filtered.length > 1 ? 's' : '' }})
                    </label>
                </div>

                <table v-if="filtered.length > 0">
                    <thead>
                        <tr>
                            <th style="width:40px"></th>
                            <th>Nom</th>
                            <th>Genre</th>
                            <th>Poste</th>
                            <th>Heures/sem.</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="emp in filtered" :key="emp.id" :class="{ selected: selected.includes(emp.id) }"
                            @click="toggleSelect(emp.id)">
                            <td>
                                <input type="checkbox" :checked="selected.includes(emp.id)"
                                    @click.stop="toggleSelect(emp.id)" />
                            </td>
                            <td class="td-bold">{{ emp.lastname }}</td>
                            <td>
                                <span :class="emp.gender === 'woman' ? 'tag tag-femme' : 'tag tag-homme'">
                                    {{ emp.gender === 'woman' ? 'Femme' : 'Homme' }}
                                </span>
                            </td>
                            <td>{{ emp.job || '—' }}</td>
                            <td>{{ parseFloat(emp.weeklyhours).toFixed(2) || '—' }} h</td>
                        </tr>
                    </tbody>
                </table>

                <div v-else class="empty-state">
                    <span class="empty-icon">🔍</span>
                    <p>Aucun salarié ne correspond aux filtres.</p>
                </div>
            </template>
        </div>

        <!-- Étape 3 : Paramètres salaire -->
        <div class="card step-card" :class="{ disabled: selected.length === 0 }">
            <div class="step-label">Étape 3 — Paramètres du salaire</div>
            <div class="params-grid">
                <div class="field-group">
                    <label>Date début <span class="req">*</span></label>
                    <input v-model="salaire.dateDebut" type="date" :disabled="selected.length === 0" />
                </div>
                <div class="field-group">
                    <label>Date fin <span class="req">*</span></label>
                    <input v-model="salaire.dateFin" type="date" :disabled="selected.length === 0" />
                </div>
                <div class="field-group">
                    <label>Montant (MGA) <span class="req">*</span></label>
                    <input v-model.number="salaire.montant" type="number" min="0" placeholder="1500000"
                        :disabled="selected.length === 0" />
                    <span v-if="salaire.montant" class="field-hint">
                        = {{ formatAmount(salaire.montant) }}
                    </span>
                </div>
            </div>

            <div v-if="formError" class="alert alert-error">{{ formError }}</div>

            <!-- Résumé avant génération -->
            <div v-if="selected.length > 0 && salaire.montant" class="summary">
                <span class="summary-icon">📊</span>
                <span>
                    Génération de <strong>{{ selected.length }}</strong> salaire{{ selected.length > 1 ? 's' : '' }}
                    de <strong>{{ formatAmount(salaire.montant) }}</strong> chacun
                    — Total : <strong>{{ formatAmount(salaire.montant * selected.length) }}</strong>
                </span>
            </div>

            <div class="generate-action">
                <button class="btn-primary btn-generate" @click="handleGenerate"
                    :disabled="selected.length === 0 || generating">
                    {{ generating ? 'Génération en cours...' : `⚡ Générer ${selected.length} salaire${selected.length >
                    1 ? 's'
                    : ''}` }}
                </button>
            </div>
        </div>

        <!-- Résultats -->
        <div v-if="results.length > 0" class="card step-card">
            <div class="step-label">Résultats</div>
            <div class="results-list">
                <div v-for="(r, i) in results" :key="i" :class="['result-item', r.ok ? 'result-ok' : 'result-error']">
                    {{ r.message }}
                </div>
            </div>
            <div class="results-summary">
                <span class="badge badge-success">✓ {{results.filter(r => r.ok).length}} réussi(s)</span>
                <span v-if="results.filter(r => !r.ok).length > 0" class="badge badge-error">
                    ✗ {{results.filter(r => !r.ok).length}} échoué(s)
                </span>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { getEmployes, createSalaire } from '../../services/dolibarr.service.js'

const employes = ref([])
const loading = ref(false)
const generating = ref(false)
const formError = ref('')
const results = ref([])

// Filtres
const filterPoste = ref('')
const filterGenre = ref('')
const filterHeuresMin = ref(null)
const filterHeuresMax = ref(null)

// Sélection
const selected = ref([])

// Paramètres salaire
const salaire = ref({
    dateDebut: '',
    dateFin: '',
    montant: null
})

onMounted(async () => {
    loading.value = true
    try {
        const all = await getEmployes()
        employes.value = all.filter(u => String(u.id) !== '1')
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
})

// Postes uniques pour le select
const postes = computed(() => {
    const set = new Set(employes.value.map(e => e.job).filter(Boolean))
    return [...set].sort()
})

// Employés filtrés
const filtered = computed(() => {
    return employes.value.filter(emp => {
        if (filterPoste.value && emp.job !== filterPoste.value) return false
        if (filterGenre.value && emp.gender !== filterGenre.value) return false
        const h = parseFloat(emp.weeklyhours).toFixed(2) || 0
        if (filterHeuresMin.value !== null && filterHeuresMin.value !== '' && h < filterHeuresMin.value) return false
        if (filterHeuresMax.value !== null && filterHeuresMax.value !== '' && h > filterHeuresMax.value) return false
        return true
    })
})

// Quand les filtres changent, réinitialiser la sélection
watch(filtered, () => {
    selected.value = selected.value.filter(id =>
        filtered.value.some(e => e.id === id)
    )
})

const allSelected = computed(() =>
    filtered.value.length > 0 && filtered.value.every(e => selected.value.includes(e.id))
)

const someSelected = computed(() =>
    filtered.value.some(e => selected.value.includes(e.id))
)

function toggleAll() {
    if (allSelected.value) {
        selected.value = []
    } else {
        selected.value = filtered.value.map(e => e.id)
    }
}

function toggleSelect(id) {
    const idx = selected.value.indexOf(id)
    if (idx === -1) selected.value.push(id)
    else selected.value.splice(idx, 1)
}

function clearFilters() {
    filterPoste.value = ''
    filterGenre.value = ''
    filterHeuresMin.value = null
    filterHeuresMax.value = null
}

function toTimestamp(dateStr) {
    if (!dateStr) return null
    return Math.floor(new Date(dateStr + 'T00:00:00').getTime() / 1000)
}

async function handleGenerate() {
    formError.value = ''
    results.value = []

    if (!salaire.value.dateDebut) { formError.value = 'La date début est requise.'; return }
    if (!salaire.value.dateFin) { formError.value = 'La date fin est requise.'; return }
    if (!salaire.value.montant || salaire.value.montant <= 0) { formError.value = 'Le montant doit être supérieur à 0.'; return }
    if (salaire.value.dateDebut > salaire.value.dateFin) { formError.value = 'La date début doit être avant la date fin.'; return }

    generating.value = true

    const selectedEmployes = employes.value.filter(e => selected.value.includes(e.id))

    for (const emp of selectedEmployes) {
        try {
            const payload = {
                fk_user: emp.id,
                label: `Salaire ${emp.lastname} — ${salaire.value.dateDebut} / ${salaire.value.dateFin}`,
                datesp: toTimestamp(salaire.value.dateDebut),
                dateep: toTimestamp(salaire.value.dateFin),
                amount: salaire.value.montant,
                paye: 0,
                entity: 1
            }
            const id = await createSalaire(payload)
            results.value.push({
                ok: true,
                message: `✓ ${emp.lastname} (${emp.job || '—'}) — Salaire créé (id: ${id})`
            })
        } catch (e) {
            results.value.push({
                ok: false,
                message: `✗ ${emp.lastname} : ${e.message}`
            })
        }
    }

    generating.value = false
    selected.value = []
}

function formatAmount(val) {
    return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 0 }).format(val || 0) + ' MGA'
}
</script>

<style scoped>
.generate-page {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.page-header h1 {
    font-size: 22px;
    font-weight: 700;
}

.page-subtitle {
    color: var(--color-text-muted);
    font-size: 14px;
    margin-top: 0.2rem;
}

.step-card {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.step-card.disabled {
    opacity: 0.5;
    pointer-events: none;
}

.step-label {
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-primary);
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.selection-count {
    background: var(--color-primary);
    color: #fff;
    border-radius: 20px;
    padding: 0.1rem 0.6rem;
    font-size: 11px;
    font-weight: 700;
}

.filters-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
}

.params-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 1rem;
}

.field-group {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.field-group label {
    font-size: 12px;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.field-hint {
    font-size: 12px;
    color: var(--color-text-muted);
}

.req {
    color: var(--color-danger);
}

.filter-actions {
    display: flex;
    justify-content: flex-end;
}

.select-all-row {
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--color-border);
}

.check-label {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 13px;
    cursor: pointer;
}

.check-label input[type="checkbox"] {
    width: 15px;
    height: 15px;
    accent-color: var(--color-primary);
}

th {
    font-size: 12px;
    padding: 0.8rem 1rem;
}

td {
    padding: 0.75rem 1rem;
    font-size: 14px;
    cursor: pointer;
}

tr.selected td {
    background: rgba(108, 99, 255, 0.08);
}

tr:hover td {
    background: var(--color-surface-2);
}

.td-bold {
    font-weight: 600;
}

.tag {
    display: inline-block;
    padding: 0.15rem 0.65rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
}

.tag-homme {
    background: rgba(108, 99, 255, 0.15);
    color: #a09bff;
}

.tag-femme {
    background: rgba(233, 30, 140, 0.15);
    color: #f06eb0;
}

.summary {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    background: rgba(108, 99, 255, 0.08);
    border: 1px solid rgba(108, 99, 255, 0.2);
    border-radius: var(--radius);
    padding: 0.85rem 1rem;
    font-size: 14px;
}

.summary-icon {
    font-size: 18px;
}

.generate-action {
    display: flex;
    justify-content: flex-end;
}

.btn-generate {
    padding: 0.75rem 2rem;
    font-size: 15px;
    font-weight: 700;
}

.btn-generate:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.results-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.result-item {
    padding: 0.5rem 0.75rem;
    border-radius: 6px;
    font-size: 13px;
}

.result-ok {
    background: rgba(46, 204, 113, 0.1);
    color: var(--color-success);
}

.result-error {
    background: rgba(231, 76, 60, 0.1);
    color: var(--color-danger);
}

.results-summary {
    display: flex;
    gap: 0.75rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-border);
}

.badge {
    display: inline-block;
    padding: 0.2rem 0.75rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
}

.badge-success {
    background: rgba(46, 204, 113, 0.15);
    color: var(--color-success);
}

.badge-error {
    background: rgba(231, 76, 60, 0.15);
    color: var(--color-danger);
}

.alert {
    padding: 0.75rem 1rem;
    border-radius: var(--radius);
    font-size: 14px;
}

.alert-error {
    background: rgba(231, 76, 60, 0.12);
    color: var(--color-danger);
    border: 1px solid rgba(231, 76, 60, 0.3);
}

.loading-state {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--color-text-muted);
    padding: 1.5rem;
}

.spinner {
    width: 16px;
    height: 16px;
    border: 2px solid var(--color-border);
    border-top-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    display: inline-block;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

.empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    padding: 2rem;
    color: var(--color-text-muted);
}

.empty-icon {
    font-size: 28px;
}

@media (max-width: 768px) {
    .filters-grid {
        grid-template-columns: 1fr 1fr;
    }

    .params-grid {
        grid-template-columns: 1fr;
    }
}
</style>