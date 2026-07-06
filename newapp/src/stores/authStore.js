/**
 * AuthStore — état d'authentification global
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import AuthService from '@/services/AuthService'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(sessionStorage.getItem('auth_token') ?? null)
  const isAuthenticated = computed(() => !!token.value)

  /**
   * Tente l'authentification avec le code unique
   * @param {string} code
   */
  async function login(code) {
    const data = await AuthService.login(code)
    token.value = data.token
  }

  /**
   * Déconnecte l'utilisateur et nettoie l'état
   */
  async function logout() {
    await AuthService.logout()
    token.value = null
  }

  /**
   * Réinitialise l'état sans appel API (ex : expiration de token)
   */
  function clear() {
    token.value = null
    sessionStorage.removeItem('auth_token')
  }

  return { token, isAuthenticated, login, logout, clear }
})
