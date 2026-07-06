import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getSalaires, createSalaire, resetData } from '../services/sqlite.service.js'

export const useSalairesStore = defineStore('salaires', () => {
  const salaires = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchAll() {
    loading.value = true
    error.value = null
    try {
      const data = await getSalaires()
      salaires.value = data
    } catch (e) {
      error.value = e.message
      // Données de démo si l'API n'est pas disponible
      salaires.value = getDemoData()
    } finally {
      loading.value = false
    }
  }

  async function create(payload) {
    loading.value = true
    error.value = null
    try {
      const created = await createSalaire(payload)
      salaires.value.push(created)
      return created
    } catch (e) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  async function reset() {
    loading.value = true
    error.value = null
    try {
      await resetData()
      salaires.value = []
    } catch (e) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  function getDemoData() {
    return [
      { id: 1, nom: 'Rakoto', prenom: 'Jean', genre: 'Homme', poste: 'Développeur', salaire_brut: 1500000, date_reglement: '2026-01-31' },
      { id: 2, nom: 'Rabe',   prenom: 'Marie', genre: 'Femme', poste: 'Designer',   salaire_brut: 1200000, date_reglement: '2026-01-31' },
      { id: 3, nom: 'Rasoa',  prenom: 'Hery',  genre: 'Homme', poste: 'Chef projet', salaire_brut: 1800000, date_reglement: '2026-02-28' },
      { id: 4, nom: 'Nirina', prenom: 'Fara',  genre: 'Femme', poste: 'Comptable',  salaire_brut: 1100000, date_reglement: '2026-02-28' },
      { id: 5, nom: 'Andry',  prenom: 'Solo',  genre: 'Homme', poste: 'Analyste',   salaire_brut: 1350000, date_reglement: '2026-03-31' },
    ]
  }

  return { salaires, loading, error, fetchAll, create, reset }
})
