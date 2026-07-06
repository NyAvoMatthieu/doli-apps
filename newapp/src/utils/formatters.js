/**
 * Utilitaires de formatage — conversion, affichage, parsing
 */

/**
 * Convertit des centimes en euros affichables
 * @param {number} centimes
 * @param {string} locale
 * @returns {string}
 */
export function formatCurrency(centimes, locale = 'fr-FR') {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR'
  }).format(centimes / 100)
}

/**
 * Convertit un montant en euros vers des centimes
 * @param {number} euros
 * @returns {number}
 */
export function eurosToCentimes(euros) {
  return Math.round(euros * 100)
}

/**
 * Convertit des centimes en euros
 * @param {number} centimes
 * @returns {number}
 */
export function centimesToEuros(centimes) {
  return centimes / 100
}

/**
 * Formate une date ISO vers un affichage lisible
 * @param {string} isoDate - YYYY-MM-DD ou YYYY-MM
 * @param {string} locale
 * @returns {string}
 */
export function formatDate(isoDate, locale = 'fr-FR') {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: isoDate.length > 7 ? 'numeric' : undefined
  }).format(date)
}

/**
 * Formate un mois YYYY-MM en libellé court
 * @param {string} month - YYYY-MM
 * @param {string} locale
 * @returns {string}
 */
export function formatMonth(month, locale = 'fr-FR') {
  if (!month) return ''
  const [year, m] = month.split('-')
  const date = new Date(Number(year), Number(m) - 1, 1)
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date)
}

/**
 * Retourne le mois courant au format YYYY-MM
 * @returns {string}
 */
export function currentMonth() {
  return new Date().toISOString().slice(0, 7)
}
