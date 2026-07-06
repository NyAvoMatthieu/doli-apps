<template>
  <div class="dashboard">
    <div class="page-header">
      <div>
        <h1>Dashboard RH</h1>
        <p class="page-subtitle">Vue d'ensemble de la masse salariale</p>
      </div>
      <button class="btn-ghost" @click="logout">Déconnexion</button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner"></span> Chargement des données...
    </div>

    <template v-else>
      <!-- KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card card">
          <div class="kpi-label">Total salariés</div>
          <div class="kpi-value">{{ totalSalaries }}</div>
        </div>
        <div class="kpi-card card">
          <div class="kpi-label">Masse salariale totale</div>
          <div class="kpi-value">{{ formatAmount(totalMasse) }}</div>
        </div>
        <div class="kpi-card card">
          <div class="kpi-label">Salaire moyen</div>
          <div class="kpi-value">
            {{ totalSalaries > 0 ? formatAmount(totalMasse / totalSalaries) : '—' }}
          </div>
        </div>
      </div>

      <!-- Charts -->
      <div class="charts-grid">
        <div class="card chart-card">
          <h2 class="chart-title">Masse salariale par genre</h2>
          <SalaireParGenreChart :data="salaireParGenre" />
          <div class="genre-legend">
            <div class="legend-item">
              <span class="dot dot-homme"></span>
              Hommes : {{ formatAmount(salaireParGenre.Homme) }}
            </div>
            <div class="legend-item">
              <span class="dot dot-femme"></span>
              Femmes : {{ formatAmount(salaireParGenre.Femme) }}
            </div>
          </div>
        </div>

        <div class="card chart-card chart-card-wide">
          <h2 class="chart-title">Masse salariale par mois</h2>
          <SalaireParMoisChart :data="salaireParMois" />
        </div>
      </div>

      <!-- Quick table -->
      <div class="card">
        <h2 class="section-title">Derniers enregistrements</h2>
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Genre</th>
              <th>Poste</th>
              <th>Salaire brut</th>
              <th>Date règlement</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in salaires.slice(0, 5)" :key="s.id">
              <td>{{ getNom(s.fk_user) }}</td>
              <td>
                <span :class="getGenre(s.fk_user) === 'Femme' ? 'tag tag-femme' : 'tag tag-homme'">
                  {{ getGenre(s.fk_user) }}
                </span>
              </td>
              <td>{{ s.label }}</td>
              <td>{{ formatAmount(s.amount) }}</td>
              <td>{{ formatDate(s.dateep) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuth } from '../../composables/useAuth.js'
import { useDashboard } from '../../composables/useDashboard.js'
import SalaireParGenreChart from '../../components/charts/SalaireParGenreChart.vue'
import SalaireParMoisChart from '../../components/charts/SalaireParMoisChart.vue'

const { logout } = useAuth()
const { salaires, employeMap, loading, salaireParGenre, salaireParMois, totalMasse, totalSalaries } = useDashboard()

function formatAmount(val) {
  return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 0 }).format(val) + ' MGA'
}

function formatDate(ts) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleDateString('fr-FR')
}

function getNom(fk_user) {
  const emp = employeMap.value[fk_user]
  return emp ? emp.lastname : `User ${fk_user}`
}

function getGenre(fk_user) {
  const emp = employeMap.value[fk_user]
  return emp?.gender === 'woman' ? 'Femme' : 'Homme'
}
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.page-header h1 {
  font-size: 22px;
  font-weight: 700;
}

.page-subtitle {
  color: var(--color-text-muted);
  font-size: 14px;
  margin-top: 0.2rem;
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--color-text-muted);
  padding: 2rem;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.kpi-card {
  text-align: center;
  padding: 1.25rem;
}

.kpi-label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
  margin-bottom: 0.4rem;
}

.kpi-value {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-primary);
}

.charts-grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 1rem;
}

.chart-card {
  padding: 1.5rem;
}

.chart-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 1rem;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 1rem;
}

.genre-legend {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 1rem;
  font-size: 13px;
  color: var(--color-text-muted);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.dot-homme {
  background: #6c63ff;
}

.dot-femme {
  background: #e91e8c;
}

.tag {
  display: inline-block;
  padding: 0.15rem 0.6rem;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.tag-homme {
  background: rgba(108, 99, 255, 0.15);
  color: #a09bff;
}

.tag-femme {
  background: rgba(233, 30, 140, 0.15);
  color: #f06eb0;
}

@media (max-width: 768px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }

  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
