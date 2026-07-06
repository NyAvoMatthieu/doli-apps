/**
 * DashboardStore — données agrégées du tableau de bord
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import DashboardService from '@/services/DashboardService'

export const useDashboardStore = defineStore('dashboard', () => {
  /** @type {import('vue').Ref<Array<{ gender: string, total: number }>>} */
  const salaryByGender = ref([])

  /** @type {import('vue').Ref<Array<{ month: string, total: number }>>} */
  const salaryByMonth = ref([])

  const loading = ref(false)
  const error = ref(null)

  /**
   * Charge toutes les données du dashboard en parallèle
   * @param {{ year?: number }} options
   */
  async function fetchAll(options = {}) {
    loading.value = true
    error.value = null
    try {
      const [byGender, byMonth] = await Promise.all([
        DashboardService.getSalaryByGender(),
        DashboardService.getSalaryByMonth(options)
      ])
      salaryByGender.value = byGender
      salaryByMonth.value = byMonth
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  return { salaryByGender, salaryByMonth, loading, error, fetchAll }
})
