<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="login-card__title">Back-office</h1>
      <p class="login-card__subtitle">Saisissez votre code d'accès</p>

      <form @submit.prevent="onSubmit" novalidate>
        <BaseInput
          v-model="code"
          label="Code d'accès"
          type="password"
          placeholder="••••••••"
          :error="error"
          required
          autofocus
        />
        <BaseButton type="submit" :loading="loading" class="login-card__submit">
          Accéder
        </BaseButton>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const code = ref('')
const loading = ref(false)
const error = ref('')

async function onSubmit() {
  if (!code.value) { error.value = 'Code requis'; return }
  loading.value = true
  error.value = ''
  try {
    await authStore.login(code.value)
    const redirect = route.query.redirect ?? '/backoffice/dashboard'
    router.push(redirect)
  } catch {
    error.value = 'Code incorrect. Veuillez réessayer.'
  } finally {
    loading.value = false
  }
}
</script>
