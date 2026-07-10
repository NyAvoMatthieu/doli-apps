<template>
    <div class="form-page">
        <div class="page-header">
            <RouterLink to="/frontoffice/salaries" class="btn-ghost btn-back">← Retour</RouterLink>
            <div>
                <h1>Payer un salaire</h1>
                <p class="page-subtitle">Ajouter un nouveau paiement à un salaire déjà en cours</p>
            </div>
        </div>

        <div v-if="loading" class="loading-state">
            <span class="spinner"></span> Chargement du salaire...
        </div>

        <div v-else-if="loadError" class="alert alert-error">
            ✗ {{ loadError }}
        </div>

        <div v-else class="form-grid">

            <!-- ── Récapitulatif du salaire ── -->
            <div class="card form-section">
                <h2 class="section-title">Salaire concerné</h2>

                <div class="selected-banner">
                    <div class="employe-avatar">{{ (nomEmploye || '?')[0] }}</div>
                    <div class="employe-info">
                        <span class="employe-nom">{{ nomEmploye }}</span>
                        <span class="employe-sub">{{ salaire.label }}</span>
                    </div>
                </div>

                <div class="totaux">
                    <div class="totaux-row">
                        <span>Montant brut</span>
                        <span>{{ formatAmount(salaire.amount) }}</span>
                    </div>
                    <div class="totaux-row">
                        <span>Déjà payé</span>
                        <span class="amount-ok">{{ formatAmount(totalDejaPaye) }}</span>
                    </div>
                    <div class="totaux-row totaux-reste">
                        <span>Reste à payer</span>
                        <span :class="reste <= 0 ? 'amount-ok' : ''">{{ formatAmount(reste) }}</span>
                    </div>
                    <div v-if="reste <= 0" class="totaux-warning">
                        ✓ Ce salaire est déjà entièrement payé.
                    </div>
                </div>

                <!-- Historique des paiements déjà effectués -->
                <div v-if="paiementsExistants.length > 0" class="field-group">
                    <label>Historique des paiements</label>
                    <div v-for="(p, i) in paiementsExistants" :key="i" class="paiement-row">
                        <div class="paiement-num">#{{ i + 1 }}</div>
                        <span class="flex-1">{{ formatAmount(p.montant) }}</span>
                        <span class="employe-sub">{{ p.date || '—' }}</span>
                    </div>
                </div>
            </div>

            <!-- ── Nouveau paiement ── -->
            <div class="card form-section">
                <h2 class="section-title">Nouveau paiement</h2>

                <div class="field-group">
                    <label>Montant (MGA) <span class="req">*</span></label>
                    <input v-model.number="nouveauPaiement.montant" type="number" min="0" placeholder="500000" />
                    <span v-if="errors.montant" class="field-error">{{ errors.montant }}</span>
                    <span v-if="nouveauPaiement.montant" class="field-hint">
                        = {{ formatAmount(nouveauPaiement.montant) }}
                    </span>
                </div>

                <div class="field-group">
                    <label>Date de règlement <span class="req">*</span></label>
                    <input v-model="nouveauPaiement.date_reglement" type="date" />
                    <span v-if="errors.date_reglement" class="field-error">{{ errors.date_reglement }}</span>
                </div>

                <div v-if="depassement" class="totaux-warning">
                    ⚠️ Ce paiement fait dépasser le montant brut du salaire.
                </div>
            </div>
        </div>

        <!-- Submit -->
        <div v-if="!loading && !loadError" class="form-footer">
            <div v-if="submitStatus === 'success'" class="alert alert-success">
                ✓ Paiement enregistré avec succès.
            </div>
            <div v-if="submitStatus === 'error'" class="alert alert-error">
                ✗ {{ submitError }}
            </div>
            <div class="footer-actions">
                <RouterLink to="/frontoffice/salaries" class="btn-ghost">Annuler</RouterLink>
                <button class="btn-primary btn-submit" @click="handleSubmit"
                    :disabled="submitStatus === 'loading' || reste <= 0">
                    {{ submitStatus === 'loading' ? 'Enregistrement...' : '✓ Enregistrer le paiement' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
    getSalaireById,
    getUserById,
    getPaymentsBySalaire,
    createPaiement
} from '../../services/dolibarr.service.js'

const route = useRoute()
const router = useRouter()
const salaireId = route.params.id

// ── État ──
const loading = ref(true)
const loadError = ref('')
const salaire = ref({})
const nomEmploye = ref('')
const paiementsExistants = ref([])

const nouveauPaiement = ref({ montant: null, date_reglement: '' })
const errors = ref({})
const submitStatus = ref('idle')
const submitError = ref('')

async function chargerDonnees() {
    loading.value = true
    loadError.value = ''
    try {
        const [s, payments] = await Promise.all([
            getSalaireById(salaireId),
            getPaymentsBySalaire(salaireId)
        ])
        salaire.value = s

        // Mapping basé sur la réponse réelle de l'API Dolibarr :
        // amount = string décimale ("890.00000000"), datep/datepaye = timestamp Unix (secondes)
        paiementsExistants.value = (payments || []).map(p => ({
            id: p.id,
            montant: parseFloat(p.amount).toFixed(2) || 0,
            date: (p.datep || p.datepaye)
                ? new Date((p.datep || p.datepaye) * 1000).toISOString().split('T')[0]
                : null
        }))

        if (s.fk_user) {
            const emp = await getUserById(s.fk_user)
            nomEmploye.value = emp?.lastname || `User ${s.fk_user}`
        }
    } catch (e) {
        loadError.value = e.message
    } finally {
        loading.value = false
    }
}

onMounted(chargerDonnees)

const totalDejaPaye = computed(() =>
    paiementsExistants.value.reduce((sum, p) => sum + (Number(p.montant) || 0), 0)
)

const reste = computed(() => (Number(salaire.value.amount) || 0) - totalDejaPaye.value)

const depassement = computed(() =>
    Number(nouveauPaiement.value.montant) > reste.value
)

function toTimestamp(dateStr) {
    if (!dateStr) return null
    // 'Z' force l'interprétation en UTC : évite le décalage d'un jour
    return Math.floor(new Date(dateStr + 'T00:00:00Z').getTime() / 1000)
}

function validate() {
    const e = {}
    if (!nouveauPaiement.value.montant || nouveauPaiement.value.montant <= 0)
        e.montant = 'Le montant doit être supérieur à 0.'
    if (!nouveauPaiement.value.date_reglement)
        e.date_reglement = 'La date de règlement est requise.'
    errors.value = e
    return Object.keys(e).length === 0
}

async function handleSubmit() {
    if (!validate()) return
    submitStatus.value = 'loading'
    submitError.value = ''
    try {
        await createPaiement(salaireId, {
            date: toTimestamp(nouveauPaiement.value.date_reglement),
            amount: nouveauPaiement.value.montant
        })

        submitStatus.value = 'success'
        nouveauPaiement.value = { montant: null, date_reglement: '' }
        await chargerDonnees()
        setTimeout(() => {
            if (reste.value <= 0) router.push({ name: 'SalariesList' })
        }, 1200)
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
/* Reprend le style existant de SalaireFormView.vue pour rester cohérent */
.form-page {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.page-header {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
}

.btn-back {
    font-size: 13px;
    margin-top: 4px;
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

.form-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.25rem;
    align-items: start;
}

.form-section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.section-title {
    font-size: 15px;
    font-weight: 600;
}

.selected-banner {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem;
    border-radius: var(--radius);
    background: rgba(46, 204, 113, 0.08);
    border: 1px solid rgba(46, 204, 113, 0.3);
}

.employe-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--color-primary);
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.employe-info {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
}

.employe-nom {
    font-size: 14px;
    font-weight: 600;
}

.employe-sub {
    font-size: 12px;
    color: var(--color-text-muted);
}

.field-group {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.field-group label {
    font-size: 12px;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.req {
    color: var(--color-danger);
}

.field-error {
    color: var(--color-danger);
    font-size: 12px;
}

.field-hint {
    color: var(--color-text-muted);
    font-size: 12px;
}

.paiement-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.6rem 0.75rem;
    background: var(--color-surface-2);
    border-radius: var(--radius);
}

.paiement-num {
    font-size: 12px;
    font-weight: 700;
    color: var(--color-text-muted);
    min-width: 24px;
}

.flex-1 {
    flex: 1;
}

.totaux {
    border-top: 1px solid var(--color-border);
    padding-top: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.totaux-row {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: var(--color-text-muted);
}

.totaux-reste {
    font-weight: 700;
    font-size: 14px;
    color: var(--color-text);
    border-top: 1px solid var(--color-border);
    padding-top: 0.4rem;
    margin-top: 0.2rem;
}

.amount-ok {
    color: var(--color-success);
}

.amount-over {
    color: var(--color-danger);
}

.totaux-warning {
    font-size: 12px;
    color: var(--color-warning);
    background: rgba(243, 156, 18, 0.1);
    padding: 0.4rem 0.6rem;
    border-radius: 6px;
}

.form-footer {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.alert {
    padding: 0.75rem 1rem;
    border-radius: var(--radius);
    font-size: 14px;
    font-weight: 500;
}

.alert-success {
    background: rgba(46, 204, 113, 0.12);
    color: var(--color-success);
    border: 1px solid rgba(46, 204, 113, 0.3);
}

.alert-error {
    background: rgba(231, 76, 60, 0.12);
    color: var(--color-danger);
    border: 1px solid rgba(231, 76, 60, 0.3);
}

.footer-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
}

.btn-submit {
    padding: 0.7rem 2rem;
    font-size: 15px;
    font-weight: 600;
}

.btn-submit:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.loading-state {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--color-text-muted);
    font-size: 13px;
}

.spinner {
    width: 14px;
    height: 14px;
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

@media (max-width: 768px) {
    .form-grid {
        grid-template-columns: 1fr;
    }
}
</style>