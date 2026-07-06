<template>
  <nav class="navbar">
    <div class="navbar-brand">
      <RouterLink to="/" class="brand-link">
        <span class="brand-icon">◈</span>
        <span class="brand-name">Doli App</span>
      </RouterLink>
    </div>

    <div class="navbar-links">
      <RouterLink to="/frontoffice/salaries" class="nav-link">
        👥 Salariés
      </RouterLink>
      <RouterLink to="/frontoffice/salaire/new" class="nav-link">
        ＋ Nouveau salaire
      </RouterLink>
      <RouterLink to="/frontoffice/generer" class="nav-link">
        ⚡ Générer salaires
      </RouterLink>

      <div class="nav-separator"></div>

      <RouterLink to="/backoffice/dashboard" class="nav-link nav-back">
        📊 Dashboard
      </RouterLink>
      <RouterLink to="/backoffice/jours-feries" class="nav-link nav-back">
        📅 Jours fériés
      </RouterLink>
      <RouterLink to="/backoffice/import" class="nav-link nav-back">
        📥 Import
      </RouterLink>
      <RouterLink to="/backoffice/reset" class="nav-link nav-back nav-danger">
        🗑 Réinitialisation
      </RouterLink>
    </div>

    <div class="navbar-auth">
      <template v-if="isAuthenticated">
        <span class="auth-badge">● Backoffice</span>
        <button class="btn-ghost btn-sm" @click="logout">Déconnexion</button>
      </template>
      <template v-else>
        <RouterLink to="/backoffice/login" class="nav-link nav-back">
          🔒 Backoffice
        </RouterLink>
      </template>
    </div>
  </nav>
</template>

<script setup>
import { useAuth } from '../composables/useAuth.js'

const { isAuthenticated, logout } = useAuth()
</script>

<style scoped>
.navbar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0 2rem;
  height: 58px;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-brand {
  margin-right: 1rem;
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  text-decoration: none;
  color: var(--color-text);
}

.brand-icon {
  font-size: 20px;
  color: var(--color-primary);
}

.brand-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.navbar-links {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  flex: 1;
}

.nav-link {
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: background 0.15s, color 0.15s;
}

.nav-link:hover {
  background: var(--color-surface-2);
  color: var(--color-text);
  text-decoration: none;
}

.nav-link.router-link-active {
  background: rgba(108, 99, 255, 0.12);
  color: var(--color-primary);
}

.nav-back {
  color: var(--color-text-muted);
}

.nav-danger.router-link-active {
  background: rgba(231, 76, 60, 0.12);
  color: var(--color-danger);
}

.nav-separator {
  width: 1px;
  height: 20px;
  background: var(--color-border);
  margin: 0 0.5rem;
}

.navbar-auth {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-left: auto;
}

.auth-badge {
  font-size: 12px;
  color: var(--color-success);
  font-weight: 600;
}

.btn-sm {
  padding: 0.35rem 0.8rem;
  font-size: 13px;
}
</style>
