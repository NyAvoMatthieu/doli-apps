<template>
  <div class="layout-backoffice">
    <aside class="layout-backoffice__sidebar">
      <div class="sidebar__brand">NewApp BO</div>
      <nav class="sidebar__nav">
        <RouterLink to="/backoffice/dashboard" class="sidebar__link">
          📊 Tableau de bord
        </RouterLink>
        <RouterLink to="/backoffice/import" class="sidebar__link">
          📥 Import
        </RouterLink>
        <RouterLink to="/backoffice/reset" class="sidebar__link sidebar__link--danger">
          🗑️ Réinitialisation
        </RouterLink>
      </nav>
      <div class="sidebar__footer">
        <BaseButton variant="ghost" size="sm" @click="handleLogout">
          Déconnexion
        </BaseButton>
      </div>
    </aside>

    <div class="layout-backoffice__content">
      <main class="layout-backoffice__main">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import BaseButton from '@/components/base/BaseButton.vue'

const router = useRouter()
const authStore = useAuthStore()

async function handleLogout() {
  await authStore.logout()
  router.push({ name: 'login' })
}
</script>
