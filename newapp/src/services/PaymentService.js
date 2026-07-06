/**
 * PaymentService — paiements de salaires (partiels ou complets)
 */
import httpClient from '@/utils/httpClient'

const PaymentService = {
  /**
   * Récupère tous les paiements d'un salaire donné
   * @param {number} salaryId
   * @returns {Promise<SalaryPayment[]>}
   */
  getBySalary: (salaryId) => httpClient.get(`/salaries/${salaryId}/payments`),

  /**
   * Enregistre un paiement (partiel ou total) pour un salaire
   * @param {number} salaryId
   * @param {Omit<SalaryPayment, 'id'|'salaryId'>} payment
   * @returns {Promise<SalaryPayment>}
   */
  create: (salaryId, payment) =>
    httpClient.post(`/salaries/${salaryId}/payments`, payment),

  /**
   * Récupère un paiement par son identifiant
   * @param {number} id
   * @returns {Promise<SalaryPayment>}
   */
  getById: (id) => httpClient.get(`/payments/${id}`)
}

export default PaymentService
