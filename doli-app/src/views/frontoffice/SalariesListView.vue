<template>
  <div class="salaries-page">
    <div class="page-header">
      <div>
        <h1>Liste des salariés</h1>
        <p class="page-subtitle">{{ employes.length }} salarié{{ employes.length > 1 ? 's' : '' }}</p>
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner"></span> Chargement...
    </div>

    <div v-else class="card table-card">
      <table v-if="employes.length > 0">
        <thead>
          <tr>
            <th>Nom</th>
            <th>Login</th>
            <th>Genre</th>
            <th>Poste</th>
            <th>Heures/sem.</th>
            <th>Détail</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="emp in employes" :key="emp.id">
            <td class="td-bold">{{ emp.lastname }}</td>
            <td>{{ emp.login }}</td>
            <td>
              <span :class="emp.gender === 'woman' ? 'tag tag-femme' : 'tag tag-homme'">
                {{ emp.gender === 'woman' ? 'Femme' : 'Homme' }}
              </span>
            </td>
            <td>{{ emp.job || '—' }}</td>
            <td>{{ parseFloat(emp.weeklyhours).toFixed(2) || '—' }}</td>
            <td>
              <RouterLink :to="`/frontoffice/salaries/${emp.id}`" class="btn-ghost btn-sm">
                Voir →
              </RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-state">
        <span class="empty-icon">👥</span>
        <p>Aucun salarié trouvé.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getEmployes } from '../../services/dolibarr.service.js'

const employes = ref([])
const loading = ref(false)

function estBissextile(annee){
    if(annee%4 ===0 && (annee%100!==0 || annee%400===0)){return true} 
    return false
}


onMounted(async () => {
  loading.value = true
  try {
    const all = await getEmployes()
    // Exclure l'admin (id=1)
    employes.value = all.filter(u => String(u.id) !== '1')
// console.log(estBissextile(2001))
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.salaries-page { display: flex; flex-direction: column; gap: 1.25rem; }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; }
.page-header h1 { font-size: 22px; font-weight: 700; }
.page-subtitle { color: var(--color-text-muted); font-size: 14px; margin-top: 0.2rem; }
.loading-state { display: flex; align-items: center; gap: 0.75rem; color: var(--color-text-muted); padding: 2rem; }
.spinner { width: 16px; height: 16px; border: 2px solid var(--color-border); border-top-color: var(--color-primary); border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }
.table-card { overflow-x: auto; padding: 0; }
th { font-size: 12px; padding: 0.9rem 1rem; }
td { padding: 0.85rem 1rem; font-size: 14px; }
.td-bold { font-weight: 600; }
.tag { display: inline-block; padding: 0.15rem 0.65rem; border-radius: 20px; font-size: 12px; font-weight: 600; }
.tag-homme { background: rgba(108,99,255,0.15); color: #a09bff; }
.tag-femme { background: rgba(233,30,140,0.15); color: #f06eb0; }
.btn-sm { padding: 0.3rem 0.7rem; font-size: 12px; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 3rem; color: var(--color-text-muted); }
.empty-icon { font-size: 32px; }
</style>