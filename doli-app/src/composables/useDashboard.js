import { ref, computed, onMounted } from 'vue'
import { getAllSalaires, getEmployes } from '../services/dolibarr.service.js'

export function useDashboard() {
    const salaires = ref([])
    const employes = ref([])
    const loading = ref(false)
    const error = ref(null)

    onMounted(async () => {
        loading.value = true
        try {
            const [s, e] = await Promise.all([getAllSalaires(), getEmployes()])
            salaires.value = Array.isArray(s) ? s : []
            employes.value = Array.isArray(e) ? e : []
        } catch (err) {
            error.value = err.message
        } finally {
            loading.value = false
        }
    })

    // Dolibarr : genre est sur l'user, pas sur le salaire
    // On joint salaire → user via fk_user
    const employeMap = computed(() => {
        const map = {}
        for (const e of employes.value) map[e.id] = e
        return map
    })

    const salaireParGenre = computed(() => {
        const result = { Homme: 0, Femme: 0 }
        for (const s of salaires.value) {
            const emp = employeMap.value[s.fk_user]
            // gender Dolibarr : 'man' | 'woman' | '' 
            const genre = emp?.gender === 'woman' ? 'Femme' : 'Homme'
            result[genre] += Number(s.amount) || 0
        }
        return result
    })

    const salaireParMois = computed(() => {
        const map = {}
        for (const s of salaires.value) {
            // dateep = timestamp Unix (date de fin = date règlement)
            if (!s.dateep) continue
            const date = new Date(s.dateep * 1000)
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
            const label = date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })
            if (!map[key]) map[key] = { mois: label, total: 0, key }
            map[key].total += Number(s.amount) || 0
        }
        return Object.values(map).sort((a, b) => a.key.localeCompare(b.key))
    })

    const totalMasse = computed(() =>
        salaires.value.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    )

    // const totalSalaries = computed(() => salaires.value.length)
    const totalSalaries = computed(() => {
        const ids = new Set(salaires.value.map(s => String(s.fk_user)))
        return ids.size
    })

    return { salaires, employes, employeMap, loading, error, salaireParGenre, salaireParMois, totalMasse, totalSalaries }
}