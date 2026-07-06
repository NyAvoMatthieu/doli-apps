<template>
  <div class="page">
    <h1 class="page__title">Tableau de bord</h1>

    <!-- Statistiques rapides -->
    <div class="stat-grid">
      <StatCard label="Total salaires" :value="totalSalaries" currency />
    </div>

    <!-- Graphiques extensibles : ajouter de nouveaux composants ici sans modifier la structure -->
    <div class="chart-grid">
      <SalaryByGenderChart :data="store.salaryByGender" :loading="store.loading" />
      <SalaryByMonthChart  :data="store.salaryByMonth"  :loading="store.loading" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useDashboardStore } from '@/stores/dashboardStore'
import StatCard from '@/components/shared/StatCard.vue'
import SalaryByGenderChart from '@/components/dashboard/SalaryByGenderChart.vue'
import SalaryByMonthChart from '@/components/dashboard/SalaryByMonthChart.vue'

const store = useDashboardStore()

onMounted(() => store.fetchAll())

const totalSalaries = computed(() =>
  store.salaryByMonth.reduce((sum, d) => sum + d.total, 0)
)
</script>
