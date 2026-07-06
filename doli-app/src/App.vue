<template>
  <div id="app-root">
    <AppNavBar />
    <main class="main-content">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import AppNavBar from './components/AppNavBar.vue'
import { useAuthStore } from './stores/auth.store.js'

const authStore = useAuthStore()
onMounted(() => {
  authStore.checkSession()
})
</script>

<style>
:root {
  --color-bg: #0f1117;
  --color-surface: #1a1d27;
  --color-surface-2: #22263a;
  --color-primary: #6c63ff;
  --color-primary-hover: #5a52e0;
  --color-danger: #e74c3c;
  --color-danger-hover: #c0392b;
  --color-success: #2ecc71;
  --color-warning: #f39c12;
  --color-text: #e8e8f0;
  --color-text-muted: #8b8fa8;
  --color-border: #2e3250;
  --radius: 10px;
  --shadow: 0 4px 24px rgba(0,0,0,0.4);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background-color: var(--color-bg);
  color: var(--color-text);
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
  font-size: 15px;
  line-height: 1.6;
}

#app-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}

a {
  color: var(--color-primary);
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

button {
  cursor: pointer;
  font-family: inherit;
  font-size: 14px;
  border: none;
  border-radius: var(--radius);
  padding: 0.6rem 1.2rem;
  transition: background 0.2s, transform 0.1s;
}

button:active {
  transform: scale(0.98);
}

input, select {
  font-family: inherit;
  font-size: 14px;
  background: var(--color-surface-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  color: var(--color-text);
  padding: 0.6rem 0.9rem;
  width: 100%;
  transition: border-color 0.2s;
}

input:focus, select:focus {
  outline: none;
  border-color: var(--color-primary);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  text-align: left;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--color-border);
}

th {
  color: var(--color-text-muted);
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

tr:hover td {
  background: var(--color-surface-2);
}

.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 1.5rem;
}

.btn-primary {
  background: var(--color-primary);
  color: #fff;
}
.btn-primary:hover { background: var(--color-primary-hover); }

.btn-danger {
  background: var(--color-danger);
  color: #fff;
}
.btn-danger:hover { background: var(--color-danger-hover); }

.btn-ghost {
  background: transparent;
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
}
.btn-ghost:hover { background: var(--color-surface-2); color: var(--color-text); }

.badge-success {
  background: rgba(46,204,113,0.15);
  color: var(--color-success);
  border-radius: 20px;
  padding: 0.2rem 0.7rem;
  font-size: 13px;
}

.badge-danger {
  background: rgba(231,76,60,0.15);
  color: var(--color-danger);
  border-radius: 20px;
  padding: 0.2rem 0.7rem;
  font-size: 13px;
}
</style>
