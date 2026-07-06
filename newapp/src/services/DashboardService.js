/**
 * DashboardService — agrégats et statistiques pour le tableau de bord
 */
import httpClient from '@/utils/httpClient'

const DashboardService = {
  /**
   * Montant total des salaires regroupés par genre
   * @returns {Promise<Array<{ gender: string, total: number }>>}
   */
  getSalaryByGender: () => httpClient.get('/dashboard/salary-by-gender'),

  /**
   * Montant des salaires regroupés par mois (date de règlement)
   * @param {{ year?: number }} options
   * @returns {Promise<Array<{ month: string, total: number }>>}
   */
  getSalaryByMonth: (options = {}) => {
    const params = options.year ? `?year=${options.year}` : ''
    return httpClient.get(`/dashboard/salary-by-month${params}`)
  }

  // Emplacement prévu pour les futures statistiques avancées :
  // getSalaryByDepartment, getPaymentRateByMonth, getUnpaidSalaries, etc.
}

export default DashboardService
