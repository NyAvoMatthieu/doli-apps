/**
 * SalaryStore — salaires et paiements associés
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import SalaryService from '@/services/SalaryService'
import PaymentService from '@/services/PaymentService'

export const useSalaryStore = defineStore('salary', () => {
  const salaries = ref([])
  const selectedSalary = ref(null)
  const payments = ref([])   // paiements du salaire sélectionné
  const loading = ref(false)
  const error = ref(null)

  async function fetchAll(filters = {}) {
    loading.value = true
    error.value = null
    try {
      salaries.value = await SalaryService.getAll(filters)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  async function fetchById(id) {
    loading.value = true
    error.value = null
    try {
      selectedSalary.value = await SalaryService.getById(id)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  /**
   * Crée un salaire et l'ajoute au store
   * @param {Object} salaryData
   * @returns {Promise<Salary>}
   */
  async function createSalary(salaryData) {
    const created = await SalaryService.create(salaryData)
    salaries.value.push(created)
    return created
  }

  /**
   * Charge les paiements du salaire sélectionné
   * @param {number} salaryId
   */
  async function fetchPayments(salaryId) {
    loading.value = true
    error.value = null
    try {
      payments.value = await PaymentService.getBySalary(salaryId)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  /**
   * Enregistre un paiement et rafraîchit le salaire
   * @param {number} salaryId
   * @param {Object} paymentData
   * @returns {Promise<SalaryPayment>}
   */
  async function addPayment(salaryId, paymentData) {
    const payment = await PaymentService.create(salaryId, paymentData)
    payments.value.push(payment)
    // Rafraîchit le salaire pour avoir remainingAmount à jour
    await fetchById(salaryId)
    return payment
  }

  function clearSelected() {
    selectedSalary.value = null
    payments.value = []
  }

  return {
    salaries,
    selectedSalary,
    payments,
    loading,
    error,
    fetchAll,
    fetchById,
    createSalary,
    fetchPayments,
    addPayment,
    clearSelected
  }
})
