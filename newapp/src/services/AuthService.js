/**
 * AuthService — authentification par code unique (sans login classique)
 */
import httpClient from '@/utils/httpClient'

const AuthService = {
  /**
   * Vérifie le code unique et récupère un token de session
   * @param {string} code
   * @returns {Promise<{ token: string }>}
   */
  async login(code) {
    const data = await httpClient.post('/auth/login', { code })
    sessionStorage.setItem('auth_token', data.token)
    return data
  },

  /**
   * Invalide la session courante
   * @returns {Promise<void>}
   */
  async logout() {
    try {
      await httpClient.post('/auth/logout', {})
    } finally {
      sessionStorage.removeItem('auth_token')
    }
  },

  /**
   * Indique si l'utilisateur possède un token en session
   * @returns {boolean}
   */
  isAuthenticated() {
    return !!sessionStorage.getItem('auth_token')
  }
}

export default AuthService
