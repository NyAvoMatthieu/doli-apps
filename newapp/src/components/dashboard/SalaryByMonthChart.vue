<template>
  <ChartContainer
    title="Salaires par mois (date de règlement)"
    :loading="loading"
    :isEmpty="!data.length"
  >
    <Bar :data="chartData" :options="chartOptions" />
  </ChartContainer>
</template>

<script setup>
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
import ChartContainer from './ChartContainer.vue'
import { formatMonth, formatCurrency } from '@/utils/formatters'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

/**
 * @prop data - [{ month: string, total: number }]
 */
const props = defineProps({
  data:    { type: Array, default: () => [] },
  loading: { type: Boolean, default: false }
})

const chartData = computed(() => ({
  labels: props.data.map(d => formatMonth(d.month)),
  datasets: [{
    label: 'Montant (€)',
    data: props.data.map(d => d.total / 100),
    backgroundColor: '#4A90D9'
  }]
}))

const chartOptions = {
  responsive: true,
  plugins: {
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${formatCurrency(ctx.raw * 100)}`
      }
    }
  }
}
</script>
