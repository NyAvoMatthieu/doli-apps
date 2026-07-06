/**
 * Modèle ImportResult — résultat d'une opération d'import
 * @typedef {Object} ImportResult
 * @property {number} imported    - Nombre d'enregistrements importés avec succès
 * @property {string[]} errors    - Messages d'erreur bloquants
 * @property {string[]} warnings  - Avertissements non bloquants
 */

/**
 * Crée un ImportResult vide
 * @param {Partial<ImportResult>} data
 * @returns {ImportResult}
 */
export function createImportResult(data = {}) {
  return {
    imported: data.imported ?? 0,
    errors: data.errors ?? [],
    warnings: data.warnings ?? []
  }
}

/**
 * Vérifie si l'import s'est terminé sans erreur bloquante
 * @param {ImportResult} result
 * @returns {boolean}
 */
export function isImportSuccessful(result) {
  return result.errors.length === 0
}
