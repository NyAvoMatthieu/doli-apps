import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store.js'

const routes = [
  { path: '/', redirect: '/frontoffice/salaries' },

  // Backoffice
  {
    path: '/backoffice/login',
    name: 'Login',
    component: () => import('../views/backoffice/LoginView.vue')
  },
  {
    path: '/backoffice/dashboard',
    name: 'Dashboard',
    component: () => import('../views/backoffice/DashboardTableView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/backoffice/import',
    name: 'Import',
    component: () => import('../views/backoffice/ImportView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/backoffice/reset',
    name: 'Reset',
    component: () => import('../views/backoffice/ResetView.vue'),
    meta: { requiresAuth: true }
  },

  // Frontoffice
  {
    path: '/frontoffice/salaries',
    name: 'SalariesList',
    component: () => import('../views/frontoffice/SalariesListView.vue')
  },
  {
    path: '/frontoffice/salaire/new',
    name: 'SalaireNew',
    component: () => import('../views/frontoffice/SalaireFormView.vue')
  },
  {
    path: '/frontoffice/salaries/:id',
    name: 'SalarieDetail',
    component: () => import('../views/frontoffice/SalarieDetailView.vue')
  },
  {
    path: '/backoffice/jours-feries',
    name: 'JoursFeries',
    component: () => import('../views/backoffice/JoursFeriesView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/frontoffice/generer',
    name: 'GenerateSalaire',
    component: () => import('../views/frontoffice/GenerateSalaireView.vue')
  },
  {
    path: '/frontoffice/genererMois',
    name: 'GenerateSalaireMois',
    component: () => import('../views/frontoffice/GenerateSalaireMoisView.vue')
  },
  {
    path: '/frontoffice/genererPaiement',
    name: 'GeneratePaiement',
    component: () => import('../views/frontoffice/GeneratePaiementView.vue')
  },
  {
    path: '/frontoffice/salaries/:id/payer',
    name: 'PayerSalaire',
    component: () => import('../views/frontoffice/PayerSalaireView.vue')
  },
  {
    path: '/frontoffice/resume',
    name: 'Resume',
    component: () => import('../views/frontoffice/ResumeView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next({ name: 'Login' })
  } else {
    next()
  }
})

export default router
