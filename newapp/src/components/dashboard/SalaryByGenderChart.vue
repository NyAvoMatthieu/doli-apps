<template>
  <ChartContainer
    title="Salaires par genre"
    :loading="loading"
    :isEmpty="!data.length"
  >
    <Doughnut :data="chartData" :options="chartOptions" />
  </ChartContainer>
</template>

<script setup>
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import ChartContainer from './ChartContainer.vue'
import { formatCurrency } from '@/utils/formatters'

ChartJS.register(ArcElement, Tooltip, Legend)

/**
 * @prop data - [{ gender: string, total: number }]
 */
const props = defineProps({
  data:    { type: Array, default: () => [] },
  loading: { type: Boolean, default: false }
})

const GENDER_LABELS = { M: 'Hommes', F: 'Femmes', OTHER: 'Autres' }
const GENDER_COLORS = { M: '#4A90D9', F: '#E87C6E', OTHER: '#A8B8C8' }

const chartData = computed(() => ({
  labels: props.data.map(d => GENDER_LABELS[d.gender] ?? d.gender),
  datasets: [{
    data: props.data.map(d => d.total),
    backgroundColor: props.data.map(d => GENDER_COLORS[d.gender] ?? '#ccc')
  }]
}))

const chartOptions = {
  responsive: true,
  plugins: {
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${formatCurrency(ctx.raw)}`
      }
    }
  }
}
</script>
