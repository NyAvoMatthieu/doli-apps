import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.store.js'

export function useAuth() {
  const authStore = useAuthStore()
  const router = useRouter()

  const isAuthenticated = computed(() => authStore.isAuthenticated)

  function login(code) {
    return authStore.login(code)
  }

  function logout() {
    authStore.logout()
    router.push({ name: 'Login' })
  }

  return { isAuthenticated, login, logout }
}
