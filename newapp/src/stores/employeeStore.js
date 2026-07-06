/**
 * EmployeeStore — liste et sélection des employés
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import EmployeeService from '@/services/EmployeeService'

export const useEmployeeStore = defineStore('employee', () => {
  /** @type {import('vue').Ref<import('@/models/Employee').Employee[]>} */
  const employees = ref([])
  const selectedEmployee = ref(null)
  const loading = ref(false)
  const error = ref(null)

  const total = computed(() => employees.value.length)

  /**
   * Charge la liste complète ou filtrée des employés
   * @param {Object} filters
   */
  async function fetchAll(filters = {}) {
    loading.value = true
    error.value = null
    try {
      employees.value = await EmployeeService.getAll(filters)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  /**
   * Charge un employé par ID et le définit comme sélectionné
   * @param {number} id
   */
  async function fetchById(id) {
    loading.value = true
    error.value = null
    try {
      selectedEmployee.value = await EmployeeService.getById(id)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  /** Vide la sélection courante */
  function clearSelected() {
    selectedEmployee.value = null
  }

  return {
    employees,
    selectedEmployee,
    loading,
    error,
    total,
    fetchAll,
    fetchById,
    clearSelected
  }
})
