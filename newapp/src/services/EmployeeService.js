/**
 * EmployeeService — CRUD et recherche des employés
 */
import httpClient from '@/utils/httpClient'

/**
 * @typedef {Object} EmployeeFilters
 * @property {string} [search]      - Recherche textuelle (nom, prénom)
 * @property {string} [gender]      - 'M' | 'F' | 'OTHER'
 * @property {string} [department]  - Département exact
 */

const EmployeeService = {
  /**
   * Récupère la liste des employés avec filtres optionnels
   * @param {EmployeeFilters} filters
   * @returns {Promise<Employee[]>}
   */
  async getAll(filters = {}) {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '') params.append(key, val)
    })
    const query = params.toString() ? `?${params}` : ''
    return httpClient.get(`/employees${query}`)
  },

  /**
   * Récupère un employé par son identifiant
   * @param {number} id
   * @returns {Promise<Employee>}
   */
  getById: (id) => httpClient.get(`/employees/${id}`),

  /**
   * Crée un nouvel employé
   * @param {Omit<Employee, 'id'>} employee
   * @returns {Promise<Employee>}
   */
  create: (employee) => httpClient.post('/employees', employee),

  /**
   * Met à jour un employé existant
   * @param {number} id
   * @param {Partial<Employee>} employee
   * @returns {Promise<Employee>}
   */
  update: (id, employee) => httpClient.put(`/employees/${id}`, employee),

  /**
   * Supprime un employé
   * @param {number} id
   * @returns {Promise<void>}
   */
  delete: (id) => httpClient.delete(`/employees/${id}`)
}

export default EmployeeService
