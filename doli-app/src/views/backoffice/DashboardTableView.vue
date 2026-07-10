<template>
    <div class="dashboard">
        <div class="page-header">
            <div>
                <h1>Dashboard RH — Tableaux</h1>
                <p class="page-subtitle">Vue tabulaire de la masse salariale</p>
            </div>
            <button class="btn-ghost" @click="logout">Déconnexion</button>
        </div>

        <div v-if="loading" class="loading-state">
            <span class="spinner"></span> Chargement des données...
        </div>

        <template v-else>
            <!-- KPI Cards -->
            <div class="kpi-grid">
                <div class="kpi-card card">
                    <div class="kpi-label">Total salariés</div>
                    <div class="kpi-value">{{ totalSalaries }}</div>
                </div>
                <div class="kpi-card card">
                    <div class="kpi-label">Masse salariale totale</div>
                    <div class="kpi-value">{{ formatAmount(totalMasse) }}</div>
                </div>
                <div class="kpi-card card">
                    <div class="kpi-label">Salaire moyen</div>
                    <div class="kpi-value">
                        {{ totalSalaries > 0 ? formatAmount(totalMasse / totalSalaries) : '—' }}
                    </div>
                </div>
                <div class="kpi-card card">
                    <div class="kpi-label">Nombre de fiches</div>
                    <div class="kpi-value">{{ salaires.length }}</div>
                </div>
            </div>

            <div class="tables-grid">

                <!-- Tableau par genre -->
                <div class="card">
                    <h2 class="section-title">Masse salariale par genre</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Genre</th>
                                <th>Nb salariés</th>
                                <th>Masse salariale</th>
                                <th>% du total</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="row in tableauGenre" :key="row.genre">
                                <td>
                                    <span :class="row.genre === 'Femme' ? 'tag tag-femme' : 'tag tag-homme'">
                                        {{ row.genre }}
                                    </span>
                                </td>
                                <td>{{ row.nbSalaries }}</td>
                                <td class="td-amount">{{ formatAmount(row.masse) }}</td>
                                <td>
                                    <div class="progress-row">
                                        <div class="progress-bar">
                                            <div class="progress-fill"
                                                :class="row.genre === 'Femme' ? 'fill-femme' : 'fill-homme'"
                                                :style="{ width: row.pct + '%' }"></div>
                                        </div>
                                        <span class="pct-label">{{ row.pct }}%</span>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                        <tfoot>
                            <tr class="total-row">
                                <td><strong>Total</strong></td>
                                <td><strong>{{ totalSalaries }}</strong></td>
                                <td class="td-amount"><strong>{{ formatAmount(totalMasse) }}</strong></td>
                                <td><strong>100%</strong></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <!-- Tableau par mois -->
                <div class="card">
                    <h2 class="section-title">Masse salariale par mois</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Mois</th>
                                <th>Nb fiches</th>
                                <th>Masse salariale</th>
                                <!-- <th>Évolution</th> -->
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(row, i) in tableauMois" :key="row.mois">
                                <td class="td-bold">{{ row.mois }}</td>
                                <td>{{ row.nbFiches }}</td>
                                <td class="td-amount">{{ formatAmount(row.total) }}</td>
                                <!-- <td>
                                    <span v-if="i > 0" :class="evolution(i) >= 0 ? 'badge-up' : 'badge-down'">
                                        {{ evolution(i) >= 0 ? '▲' : '▼' }}
                                        {{ Math.abs(evolution(i)) }}%
                                    </span>
                                    <span v-else class="badge-neutral">—</span>
                                </td> -->
                            </tr>
                        </tbody>
                        <tfoot>
                            <tr class="total-row">
                                <td><strong>Total</strong></td>
                                <td><strong>{{ salaires.length }}</strong></td>
                                <td class="td-amount"><strong>{{ formatAmount(totalMasse) }}</strong></td>
                                <td></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

            </div>

            <!-- Tableau complet salaires -->
            <div class="card">
                <div class="table-header-row">
                    <h2 class="section-title">Toutes les fiches de paie</h2>
                    <span class="count-badge">{{ salaires.length }} fiche{{ salaires.length > 1 ? 's' : '' }}</span>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Salarié</th>
                            <th>Genre</th>
                            <th>Poste</th>
                            <th>Période</th>
                            <th>Montant</th>
                            <th>Statut</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="s in salaires" :key="s.id">
                            <td class="td-bold">{{ getNom(s.fk_user) }}</td>
                            <td>
                                <span :class="getGenre(s.fk_user) === 'Femme' ? 'tag tag-femme' : 'tag tag-homme'">
                                    {{ getGenre(s.fk_user) }}
                                </span>
                            </td>
                            <td>{{ getPoste(s.fk_user) }}</td>
                            <td class="td-periode">
                                {{ formatDate(s.datesp) }} → {{ formatDate(s.dateep) }}
                            </td>
                            <td class="td-amount">{{ formatAmount(s.amount) }}</td>
                            <td>
                                <span :class="s.paye === '1' || s.paye === 1 ? 'badge-paid' : 'badge-pending'">
                                    {{ s.paye === '1' || s.paye === 1 ? '✓ Payé' : '⏳ En attente' }}
                                </span>
                            </td>
                            <td>
                                <RouterLink :to="`/frontoffice/salaries/${s.fk_user}`" class="btn-ghost btn-sm">
                                    Voir →
                                </RouterLink>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

        </template>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuth } from '../../composables/useAuth.js'
import { useDashboard } from '../../composables/useDashboard.js'

const { logout } = useAuth()
const { salaires, employes, employeMap, loading, salaireParGenre, salaireParMois, totalMasse, totalSalaries } = useDashboard()

// ── Tableau par genre ──
const tableauGenre = computed(() => {
    const genres = ['Homme', 'Femme']
    return genres.map(genre => {
        const sals = salaires.value.filter(s => getGenre(s.fk_user) === genre)
        const masse = sals.reduce((sum, s) => sum + parseFloat(s.amount || 0), 0)
        // Nb salariés uniques pour ce genre
        const ids = new Set(sals.map(s => String(s.fk_user)))
        const pct = totalMasse.value > 0
            ? Math.round((masse / totalMasse.value) * 100)
            : 0
        return { genre, nbSalaries: ids.size, masse, pct }
    })
})

// ── Tableau par mois ──
const tableauMois = computed(() => {
    const map = {}
    for (const s of salaires.value) {
        if (!s.dateep) continue
        const date = new Date(s.dateep * 1000)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        const label = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
        if (!map[key]) map[key] = { mois: label, key, total: 0, nbFiches: 0 }
        map[key].total += parseFloat(s.amount || 0)
        map[key].nbFiches++
    }
    return Object.values(map).sort((a, b) => a.key.localeCompare(b.key))
})

function evolution(i) {
    if (i === 0) return 0
    const prev = tableauMois.value[i - 1].total
    const curr = tableauMois.value[i].total
    if (prev === 0) return 0
    return Math.round(((curr - prev) / prev) * 100)
}

// ── Helpers ──
function getNom(fk_user) {
    const emp = employeMap.value[String(fk_user)]
    return emp ? emp.lastname : `User ${fk_user}`
}

function getGenre(fk_user) {
    const emp = employeMap.value[String(fk_user)]
    return emp?.gender === 'woman' ? 'Femme' : 'Homme'
}

function getPoste(fk_user) {
    const emp = employeMap.value[String(fk_user)]
    return emp?.job || '—'
}

function formatAmount(val) {
    return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 2 }).format(val || 0) + ' MGA'
}

function formatDate(ts) {
    if (!ts) return '—'
    return new Date(ts * 1000).toLocaleDateString('fr-FR')
}
</script>

<style scoped>
.dashboard {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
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

.loading-state {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--color-text-muted);
    padding: 2rem;
}

.spinner {
    width: 18px;
    height: 18px;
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

.kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
}

.kpi-card {
    text-align: center;
    padding: 1.25rem;
}

.kpi-label {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-text-muted);
    margin-bottom: 0.4rem;
}

.kpi-value {
    font-size: 22px;
    font-weight: 700;
    color: var(--color-primary);
}

.tables-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
}

th {
    font-size: 12px;
    padding: 0.85rem 1rem;
}

td {
    padding: 0.8rem 1rem;
    font-size: 14px;
}

tfoot td {
    padding: 0.75rem 1rem;
    border-top: 2px solid var(--color-border);
}

.td-bold {
    font-weight: 600;
}

.td-amount {
    font-family: monospace;
    font-size: 13px;
}

.td-periode {
    font-size: 12px;
    color: var(--color-text-muted);
    white-space: nowrap;
}

.total-row td {
    background: var(--color-surface-2);
}

.table-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1rem;
}

.count-badge {
    background: var(--color-surface-2);
    color: var(--color-text-muted);
    padding: 0.2rem 0.75rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
}

/* Tags */
.tag {
    display: inline-block;
    padding: 0.15rem 0.6rem;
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

/* Badges statut */
.badge-paid {
    display: inline-block;
    padding: 0.15rem 0.65rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(46, 204, 113, 0.15);
    color: var(--color-success);
}

.badge-pending {
    display: inline-block;
    padding: 0.15rem 0.65rem;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(139, 143, 168, 0.15);
    color: var(--color-text-muted);
}

/* Évolution */
.badge-up {
    display: inline-block;
    padding: 0.15rem 0.5rem;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(46, 204, 113, 0.12);
    color: var(--color-success);
}

.badge-down {
    display: inline-block;
    padding: 0.15rem 0.5rem;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(231, 76, 60, 0.12);
    color: var(--color-danger);
}

.badge-neutral {
    color: var(--color-text-muted);
    font-size: 13px;
}

/* Barre de progression */
.progress-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.progress-bar {
    flex: 1;
    height: 6px;
    background: var(--color-surface-2);
    border-radius: 3px;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    border-radius: 3px;
    transition: width 0.3s ease;
}

.fill-homme {
    background: #6c63ff;
}

.fill-femme {
    background: #e91e8c;
}

.pct-label {
    font-size: 12px;
    color: var(--color-text-muted);
    min-width: 32px;
    text-align: right;
}

@media (max-width: 768px) {
    .kpi-grid {
        grid-template-columns: 1fr 1fr;
    }

    .tables-grid {
        grid-template-columns: 1fr;
    }
}
</style>