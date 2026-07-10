<template>
    <div class="detail-page">

        <!-- Retour -->
        <RouterLink to="/frontoffice/salaries" class="btn-ghost btn-back">← Retour</RouterLink>

        <!-- Loading -->
        <div v-if="loading" class="loading-state">
            <span class="spinner"></span> Chargement...
        </div>

        <template v-else-if="employe">

            <!-- Infos salarié -->
            <div class="card info-card">
                <div class="info-header">
                    <!-- Photo ou avatar initiales -->
                    <div class="avatar-wrapper">
                        <img v-if="photoUrl" :src="photoUrl" class="avatar-img" :alt="employe.lastname"
                            @error="photoUrl = null" />
                        <div v-else class="avatar">{{ initiales }}</div>
                    </div>
                    <div>
                        <h1>{{ employe.lastname }}</h1>
                        <p class="info-sub">{{ employe.job || 'Poste non défini' }}</p>
                    </div>
                    <span :class="employe.gender === 'woman' ? 'tag tag-femme' : 'tag tag-homme'">
                        {{ employe.gender === 'woman' ? 'Femme' : 'Homme' }}
                    </span>
                </div>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">Login</span>
                        <span class="info-value">{{ employe.login }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Heures / semaine</span>
                        <span class="info-value">{{ parseFloat(employe.weeklyhours).toFixed(2) || '—' }} h</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Total lignes salaires</span>
                        <span class="info-value">{{ salaires.length }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Masse salariale</span>
                        <span class="info-value primary">{{ formatAmount(totalMasse) }}</span>
                    </div>
                </div>
            </div>

            <!-- Historique salaires -->
            <div class="card">
                <h2 class="section-title">Historique des salaires</h2>

                <div v-if="salaires.length === 0" class="empty-state">
                    <span class="empty-icon">📋</span>
                    <p>Aucun salaire enregistré.</p>
                </div>

                <div v-else class="salaires-list">
                    <div v-for="sal in salaires" :key="sal.id" class="salaire-block"
                        :class="{ expanded: expandedId === sal.id }">
                        <!-- En-tête salaire -->
                        <div class="salaire-header" @click="toggleExpand(sal.id)">
                            <div class="salaire-meta">
                                <span class="salaire-label">{{ sal.label }}</span>
                                <span class="salaire-dates">
                                    {{ formatDate(sal.datesp) }} → {{ formatDate(sal.dateep) }}
                                </span>
                            </div>
                            <div class="salaire-right">
                                <span class="salaire-amount">{{ formatAmount(sal.amount) }}</span>
                                <span :class="badgeClass(sal)">{{ badgeLabel(sal) }}</span>
                                <span class="expand-icon">{{ expandedId === sal.id ? '▲' : '▼' }}</span>
                            </div>
                            <RouterLink v-if="sal.paye != 1"
                                :to="{ name: 'PayerSalaire', params: { id: sal.id } }" class="btn-ghost btn-sm">
                                💰 Payer
                            </RouterLink>
                        </div>

                        <!-- Détail paiements (dépliable) -->
                        <div v-if="expandedId === sal.id" class="paiements-section">
                            <div v-if="loadingPaiements" class="loading-inline">
                                <span class="spinner-sm"></span> Chargement des paiements...
                            </div>
                            <template v-else>
                                <table v-if="paiementsMap[sal.id]?.length > 0" class="paiements-table">
                                    <thead>
                                        <tr>
                                            <th>Date paiement</th>
                                            <th>Montant</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-for="p in paiementsMap[sal.id]" :key="p.id">
                                            <td>{{ formatDateTs(p.datepaye) }}</td> <!-- ← datepaye pas date -->
                                            <td class="td-amount">{{ formatAmount(p.amount) }}</td> <!-- ← amount -->
                                        </tr>
                                    </tbody>
                                </table>
                                <p v-else class="no-paiements">Aucun paiement enregistré.</p>

                                <!-- Reste à payer -->
                                <div class="reste-row">
                                    <span>Total payé</span>
                                    <span>{{ formatAmount(totalPaye(sal.id)) }}</span>
                                </div>
                                <div class="reste-row reste-final"
                                    :class="{ 'reste-ok': resteAPayer(sal) === 0, 'reste-over': resteAPayer(sal) < 0 }">
                                    <span>Reste à payer</span>
                                    <span>{{ formatAmount(resteAPayer(sal)) }}</span>
                                </div>
                            </template>
                        </div>
                    </div>
                </div>
            </div>

        </template>

        <div v-else class="empty-state">
            <p>Salarié introuvable.</p>
        </div>

    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getUserById, getSalairesByUser, getPaymentsBySalaire } from '../../services/dolibarr.service.js'
import { getPhotoByDolibarrId } from '../../services/sqlite.service.js'

const route = useRoute()
const id = route.params.id

const employe = ref(null)
const salaires = ref([])
const paiementsMap = ref({})  // { salaireId: [paiements] }
const loading = ref(false)
const loadingPaiements = ref(false)
const expandedId = ref(null)

const photoUrl = ref(null)

onMounted(async () => {
    loading.value = true
    try {
        const [emp, sals] = await Promise.all([
            getUserById(id),
            getSalairesByUser(id)
        ])
        employe.value = emp
        salaires.value = sals

        // Chercher la photo dans Spring Boot
        // Les photos sont stockées sous ref_employe_filename.ext
        // On tente les extensions courantes
        await tryLoadPhoto(id)
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
})

async function tryLoadPhoto(dolibarrUserId) {
    try {
        const result = await getPhotoByDolibarrId(dolibarrUserId)
        if (result?.filename) {
            photoUrl.value = `/api/sqlite/images/${result.filename}`
        }
    } catch (e) {
        // Pas de photo — on garde l'avatar initiales
    }
}

async function toggleExpand(salaireId) {
    if (expandedId.value === salaireId) {
        expandedId.value = null
        return
    }
    expandedId.value = salaireId

    // Charger les paiements si pas encore chargés
    if (!paiementsMap.value[salaireId]) {
        loadingPaiements.value = true
        try {
            const paiements = await getPaymentsBySalaire(salaireId)
            paiementsMap.value[salaireId] = Array.isArray(paiements) ? paiements : []
        } catch (e) {
            paiementsMap.value[salaireId] = []
        } finally {
            loadingPaiements.value = false
        }
    }
}

const initiales = computed(() => {
    if (!employe.value) return '?'
    return (employe.value.lastname || '?')[0].toUpperCase()
})

const totalMasse = computed(() =>
    salaires.value.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
)

function totalPaye(salaireId) {
    return (paiementsMap.value[salaireId] || [])
        .reduce((sum, p) => sum + parseFloat(p.amount || 0).toFixed(2), 0)  // ← parseFloat
}

function resteAPayer(sal) {
    return parseFloat(sal.amount || 0).toFixed(2) - totalPaye(sal.id)  // ← parseFloat
}

function badgeClass(sal) {
    if (sal.paye === '1' || sal.paye === 1) return 'badge badge-paid'
    if (totalPaye(sal.id) > 0) return 'badge badge-partial'
    return 'badge badge-pending'
}

function badgeLabel(sal) {
    if (sal.paye === '1' || sal.paye === 1) return 'Payé'
    if (totalPaye(sal.id) > 0) return 'Partiel'
    return 'En attente'
}

function formatAmount(val) {
    return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 0 }).format(val || 0) + ' MGA'
}

function formatDate(ts) {
    if (!ts) return '—'
    return new Date(ts * 1000).toLocaleDateString('fr-FR')
}

function formatDateTs(ts) {
    if (!ts) return '—'
    // Dolibarr peut retourner timestamp ou string date
    if (String(ts).length === 10) return new Date(ts * 1000).toLocaleDateString('fr-FR')
    return new Date(ts).toLocaleDateString('fr-FR')
}
</script>

<style scoped>
.detail-page {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.btn-back {
    font-size: 13px;
    align-self: flex-start;
}

.loading-state {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--color-text-muted);
    padding: 2rem;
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

.spinner-sm {
    width: 12px;
    height: 12px;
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

/* Info card */
.info-card {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.info-header {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.avatar {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: var(--color-primary);
    color: #fff;
    font-size: 22px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.info-header h1 {
    font-size: 20px;
    font-weight: 700;
}

.info-sub {
    color: var(--color-text-muted);
    font-size: 13px;
    margin-top: 0.2rem;
}

.info-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
}

.info-item {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.info-label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-text-muted);
    font-weight: 600;
}

.info-value {
    font-size: 15px;
    font-weight: 600;
}

.info-value.primary {
    color: var(--color-primary);
}

.tag {
    display: inline-block;
    padding: 0.2rem 0.75rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    margin-left: auto;
}

.tag-homme {
    background: rgba(108, 99, 255, 0.15);
    color: #a09bff;
}

.tag-femme {
    background: rgba(233, 30, 140, 0.15);
    color: #f06eb0;
}

/* Section titre */
.section-title {
    font-size: 15px;
    font-weight: 600;
    margin-bottom: 1rem;
}

.avatar-wrapper {
    flex-shrink: 0;
}

.avatar-img {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--color-border);
}

/* Salaires list */
.salaires-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.salaire-block {
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    overflow: hidden;
}

.salaire-block.expanded {
    border-color: var(--color-primary);
}

.salaire-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem;
    cursor: pointer;
    transition: background 0.15s;
}

.salaire-header:hover {
    background: var(--color-surface-2);
}

.salaire-meta {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.salaire-label {
    font-size: 14px;
    font-weight: 600;
}

.salaire-dates {
    font-size: 12px;
    color: var(--color-text-muted);
}

.salaire-right {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.salaire-amount {
    font-size: 15px;
    font-weight: 700;
    color: var(--color-primary);
}

.expand-icon {
    color: var(--color-text-muted);
    font-size: 11px;
}

/* Badges */
.badge {
    display: inline-block;
    padding: 0.15rem 0.65rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
}

.badge-paid {
    background: rgba(46, 204, 113, 0.15);
    color: var(--color-success);
}

.badge-partial {
    background: rgba(243, 156, 18, 0.15);
    color: var(--color-warning);
}

.badge-pending {
    background: rgba(139, 143, 168, 0.15);
    color: var(--color-text-muted);
}

/* Paiements section */
.paiements-section {
    padding: 1rem 1.25rem;
    border-top: 1px solid var(--color-border);
    background: var(--color-surface-2);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.loading-inline {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 13px;
    color: var(--color-text-muted);
}

.no-paiements {
    font-size: 13px;
    color: var(--color-text-muted);
    text-align: center;
    padding: 0.5rem;
}

.paiements-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 0.5rem;
}

.paiements-table th {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-text-muted);
    padding: 0.5rem 0.75rem;
    text-align: left;
}

.paiements-table td {
    padding: 0.5rem 0.75rem;
    font-size: 13px;
    border-top: 1px solid var(--color-border);
}

.td-amount {
    font-family: monospace;
}

.reste-row {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: var(--color-text-muted);
    padding: 0.3rem 0;
}

.reste-final {
    font-weight: 700;
    font-size: 14px;
    color: var(--color-text);
    border-top: 1px solid var(--color-border);
    padding-top: 0.5rem;
    margin-top: 0.25rem;
}

.reste-ok {
    color: var(--color-success) !important;
}

.reste-over {
    color: var(--color-danger) !important;
}

.empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    padding: 3rem;
    color: var(--color-text-muted);
}

.empty-icon {
    font-size: 32px;
}

@media (max-width: 768px) {
    .info-grid {
        grid-template-columns: 1fr 1fr;
    }

    .salaire-right {
        flex-wrap: wrap;
        gap: 0.5rem;
    }
}
</style>