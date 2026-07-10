<template>
    <div class="generate-page">
        <div class="page-header">
            <div>
                <h1>Génération de salaires par mois</h1>
                <p class="page-subtitle">Complète automatiquement les intervalles manquants du mois</p>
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

        <!-- Étape 3 : Paramètres -->
        <div class="card step-card" :class="{ disabled: selected.length === 0 }">
            <div class="step-label">Étape 3 — Paramètres</div>
            <div class="params-grid">
                <div class="field-group">
                    <label>Mois <span class="req">*</span></label>
                    <select v-model.number="salaire.mois" :disabled="selected.length === 0">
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
                    <input v-model.number="salaire.annee" type="number" min="2000" max="2100" placeholder="2026"
                        :disabled="selected.length === 0" />
                </div>
                <div class="field-group">
                    <label>Salaire journalier (MGA) <span class="req">*</span></label>
                    <input v-model.number="salaire.montant" type="number" min="0" placeholder="50000"
                        :disabled="selected.length === 0" />
                    <span v-if="salaire.montant" class="field-hint">
                        = {{ formatAmount(salaire.montant) }} / jour
                    </span>
                </div>
                <div class="field-group">
                    <label>Majoration jours fériés (%) <span class="req">*</span></label>
                    <input v-model.number="salaire.pourcentage" type="number" min="0" max="500" placeholder="100"
                        :disabled="selected.length === 0" />
                    <span v-if="salaire.pourcentage" class="field-hint">
                        Jour férié = {{ formatAmount(salaire.montant * (1 + salaire.pourcentage / 100)) }} MGA
                    </span>
                </div>
                <div class="field-group">
                    <div class="weekend-options">
                        <label class="check-label" for="samedi">
                            <input type="checkbox" id="samedi" @change="watchCheckboxes('samedi', $event)">
                            <span>Samedi</span>
                        </label>
                        <label class="check-label" for="dimanche">
                            <input type="checkbox" id="dimanche" @change="watchCheckboxes('dimanche', $event)">
                            <span>Dimanche</span>
                        </label>
                    </div>
                    <label>Majoration Weekend(%)</label>
                    <input v-model.number="salaire.majWeekend" type="number" min="0" max="500" placeholder="100"
                        :disabled="selected.length === 0" />
                    <span v-if="salaire.majWeekend" class="field-hint">
                        Weekend = {{ formatAmount(salaire.montant * (1 + salaire.majWeekend / 100)) }} MGA
                    </span>
                </div>
            </div>

            <div v-if="formError" class="alert alert-error">{{ formError }}</div>

            <!-- Bouton Analyser -->
            <div class="generate-action">
                <button class="btn-primary btn-analyze" @click="handleAnalyse"
                    :disabled="selected.length === 0 || analysing">
                    {{ analysing ? 'Analyse en cours...' : '🔍 Analyser les intervalles' }}
                </button>
            </div>
        </div>

        <!-- Étape 4 : Aperçu des intervalles -->
        <div v-if="apercu.length > 0" class="card step-card">
            <div class="step-label">
                Étape 4 — Aperçu des intervalles à générer
                <span class="selection-count">
                    {{ apercuAGenerer.length }} intervalle{{ apercuAGenerer.length > 1 ? 's' : '' }}
                </span>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Salarié</th>
                        <th>Intervalle</th>
                        <th>Jours ouvrés</th>
                        <th>Jours fériés</th>
                        <th>Jours Weekend</th>
                        <th>Montant calculé</th>
                        <th>Statut</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(row, i) in apercu" :key="i" :class="row.couvert ? 'row-couvert' : 'row-libre'">
                        <td class="td-bold">{{ row.nomEmploye }}</td>
                        <td v-if="!row.couvert" class="td-periode">
                            {{ formatDateAff(row.dateDebut) }} → {{ formatDateAff(row.dateFin) }}
                        </td>
                        <td v-else class="td-muted" colspan="4">Mois entièrement couvert</td>
                        <td v-if="!row.couvert">{{ row.joursOuvres }}</td>
                        <td v-if="!row.couvert">
                            <span v-if="row.joursFeries > 0" class="badge-ferie">
                                {{ row.joursFeries }} ×
                                {{ formatAmount(salaire.montant * (1 + salaire.pourcentage / 100)) }}
                            </span>
                            <span v-else class="td-muted">—</span>
                        </td>
                        <td>
                            <span class="badge-ferie">
                                {{ row.joursWeekend }} ×
                                {{ formatAmount(salaire.montant * (1 + salaire.pourcentage / 100)) }}
                            </span>
                        </td>
                        <td v-if="!row.couvert" class="td-amount td-bold">
                            {{ formatAmount(row.montantTotal) }}
                        </td>
                        <td v-if="!row.couvert">
                            <span class="badge-libre">À générer</span>
                        </td>
                    </tr>
                </tbody>
                <tfoot v-if="apercuAGenerer.length > 0">
                    <tr class="total-row">
                        <td colspan="4"><strong>Total masse salariale</strong></td>
                        <td class="td-amount">
                            <strong>{{formatAmount(apercuAGenerer.reduce((s, r) => s + r.montantTotal, 0))}}</strong>
                        </td>
                        <td></td>
                    </tr>
                </tfoot>
            </table>

            <div v-if="apercuAGenerer.length > 0" class="generate-action">
                <button class="btn-primary btn-generate" @click="handleGenerate" :disabled="generating">
                    {{ generating ? 'Génération en cours...' :
                        `⚡ Générer ${apercuAGenerer.length} salaire${apercuAGenerer.length > 1 ? 's' : ''}` }}
                </button>
            </div>

            <div v-else class="summary summary-ok">
                <span>✓</span>
                <span>Tous les salariés sélectionnés ont leur mois entièrement couvert.</span>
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
import { getEmployes, createSalaire, getAllSalaires } from '../../services/dolibarr.service.js'
import { useGenerateSalaire } from '../../composables/useGenerateSalaire.js'

const employes = ref([])
const loading = ref(false)
const analysing = ref(false)
const generating = ref(false)
const formError = ref('')
const results = ref([])
const apercu = ref([])  // liste des lignes d'aperçu

// Filtres
const filterPoste = ref('')
const filterGenre = ref('')
const filterHeuresMin = ref(null)
const filterHeuresMax = ref(null)

// Sélection
const selected = ref([])

// Paramètres
const salaire = ref({
    mois: new Date().getMonth() + 1,
    annee: new Date().getFullYear(),
    montant: 0,
    pourcentage: 0,
    samedi: 0,
    dimanche: 0,
    majWeekend: 0
})

const { chargerJoursFeries, joursFeriesBD, getJoursFeriesDansPeriode, calculerJoursOuvres } = useGenerateSalaire()

function watchCheckboxes() {
    if (samedi.checked == true) {
        // console.log("Checkbox active - Samedi ")
        salaire.value.samedi = 1
    }
    if (dimanche.checked == true) {
        // console.log("Checkbox active - Dimanche")
        salaire.value.dimanche = 1
    }
    if (samedi.checked == false) {
        // console.log("Checkbox active - Samedi ")
        salaire.value.samedi = 0
    }
    if (dimanche.checked == false) {
        // console.log("Checkbox active - Dimanche")
        salaire.value.dimanche = 0
    }
}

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
        const h = parseFloat(emp.weeklyhours).toFixed(2) || 0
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

// ── Trouver les intervalles manquants pour un employé ──
// Reçoit la liste des salaires de cet employé dans le mois
// Retourne [{ dateDebut, dateFin }]

function getIntervallesManquants(mois, annee, salairesEmploye) {
    const debutMois = getDebutMois(mois, annee)
    const finMois = getFinMois(mois, annee)
    const debut = new Date(debutMois + 'T00:00:00')
    const fin = new Date(finMois + 'T00:00:00')

    if (salairesEmploye.length === 0) {
        return [{ dateDebut: debutMois, dateFin: finMois }]
    }

    // Normalise un Date (ou timestamp) à minuit LOCAL, pour éliminer
    // tout résidu d'heure venant d'une conversion UTC -> local
    const toMidnight = (msOrDate) => {
        const d = new Date(msOrDate)
        d.setHours(0, 0, 0, 0)
        return d
    }

    const joursCouvert = new Set()
    for (const sal of salairesEmploye) {
        const salDebut = toMidnight(Math.max(sal.datesp * 1000, debut.getTime()))
        const salFin = toMidnight(Math.min(sal.dateep * 1000, fin.getTime()))
        const cur = new Date(salDebut)
        while (cur <= salFin) {
            joursCouvert.add(dateToStr(cur))
            cur.setDate(cur.getDate() + 1)
        }
    }

    const intervalles = []
    let debutIntervalle = null
    const cur = new Date(debut)
    while (cur <= fin) {
        const strJour = dateToStr(cur)
        const estLibre = !joursCouvert.has(strJour)
        if (estLibre && debutIntervalle === null) {
            debutIntervalle = strJour
        } else if (!estLibre && debutIntervalle !== null) {
            const hier = new Date(cur)
            hier.setDate(hier.getDate() - 1)
            intervalles.push({ dateDebut: debutIntervalle, dateFin: dateToStr(hier) })
            debutIntervalle = null
        }
        cur.setDate(cur.getDate() + 1)
    }
    if (debutIntervalle !== null) {
        intervalles.push({ dateDebut: debutIntervalle, dateFin: finMois })
    }
    return intervalles
}

// ── Calculer le montant d'un intervalle avec majoration jours fériés ──
// tarifJour : montant journalier de base
// pctMajoration : pourcentage de majoration (ex: 100 = double paie)
// Retourne { montantTotal, joursOuvres, joursFeries, detail }

function calculerMontantIntervalle(dateDebut, dateFin, tarifJour, pctMajoration, samedi, dimanche, majWknd) {
    const feries = getJoursFeriesDansPeriode(dateDebut, dateFin)
    const feriesSet = new Set(feries.map(f => f.dateEffective))
    const stats = calculerJoursOuvres(dateDebut, dateFin)

    const tarifFerie = tarifJour * (1 + pctMajoration / 100)
    const tarifWeekend = tarifJour * (1 + majWknd / 100)
    let montantTotal = 0
    let nbFeries = 0
    let nbWeekend = 0

    // Itérer jour par jour pour calculer le montant exact
    const cur = new Date(dateDebut + 'T00:00:00')
    const fin = new Date(dateFin + 'T00:00:00')

    while (cur <= fin) {
        const jour = cur.getDay()
        const estWeekend = jour === 0 || jour === 6
        if (!estWeekend) {
            const strJour = dateToStr(cur)
            if (feriesSet.has(strJour)) {
                montantTotal += tarifFerie
                nbFeries++
            } else {
                montantTotal += tarifJour
            }
        } else {
            if ((jour === 6 && samedi == 1) || (jour === 0 && dimanche == 1)) {
                const strJour = dateToStr(cur)
                if (feriesSet.has(strJour)) {
                    console.log("La valeur max est : "+Math.max( tarifFerie,tarifWeekend))
                    montantTotal += Math.max( tarifFerie,tarifWeekend)
                    nbFeries++
                    nbWeekend++
                } else {
                    montantTotal += tarifWeekend
                    nbWeekend++
                }
            }
        }
        cur.setDate(cur.getDate() + 1)
    }

    return {
        montantTotal: Math.round(montantTotal),
        joursOuvres: stats.joursOuvres,
        joursFeries: nbFeries,
        joursWeekend:nbWeekend,
        feriesDetail: feries
    }
}

// ── Analyser : calcule l'aperçu pour tous les employés sélectionnés ──

async function handleAnalyse() {
    formError.value = ''
    apercu.value = []
    results.value = []

    if (!salaire.value.mois || !salaire.value.annee) {
        formError.value = 'Le mois et l\'année sont requis.'
        return
    }
    if (!salaire.value.montant || salaire.value.montant <= 0) {
        formError.value = 'Le salaire journalier doit être supérieur à 0.'
        return
    }

    analysing.value = true

    try {
        // Récupérer tous les salaires existants une seule fois
        const tousLesSalaires = await getAllSalaires()

        const debutMoisTs = toTimestamp(getDebutMois(salaire.value.mois, salaire.value.annee))
        const finMoisTs = toTimestamp(getFinMois(salaire.value.mois, salaire.value.annee))

        const selectedEmployes = employes.value.filter(e => selected.value.includes(e.id))

        for (const emp of selectedEmployes) {
            // Filtrer les salaires de cet employé qui chevauchent le mois
            const salairesEmploye = tousLesSalaires.filter(s =>
                String(s.fk_user) === String(emp.id) &&
                s.datesp <= finMoisTs &&
                s.dateep >= debutMoisTs
            )

            const intervalles = getIntervallesManquants(
                salaire.value.mois,
                salaire.value.annee,
                salairesEmploye
            )

            if (intervalles.length === 0) {
                // Mois entièrement couvert
                apercu.value.push({
                    nomEmploye: emp.lastname,
                    empId: emp.id,
                    couvert: true
                })
            } else {
                // Ajouter une ligne par intervalle
                for (const intv of intervalles) {
                    const calc = calculerMontantIntervalle(
                        intv.dateDebut,
                        intv.dateFin,
                        salaire.value.montant,
                        salaire.value.pourcentage,
                        salaire.value.samedi,
                        salaire.value.dimanche,
                        salaire.value.majWeekend
                    )
                    apercu.value.push({
                        nomEmploye: emp.lastname,
                        empId: emp.id,
                        couvert: false,
                        dateDebut: intv.dateDebut,
                        dateFin: intv.dateFin,
                        joursOuvres: calc.joursOuvres,
                        joursWeekend:calc.nbWeekend,
                        joursFeries: calc.joursFeries,
                        joursWeekend: calc.joursWeekend,
                        montantTotal: calc.montantTotal
                    })
                }
            }
        }
    } catch (e) {
        formError.value = `Erreur lors de l'analyse : ${e.message}`
        console.error(e)
    } finally {
        analysing.value = false
    }
}

// ── Générer : crée les salaires dans Dolibarr pour les intervalles trouvés ──

async function handleGenerate() {
    results.value = []
    generating.value = true

    for (const row of apercuAGenerer.value) {
        try {
            const payload = {
                fk_user: row.empId,
                label: `Salaire ${row.nomEmploye} — ${row.dateDebut} / ${row.dateFin}`,
                datesp: toTimestamp(row.dateDebut),
                dateep: toTimestamp(row.dateFin),
                amount: row.montantTotal,
                paye: 0,
                entity: 1
            }
            const id = await createSalaire(payload)
            results.value.push({
                ok: true,
                message: `✓ ${row.nomEmploye} — ${formatDateAff(row.dateDebut)} → ${formatDateAff(row.dateFin)} — ${formatAmount(row.montantTotal)} (id: ${id})`
            })
        } catch (e) {
            results.value.push({
                ok: false,
                message: `✗ ${row.nomEmploye} (${row.dateDebut} → ${row.dateFin}) : ${e.message}`
            })
        }
    }

    generating.value = false
    apercu.value = []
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

.weekend-options {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    margin: 0.4rem 0 0.6rem;
}

.weekend-options .check-label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--text-secondary, #4b5563);
    cursor: pointer;
    user-select: none;
}

.weekend-options .check-label input[type="checkbox"] {
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: var(--primary, #4f46e5);
    cursor: pointer;
}

.weekend-options .check-label:hover {
    color: var(--text-primary, #111827);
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

.check-label input[type="checkbox"] { width: 15px; height: 15px; accent-color: var(--color-primary); }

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