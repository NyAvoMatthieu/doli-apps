/**
 * SalaryService — gestion des salaires
 */
import httpClient from '@/utils/httpClient'

const SalaryService = {
  /**
   * Récupère tous les salaires, avec filtres optionnels
   * @param {{ employeeId?: number, month?: string, status?: string }} filters
   * @returns {Promise<Salary[]>}
   */
  async getAll(filters = {}) {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') params.append(k, v)
    })
    const query = params.toString() ? `?${params}` : ''
    return httpClient.get(`/salaries${query}`)
  },

  /**
   * @param {number} id
   * @returns {Promise<Salary>}
   */
  getById: (id) => httpClient.get(`/salaries/${id}`),

  /**
   * Récupère les salaires d'un employé
   * @param {number} employeeId
   * @returns {Promise<Salary[]>}
   */
  getByEmployee: (employeeId) => httpClient.get(`/employees/${employeeId}/salaries`),

  /**
   * Crée un salaire
   * @param {Omit<Salary, 'id'|'status'|'remainingAmount'>} salary
   * @returns {Promise<Salary>}
   */
  create: (salary) => httpClient.post('/salaries', salary),

  /**
   * Met à jour un salaire
   * @param {number} id
   * @param {Partial<Salary>} salary
   * @returns {Promise<Salary>}
   */
  update: (id, salary) => httpClient.put(`/salaries/${id}`, salary)
}

export default SalaryService
