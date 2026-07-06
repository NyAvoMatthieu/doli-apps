/**
 * Modèle Employee
 * @typedef {Object} Employee
 * @property {number|null} id
 * @property {string} firstname
 * @property {string} lastname
 * @property {'M'|'F'|'OTHER'} gender
 * @property {string|null} photo       - URL ou chemin vers la photo
 * @property {string} department
 */

/**
 * Crée un Employee avec des valeurs par défaut
 * @param {Partial<Employee>} data
 * @returns {Employee}
 */
export function createEmployee(data = {}) {
  return {
    id: data.id ?? null,
    firstname: data.firstname ?? '',
    lastname: data.lastname ?? '',
    gender: data.gender ?? 'M',
    photo: data.photo ?? null,
    department: data.department ?? ''
  }
}

/**
 * Retourne le nom complet de l'employé
 * @param {Employee} employee
 * @returns {string}
 */
export function getFullName(employee) {
  return `${employee.firstname} ${employee.lastname}`.trim()
}
