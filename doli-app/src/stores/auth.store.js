import { defineStore } from 'pinia'
import { ref } from 'vue'

const CODE_SECRET = 'ADMIN2026'
const SESSION_KEY = 'doli_auth'

export const useAuthStore = defineStore('auth', () => {
  const isAuthenticated = ref(false)

  function login(code) {
    if (code === CODE_SECRET) {
      isAuthenticated.value = true
      sessionStorage.setItem(SESSION_KEY, '1')
      return true
    }
    return false
  }

  function logout() {
    isAuthenticated.value = false
    sessionStorage.removeItem(SESSION_KEY)
  }

  function checkSession() {
    if (sessionStorage.getItem(SESSION_KEY) === '1') {
      isAuthenticated.value = true
    }
  }

  return { isAuthenticated, login, logout, checkSession }
})
