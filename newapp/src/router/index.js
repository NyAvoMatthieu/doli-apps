import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'

// ─── Layouts ─────────────────────────────────────────────────────────────────
const PublicLayout = () => import('@/components/layout/PublicLayout.vue')
const BackOfficeLayout = () => import('@/components/layout/BackOfficeLayout.vue')

// ─── Pages BackOffice ─────────────────────────────────────────────────────────
const LoginPage = () => import('@/pages/backoffice/LoginPage.vue')
const DashboardPage = () => import('@/pages/backoffice/DashboardPage.vue')
const ImportPage = () => import('@/pages/backoffice/ImportPage.vue')
const ResetPage = () => import('@/pages/backoffice/ResetPage.vue')

// ─── Pages FrontOffice ────────────────────────────────────────────────────────
const EmployeeListPage = () => import('@/pages/frontoffice/EmployeeListPage.vue')
const EmployeeDetailPage = () => import('@/pages/frontoffice/EmployeeDetailPage.vue')
const SalaryCreatePage = () => import('@/pages/frontoffice/SalaryCreatePage.vue')
const SalaryPaymentPage = () => import('@/pages/frontoffice/SalaryPaymentPage.vue')

const routes = [
  // ── Public ──────────────────────────────────────────────────────────────────
  {
    path: '/',
    component: PublicLayout,
    children: [
      {
        path: '',
        redirect: '/employees'
      },
      {
        path: 'employees',
        name: 'employee-list',
        component: EmployeeListPage,
        meta: { title: 'Salariés' }
      },
      {
        path: 'employees/:id',
        name: 'employee-detail',
        component: EmployeeDetailPage,
        meta: { title: 'Fiche salarié' }
      },
      {
        path: 'salaries/create',
        name: 'salary-create',
        component: SalaryCreatePage,
        meta: { title: 'Créer un salaire' }
      },
      {
        path: 'salaries/:id/payment',
        name: 'salary-payment',
        component: SalaryPaymentPage,
        meta: { title: 'Payer un salaire' }
      }
    ]
  },

  // ── Login (hors BackOffice layout) ──────────────────────────────────────────
  {
    path: '/backoffice/login',
    name: 'login',
    component: LoginPage,
    meta: { title: 'Connexion', guestOnly: true }
  },

  // ── BackOffice (protégé) ─────────────────────────────────────────────────────
  {
    path: '/backoffice',
    component: BackOfficeLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/backoffice/dashboard'
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardPage,
        meta: { title: 'Tableau de bord' }
      },
      {
        path: 'import',
        name: 'import',
        component: ImportPage,
        meta: { title: 'Import' }
      },
      {
        path: 'reset',
        name: 'reset',
        component: ResetPage,
        meta: { title: 'Réinitialisation' }
      }
    ]
  },

  // ── Fallback ──────────────────────────────────────────────────────────────
  {
    path: '/:pathMatch(.*)*',
    redirect: '/employees'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// ─── Navigation Guard ─────────────────────────────────────────────────────────
router.beforeEach((to) => {
  const auth = useAuthStore()

  // Route protégée et utilisateur non authentifié → login
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // Route réservée aux invités (login) si déjà authentifié → dashboard
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  // Mise à jour du titre de la page
  if (to.meta.title) {
    document.title = `${to.meta.title} — NewApp`
  }

  return true
})

export default router
