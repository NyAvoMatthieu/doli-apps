<template>
  <div class="login-page">
    <div class="login-card card">
      <div class="login-header">
        <span class="login-icon">◈</span>
        <h1>Doli App</h1>
        <p class="subtitle">Accès backoffice</p>
      </div>

      <div class="form-group">
        <label for="code">Code secret</label>
        <input
          id="code"
          v-model="code"
          type="password"
          placeholder="••••••••"
          @keyup.enter="handleLogin"
          autocomplete="current-password"
        />
      </div>

      <div v-if="errorMsg" class="alert alert-error">
        {{ errorMsg }}
      </div>

      <button class="btn-primary btn-full" @click="handleLogin" :disabled="loading">
        {{ loading ? 'Vérification...' : 'Accéder au backoffice' }}
      </button>

      <p class="hint">Code par défaut : <code>ADMIN2026</code></p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../../composables/useAuth.js'

const { login, isAuthenticated } = useAuth()
const router = useRouter()

const code = ref('ADMIN2026')
const errorMsg = ref('')
const loading = ref(false)

onMounted(() => {
  if (isAuthenticated.value) {
    router.push({ name: 'Dashboard' })
  }
})

async function handleLogin() {
  errorMsg.value = ''
  loading.value = true
  await new Promise(r => setTimeout(r, 300))
  const ok = login(code.value)
  loading.value = false
  if (ok) {
    router.push({ name: 'Dashboard' })
  } else {
    errorMsg.value = 'Code incorrect. Veuillez réessayer.'
    code.value = ''
  }
}
</script>

<style scoped>
.login-page {
  min-height: calc(100vh - 58px);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: -2rem;
  background: var(--color-bg);
}

.login-card {
  width: 100%;
  max-width: 400px;
  padding: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.login-header {
  text-align: center;
  margin-bottom: 0.5rem;
}

.login-icon {
  font-size: 36px;
  color: var(--color-primary);
  display: block;
  margin-bottom: 0.5rem;
}

.login-header h1 {
  font-size: 22px;
  font-weight: 700;
}

.subtitle {
  color: var(--color-text-muted);
  font-size: 14px;
  margin-top: 0.25rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.alert {
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  font-size: 14px;
}

.alert-error {
  background: rgba(231,76,60,0.12);
  color: var(--color-danger);
  border: 1px solid rgba(231,76,60,0.3);
}

.btn-full {
  width: 100%;
  padding: 0.8rem;
  font-size: 15px;
  font-weight: 600;
}

.btn-full:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.hint {
  text-align: center;
  font-size: 12px;
  color: var(--color-text-muted);
}

.hint code {
  background: var(--color-surface-2);
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  font-size: 12px;
  color: var(--color-primary);
}
</style>
