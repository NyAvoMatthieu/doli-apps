/**
 * Statuts possibles d'un salaire
 */
export const SALARY_STATUS = Object.freeze({
  PENDING: 'PENDING',       // En attente de paiement
  PARTIAL: 'PARTIAL',       // Partiellement payé
  PAID: 'PAID',             // Entièrement payé
  CANCELLED: 'CANCELLED'   // Annulé
})

/**
 * Modèle Salary
 * @typedef {Object} Salary
 * @property {number|null} id
 * @property {number|null} employeeId
 * @property {string} month           - Format YYYY-MM
 * @property {number} amount          - Montant brut (centimes)
 * @property {SALARY_STATUS} status
 * @property {number} remainingAmount - Montant restant à payer (centimes)
 */

/**
 * Crée un Salary avec des valeurs par défaut
 * @param {Partial<Salary>} data
 * @returns {Salary}
 */
export function createSalary(data = {}) {
  return {
    id: data.id ?? null,
    employeeId: data.employeeId ?? null,
    month: data.month ?? '',
    amount: data.amount ?? 0,
    status: data.status ?? SALARY_STATUS.PENDING,
    remainingAmount: data.remainingAmount ?? data.amount ?? 0
  }
}

/**
 * Vérifie si un salaire est entièrement payé
 * @param {Salary} salary
 * @returns {boolean}
 */
export function isSalaryFullyPaid(salary) {
  return salary.status === SALARY_STATUS.PAID || salary.remainingAmount <= 0
}

/**
 * Calcule le montant déjà payé
 * @param {Salary} salary
 * @returns {number}
 */
export function getPaidAmount(salary) {
  return salary.amount - salary.remainingAmount
}
