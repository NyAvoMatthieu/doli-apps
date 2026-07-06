/**
 * ResetService — réinitialisation des données applicatives
 */
import httpClient from '@/utils/httpClient'

const ResetService = {
  /**
   * Déclenche la réinitialisation complète des données côté backend
   * @returns {Promise<{ message: string }>}
   */
  resetAll: () => httpClient.delete('/admin/reset')
}

export default ResetService
