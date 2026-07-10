<template>
    <div>
        <table>
            <thead>
                <tr>
                    <th>Mois</th>
                    <th v-for="emp in employes" :key="emp.id">{{ getEmployeNom(emp.id) }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in resumeTableau" :key="row.annee + '-' + row.mois">
                    <td>{{ row.label }}</td>
                    <td v-for="emp in employes" :key="emp.id">
                        <a href="#" @click.prevent="afficherDetailPaiement(emp, row)">
                            {{ row.cells[emp.id].reste }} Ar
                        </a>
                    </td>
                </tr>
            </tbody>
            <tfoot>
                <tr>
                    <td>Total</td>
                    <td v-for="emp in employes" :key="emp.id">
                        {{ totauxParEmploye[emp.id] }} Ar
                    </td>
                </tr>
            </tfoot>
        </table>

        <div v-if="detail">
            <p>{{ detail.nom }} — {{ detail.mois }}</p>
            <p>Montant à payer : {{ detail.montantDu }} Ar</p>
            <p>Déjà payé : {{ detail.dejaPaye }} Ar</p>
            <ul>
                <li v-for="(p, i) in detail.paiements" :key="i">
                    Salaire #{{ p.salaireId }} — {{ formatDateAff ? formatDateAff(p.date) : p.date }} : {{ p.amount }}
                    Ar
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
    getEmployes,
    getAllSalaires,
    getAllPayments,
    getPaymentsBySalaire, // GET /salaries/payments?limit=500 puis filtre par fk_salary
    createPaiement        // POST /salaries/{id}/payments — attend { date, amount }
} from '../../services/dolibarr.service.js'
import { useDashboard } from '../../composables/useDashboard.js'

const loading = ref(false)
const employes = ref([])
const salaires = ref([])

const resumeParEmploye = ref([])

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

function formatDateAff(str) {
    if (!str) return '—'
    return new Date(str + 'T00:00:00').toLocaleDateString('fr-FR')
}

function toTimestamp(dateStr) {
    if (!dateStr) return null
    // Date.UTC avec composants explicites : aucune ambiguïté de parsing,
    // contrairement à new Date(string) qui dépend du fuseau local
    // (ou d'un format ISO mal supporté selon le moteur JS).
    const [y, m, d] = dateStr.split('-').map(Number)
    return Math.floor(Date.UTC(y, m - 1, d) / 1000)
}

function getEmploye(fkUser) {
    return employes.value.find(e => String(e.id) === String(fkUser))
}
function getEmployePoste(fkUser) {
    return getEmploye(fkUser)?.job || ''
}
function getEmployeNom(fkUser) {
    return getEmploye(fkUser)?.lastname || `Employé #${fkUser}`
}

const tableauMois = computed(() => {
    const map = {}
    for (const s of salaires.value) {
        if (!s.dateep) continue
        const date = new Date(s.dateep * 1000)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        const label = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
        if (!map[key]) map[key] = { mois: label, key, total: 0, nbFiches: 0 }
        map[key].total += parseFloat(s.amount || 0)
    }
    return Object.values(map).sort((a, b) => a.key.localeCompare(b.key))
})


async function getSalaireEmployeParMois(id, mois, annee) {
    const debutMoisTs = toTimestamp(getDebutMois(mois, annee))
    const finMoisTs = toTimestamp(getFinMois(mois, annee))
    const tousSalaires = await getAllSalaires()

    return tousSalaires
        .filter(s => s.datesp <= finMoisTs && s.dateep >= debutMoisTs && String(s.fk_user) === String(id)) // salaires qui chevauchent le mois choisi
        .sort((a, b) => a.datesp - b.datesp) // le plus ancien (date de début) en premier
}

// Calcul reste par employe par mois
// async function getResteAPayer(id, mois, annee) {
//     const salaires = await getSalaireEmployeParMois(id, mois, annee)
//     let totalReste = 0
//     for (const s of salaires) {
//         const paiementsExistants = await getPaymentsBySalaire(s.id) // filtre déjà par fk_salary côté service
//         const totalDejaPaye = paiementsExistants.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
//         const reste = (parseFloat(s.amount) || 0) - totalDejaPaye
//         totalReste += parseFloat(reste).toFixed(2)
//     }
//     return totalReste
// }

// Tableau
const resumeTableau = ref([])
const detail = ref(null)

const totauxParEmploye = computed(() => {
    const totaux = {}
    for (const emp of employes.value) {
        totaux[emp.id] = resumeTableau.value.reduce((sum, row) => sum + row.cells[emp.id].reste, 0)
    }
    return totaux
})

// async function construireResumeTableau() {
//     const rows = []
//     for (const m of tableauMois.value) {
//         const [annee, mois] = m.key.split('-').map(Number)
//         const cells = {}
//         for (const emp of employes.value) {
//             const salairesEmp = await getSalaireEmployeParMois(emp.id, mois, annee)
//             let montantDu = 0
//             let dejaPaye = 0
//             for (const s of salairesEmp) {
//                 montantDu += parseFloat(s.amount) || 0
//                 const paiements = await getPaymentsBySalaire(s.id)
//                 dejaPaye += paiements.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
//             }
//             cells[emp.id] = { montantDu, dejaPaye, reste: montantDu - dejaPaye }
//         }
//         rows.push({ mois, annee, label: m.mois, cells })
//     }
//     resumeTableau.value = rows
// }
async function construireResumeTableau() {
    // Charger tous les paiements UNE SEULE FOIS
    const tousPaiements = await getAllPayments()
    const paiementsMap = {}  // fk_salary → [paiements]
    for (const p of tousPaiements) {
        if (!paiementsMap[p.fk_salary]) paiementsMap[p.fk_salary] = []
        paiementsMap[p.fk_salary].push(p)
    }

    const rows = []
    for (const m of tableauMois.value) {
        const [annee, mois] = m.key.split('-').map(Number)
        const cells = {}

        for (const emp of employes.value) {
            const salairesEmp = await getSalaireEmployeParMois(emp.id, mois, annee)
            let montantDu = 0
            let dejaPaye = 0
            let paiementsEmploye = []

            for (const s of salairesEmp) {
                montantDu += parseFloat(s.amount)
                // Utiliser les paiements déjà chargés en mémoire
                const paiements = paiementsMap[s.id] || []
                dejaPaye += paiements.reduce((sum, p) => sum + parseFloat(p.amount), 0)
                paiementsEmploye.push(...paiements.map(pay => ({
                    salaireId: s.id,
                    date: pay.date,
                    amount: parseFloat(pay.amount) || 0
                })))
            }

            cells[emp.id] = { montantDu, dejaPaye, reste: montantDu - dejaPaye,paiements:paiementsEmploye }
        }
        rows.push({ mois, annee, label: m.mois, cells })
    }
    resumeTableau.value = rows
}

function afficherDetail(emp, row) {
    detail.value = {
        nom: getEmployeNom(emp.id),
        mois: row.label,
        montantDu: row.cells[emp.id].montantDu,
        dejaPaye: row.cells[emp.id].dejaPaye
    }
}

function afficherDetailPaiement(emp, row) {
    detail.value = {
        nom: getEmployeNom(emp.id),
        mois: row.label,
        montantDu: row.cells[emp.id].montantDu,
        dejaPaye: row.cells[emp.id].dejaPaye,
        paiements: row.cells[emp.id].paiements
    }
}

onMounted(async () => {
    loading.value = true
    try {
        const all = await getEmployes()
        employes.value = all.filter(u => String(u.id) !== '1')
        salaires.value = await getAllSalaires()
        // await chargerJoursFeries()
        // console.log(await getResteAPayer(144,2,2024))
        // const a = await generateIntervalleDate()
        // console.log(a.debut.getYear()+1900) // si getYear < 1000 => + 1900
        // console.log(tableauMois)
        await construireResumeTableau()
        // await chargerResteTotal()
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
})

</script>