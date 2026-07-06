/**
 * ImportService — import de fichiers CSV et ZIP
 *
 * Conçu pour être extensible : chaque méthode accepte un FormData
 * afin de prendre en charge n'importe quel type de fichier à l'avenir.
 */
import httpClient from '@/utils/httpClient'

const ImportService = {
  /**
   * Importe un fichier CSV d'employés
   * @param {File} file
   * @returns {Promise<ImportResult>}
   */
  importEmployeesCsv(file) {
    const form = new FormData()
    form.append('file', file)
    return httpClient.upload('/import/employees/csv', form)
  },

  /**
   * Importe un fichier CSV de salaires
   * @param {File} file
   * @returns {Promise<ImportResult>}
   */
  importSalariesCsv(file) {
    const form = new FormData()
    form.append('file', file)
    return httpClient.upload('/import/salaries/csv', form)
  },

  /**
   * Importe un fichier ZIP contenant les photos des employés
   * @param {File} file
   * @returns {Promise<ImportResult>}
   */
  importPhotosZip(file) {
    const form = new FormData()
    form.append('file', file)
    return httpClient.upload('/import/photos/zip', form)
  }
}

export default ImportService
