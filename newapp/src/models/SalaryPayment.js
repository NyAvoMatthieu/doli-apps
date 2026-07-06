/**
 * Méthodes de paiement disponibles
 */
export const PAYMENT_METHODS = Object.freeze({
  BANK_TRANSFER: 'BANK_TRANSFER',
  CASH: 'CASH',
  CHECK: 'CHECK'
})

export const PAYMENT_METHOD_LABELS = Object.freeze({
  BANK_TRANSFER: 'Virement bancaire',
  CASH: 'Espèces',
  CHECK: 'Chèque'
})

/**
 * Modèle SalaryPayment
 * @typedef {Object} SalaryPayment
 * @property {number|null} id
 * @property {number|null} salaryId
 * @property {number} amount          - Montant payé (centimes)
 * @property {string} paymentDate     - Format YYYY-MM-DD
 * @property {PAYMENT_METHODS} paymentMethod
 */

/**
 * Crée un SalaryPayment avec des valeurs par défaut
 * @param {Partial<SalaryPayment>} data
 * @returns {SalaryPayment}
 */
export function createSalaryPayment(data = {}) {
  return {
    id: data.id ?? null,
    salaryId: data.salaryId ?? null,
    amount: data.amount ?? 0,
    paymentDate: data.paymentDate ?? new Date().toISOString().split('T')[0],
    paymentMethod: data.paymentMethod ?? PAYMENT_METHODS.BANK_TRANSFER
  }
}
