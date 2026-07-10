<template>
    <div class="generate-page">
        <div class="page-header">
            <div>
                <h1>Génération de paiements des salaires par mois</h1>
                <p class="page-subtitle">Génère automatiquement les paiements pour les salaires du mois</p>
            </div>
        </div>

        <!-- Étape 3 : Paramètres -->
        <div class="card step-card">
            <div class="step-label">Paramètres</div>
            <div class="params-grid">
                <div class="field-group">
                    <label>Mois <span class="req">*</span></label>
                    <select v-model.number="salaire.mois">
                        <option value="1">Janvier</option>
                        <option value="2">Février</option>
                        <option value="3">Mars</option>
                        <option value="4">Avril</option>
                        <option value="5">Mai</option>
                        <option value="6">Juin</option>
                        <option value="7">Juillet</option>
                        <option value="8">Août</option>
                        <option value="9">Septembre</option>
                        <option value="10">Octobre</option>
                        <option value="11">Novembre</option>
                        <option value="12">Décembre</option>
                    </select>
                </div>
                <div class="field-group">
                    <label>Année <span class="req">*</span></label>
                    <input v-model.number="salaire.annee" type="number" min="2000" max="2100" placeholder="2026" />
                </div>
                <div class="field-group">
                    <label>Montant <span class="req">*</span></label>
                    <input v-model.number="salaire.montant" type="number" min="0" placeholder="50000" />
                </div>
                <div class="field-group">
                    <label>Poste prioritaire</label>
                    <select v-model="PostePrioritaire">
                        <!-- <option value="">Tous les postes</option> -->
                        <option v-for="p in postes" :key="p" :value="p">{{ p }}</option>
                    </select>
                </div>
            </div>

            <div v-if="formError" class="alert alert-error">{{ formError }}</div>

            <!-- Bouton Paiement -->
            <div class="generate-action">
                <button class="btn-primary btn-analyze" @click="handleAnalyse" :disabled="analysing">
                    {{ analysing ? 'Paiement en cours...' : 'Effectuer paiement' }}
                </button>
            </div>
        </div>

        <!-- Récap par employé : dû / déjà payé / payé par cette génération / reste -->
        <div v-if="resumeParEmploye.length > 0" class="card step-card">
            <div class="step-label">
                Récapitulatif par employé
                <span class="selection-count" v-if="budgetRestant !== null">
                    Reste non affecté : {{ formatAmount(budgetRestant) }}
                </span>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Employé</th>
                        <th>Poste</th>
                        <th>Montant dû</th>
                        <th>Déjà payé</th>
                        <th>Payé (génération)</th>
                        <th>Reste à payer</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="r in resumeParEmploye" :key="r.empId">
                        <td class="td-bold">{{ r.nom }}</td>
                        <td>{{ r.poste || '—' }}</td>
                        <td class="td-amount">{{ formatAmount(r.montantDu) }}</td>
                        <td class="td-amount">{{ formatAmount(r.dejaPaye) }}</td>
                        <td class="td-amount td-bold">{{ formatAmount(r.payeGeneration) }}</td>
                        <td class="td-amount" :class="{ 'td-muted': r.reste <= 0 }">
                            {{ r.reste > 0 ? formatAmount(r.reste) : 'Soldé' }}
                        </td>
                    </tr>
                </tbody>
                <tfoot>
                    <tr class="total-row">
                        <td colspan="2"><strong>Total</strong></td>
                        <td class="td-amount"><strong>{{ formatAmount(resumeParEmploye.reduce((s, r) => s + r.montantDu, 0)) }}</strong></td>
                        <td class="td-amount"><strong>{{ formatAmount(resumeParEmploye.reduce((s, r) => s + r.dejaPaye, 0)) }}</strong></td>
                        <td class="td-amount"><strong>{{ formatAmount(resumeParEmploye.reduce((s, r) => s + r.payeGeneration, 0)) }}</strong></td>
                        <td class="td-amount"><strong>{{ formatAmount(resumeParEmploye.reduce((s, r) => s + r.reste, 0)) }}</strong></td>
                    </tr>
                </tfoot>
            </table>
        </div>

        <!-- Détail des paiements effectués (succès/échec, salaire par salaire) -->
        <!-- <div v-if="results.length > 0" class="card step-card">
            <div class="step-label">Détail des paiements</div>
            <div class="results-list">
                <div v-for="(r, i) in results" :key="i"
                    :class="['result-item', r.ok ? 'result-ok' : 'result-error']">
                    {{ r.message }}
                </div>
            </div>
            <div class="results-summary">
                <span class="badge badge-success">✓ {{ results.filter(r => r.ok).length }} paiement(s) effectué(s)</span>
                <span v-if="results.filter(r => !r.ok).length > 0" class="badge badge-error">
                    ✗ {{ results.filter(r => !r.ok).length }} échoué(s)
                </span>
            </div>
        </div> -->

    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
    getEmployes,
    getAllSalaires,
    getPaymentsBySalaire, // GET /salaries/payments?limit=500 puis filtre par fk_salary
    createPaiement        // POST /salaries/{id}/payments — attend { date, amount }
} from '../../services/dolibarr.service.js'
import { useGenerateSalaire } from '../../composables/useGenerateSalaire.js'

const employes = ref([])
const loading = ref(false)
const analysing = ref(false)
const generating = ref(false)
const formError = ref('')
const results = ref([])       // détail de chaque paiement effectué (succès/échec)
const budgetRestant = ref(null) // ce qu'il reste du montant après la génération
const resumeParEmploye = ref([]) // tableau récap : montant dû / déjà payé / payé par la génération / reste, par employé
const apercu = ref([])  // liste des lignes d'aperçu

// Filtres
const filterPoste = ref('')
const filterGenre = ref('')
const filterHeuresMin = ref(null)
const filterHeuresMax = ref(null)
const PostePrioritaire = ref('')

// Sélection
const selected = ref([])

// Paramètres
const salaire = ref({
    mois: new Date().getMonth() + 1,
    annee: new Date().getFullYear(),
    montant: 0,
    pourcentage: 0
})

const { chargerJoursFeries, joursFeriesBD, getJoursFeriesDansPeriode, calculerJoursOuvres } = useGenerateSalaire()

onMounted(async () => {
    loading.value = true
    try {
        const all = await getEmployes()
        employes.value = all.filter(u => String(u.id) !== '1')
        await chargerJoursFeries()
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
})

// ── Filtres / sélection ──

const postes = computed(() => {
    const set = new Set(employes.value.map(e => e.job).filter(Boolean))
    return [...set].sort()
})

const filtered = computed(() => {
    return employes.value.filter(emp => {
        if (filterPoste.value && emp.job !== filterPoste.value) return false
        if (filterGenre.value && emp.gender !== filterGenre.value) return false
        const h = parseFloat(emp.weeklyhours) || 0
        if (filterHeuresMin.value !== null && filterHeuresMin.value !== '' && h < filterHeuresMin.value) return false
        if (filterHeuresMax.value !== null && filterHeuresMax.value !== '' && h > filterHeuresMax.value) return false
        return true
    })
})

watch(filtered, () => {
    selected.value = selected.value.filter(id => filtered.value.some(e => e.id === id))
    apercu.value = []
})

const allSelected = computed(() =>
    filtered.value.length > 0 && filtered.value.every(e => selected.value.includes(e.id))
)
const someSelected = computed(() =>
    filtered.value.some(e => selected.value.includes(e.id))
)

function toggleAll() {
    if (allSelected.value) selected.value = []
    else selected.value = filtered.value.map(e => e.id)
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

// ── Aperçu uniquement les intervalles à générer ──
const apercuAGenerer = computed(() => apercu.value.filter(r => !r.couvert))

// ── Utilitaires date (en conservant tes fonctions + format ISO corrigé) ──

function estBissextile(annee) {
    return annee % 4 === 0 && (annee % 100 !== 0 || annee % 400 === 0)
}

function getDebutMois(mois, annee) {
    const m = String(mois).padStart(2, '0')
    return `${annee}-${m}-01`
}

// Corrigé pour retourner YYYY-MM-DD (cohérent avec getDebutMois)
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

function toTimestamp(dateStr) {
    if (!dateStr) return null
    // Date.UTC avec composants explicites : aucune ambiguïté de parsing,
    // contrairement à new Date(string) qui dépend du fuseau local
    // (ou d'un format ISO mal supporté selon le moteur JS).
    const [y, m, d] = dateStr.split('-').map(Number)
    return Math.floor(Date.UTC(y, m - 1, d) / 1000)
}

function dateToStr(date) {
    // Date → "YYYY-MM-DD"
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

function formatDateAff(str) {
    if (!str) return '—'
    return new Date(str + 'T00:00:00').toLocaleDateString('fr-FR')
}

// ── Helpers employé (poste / nom) à partir de fk_user ──

function getEmploye(fkUser) {
    return employes.value.find(e => String(e.id) === String(fkUser))
}
function getEmployePoste(fkUser) {
    return getEmploye(fkUser)?.job || ''
}
function getEmployeNom(fkUser) {
    return getEmploye(fkUser)?.lastname || `Employé #${fkUser}`
}

// ── getAllOrderedSalaire : tous les salaires du mois/année, triés par date de début (le plus ancien d'abord) ──

async function getAllOrderedSalaire(mois, annee) {
    const debutMoisTs = toTimestamp(getDebutMois(mois, annee))
    const finMoisTs = toTimestamp(getFinMois(mois, annee))

    const tousSalaires = await getAllSalaires()

    return tousSalaires
        .filter(s => s.datesp <= finMoisTs && s.dateep >= debutMoisTs) // salaires qui chevauchent le mois choisi
        .sort((a, b) => a.datesp - b.datesp) // le plus ancien (date de début) en premier
}

// ── genererPaiements : logique principale du paiement en masse ──
//
// 1. On récupère tous les salaires du mois, triés du plus ancien au plus récent
// 2. On sépare les salaires du poste prioritaire des autres (chaque groupe reste trié par ancienneté)
// 3. On paie d'abord tout le poste prioritaire (du plus ancien au plus récent), puis les autres
// 4. Pour chaque salaire, on complète le paiement (reste à payer) tant qu'il reste du montant disponible
// 5. Dès que le montant disponible tombe à 0, on arrête de payer (mais les salaires restants
//    apparaissent quand même dans le récap, avec 0 payé par la génération)
// 6. En parallèle, on construit un récap par employé : montant dû / déjà payé / payé par cette
//    génération / reste à payer, cumulé sur tous ses salaires du mois

async function genererPaiements(mois, annee, montant, postePrioritaire) {
    results.value = []
    let montantRestant = montant

    const tousSalaires = await getAllOrderedSalaire(mois, annee)

    const salairesPrioritaires = tousSalaires.filter(s => getEmployePoste(s.fk_user) === postePrioritaire)
    const autresSalaires = tousSalaires.filter(s => getEmployePoste(s.fk_user) !== postePrioritaire)

    // L'ordre de paiement : poste prioritaire d'abord, puis le reste (chaque groupe déjà trié par date de début)
    const ordrePaiement = [...salairesPrioritaires, ...autresSalaires]

    // Map<empId, { empId, nom, poste, montantDu, dejaPaye, payeGeneration }>
    const resume = new Map()

    function ajouterAuResume(s, dejaPayeAvant, montantPayeIci) {
        const id = s.fk_user
        if (!resume.has(id)) {
            resume.set(id, {
                empId: id,
                nom: getEmployeNom(id),
                poste: getEmployePoste(id),
                montantDu: 0,
                dejaPaye: 0,
                payeGeneration: 0
            })
        }
        const r = resume.get(id)
        r.montantDu += parseFloat(s.amount) || 0
        r.dejaPaye += dejaPayeAvant
        r.payeGeneration += montantPayeIci
    }

    for (const s of ordrePaiement) {
        const paiementsExistants = await getPaymentsBySalaire(s.id) // filtre déjà par fk_salary côté service
        const totalDejaPaye = paiementsExistants.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
        const reste = (parseFloat(s.amount) || 0) - totalDejaPaye

        let montantPayeIci = 0

        if (montantRestant > 0 && reste > 0) {
            montantPayeIci = Math.min(montantRestant, reste)

            try {
                await createPaiement(s.id, {
                    date: Math.floor(Date.now() / 1000), // timestamp en secondes
                    amount: montantPayeIci
                })
                montantRestant -= montantPayeIci
                results.value.push({
                    ok: true,
                    message: `✓ ${getEmployeNom(s.fk_user)} (${getEmployePoste(s.fk_user) || 'sans poste'}) — salaire #${s.id} : ${formatAmount(montantPayeIci)} payé${reste - montantPayeIci > 0 ? ` (reste ${formatAmount(reste - montantPayeIci)})` : ' (soldé)'}`
                })
            } catch (e) {
                montantPayeIci = 0 // l'appel a échoué, rien n'a été payé pour ce salaire
                results.value.push({
                    ok: false,
                    message: `✗ ${getEmployeNom(s.fk_user)} — salaire #${s.id} : ${e.message}`
                })
            }
        }

        ajouterAuResume(s, totalDejaPaye, montantPayeIci)
    }

    budgetRestant.value = montantRestant
    resumeParEmploye.value = Array.from(resume.values())
        .map(r => ({ ...r, reste: r.montantDu - r.dejaPaye - r.payeGeneration }))
        .sort((a, b) => a.nom.localeCompare(b.nom))
}

function formatAmount(val) {
    return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 2 }).format(val || 0) + ' MGA'
}

// ── Handler du bouton "Effectuer paiement" ──

async function handleAnalyse() {
    formError.value = ''
    results.value = []
    budgetRestant.value = null
    resumeParEmploye.value = []

    if (!salaire.value.mois || !salaire.value.annee) {
        formError.value = 'Le mois et l\'année sont requis.'
        return
    }
    if (!salaire.value.montant || salaire.value.montant <= 0) {
        formError.value = 'Le montant doit être supérieur à 0.'
        return
    }
    if (!PostePrioritaire.value) {
        formError.value = 'Le poste prioritaire est requis.'
        return
    }

    analysing.value = true
    try {
        await genererPaiements(
            salaire.value.mois,
            salaire.value.annee,
            salaire.value.montant,
            PostePrioritaire.value
        )
    } catch (e) {
        formError.value = `Erreur lors du paiement en masse : ${e.message}`
        console.error(e)
    } finally {
        analysing.value = false
    }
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
    grid-template-columns: repeat(4, 1fr);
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

tfoot td {
    background: var(--color-surface-2);
    border-top: 2px solid var(--color-border);
}

tr.selected td {
    background: rgba(108, 99, 255, 0.08);
}

tr:hover td {
    background: var(--color-surface-2);
}

.row-couvert td {
    opacity: 0.45;
}

.td-bold {
    font-weight: 600;
}

.td-amount {
    font-family: monospace;
}

.td-periode {
    font-size: 13px;
    white-space: nowrap;
}

.td-muted {
    color: var(--color-text-muted);
    font-size: 13px;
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

.badge-ferie {
    display: inline-block;
    padding: 0.15rem 0.6rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(243, 156, 18, 0.15);
    color: var(--color-warning);
}

.badge-libre {
    display: inline-block;
    padding: 0.15rem 0.6rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(108, 99, 255, 0.12);
    color: var(--color-primary);
}

.generate-action {
    display: flex;
    justify-content: flex-end;
}

.btn-analyze {
    padding: 0.65rem 1.5rem;
    font-size: 14px;
    font-weight: 600;
}

.btn-generate {
    padding: 0.75rem 2rem;
    font-size: 15px;
    font-weight: 700;
}

.btn-analyze:disabled,
.btn-generate:disabled {
    opacity: 0.5;
    cursor: not-allowed;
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

.summary-ok {
    background: rgba(46, 204, 113, 0.08);
    border-color: rgba(46, 204, 113, 0.2);
    color: var(--color-success);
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
        grid-template-columns: 1fr 1fr;
    }
}
</style>