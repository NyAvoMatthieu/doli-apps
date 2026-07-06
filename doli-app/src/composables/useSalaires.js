import { ref, onMounted, computed } from 'vue'
import { getAllSalaires, getEmployes } from '../services/dolibarr.service.js'

export function useSalaires() {
  const salaires = ref([])
  const employes = ref([])
  const loading = ref(false)
  const error = ref(null)

  onMounted(async () => {
    if (salaires.value.length > 0) return
    loading.value = true
    try {
      const [s, e] = await Promise.all([getAllSalaires(), getEmployes()])
      salaires.value = s
      employes.value = e
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  })

  // Joint salaire + user pour avoir nom et genre
  function enrichi(sal) {
    // const emp = employes.value.find(e => e.id === sal.fk_user || e.id === String(sal.fk_user))
    const emp = employes.value.find(e =>
      String(e.id) === String(sal.fk_user)
    )
    return {
      ...sal,
      nom: emp?.lastname ?? `User ${sal.fk_user}`,
      genre: emp?.gender === 'woman' ? 'Femme' : 'Homme',
      poste: sal.label,
      salaire_brut: sal.amount,
      date_reglement: sal.dateep ? new Date(sal.dateep * 1000).toISOString().split('T')[0] : null
    }
  }

  const salairesEnrichis = computed(() => salaires.value.map(enrichi))

  return {
    salaires: salairesEnrichis,
    loading,
    error
  }
}