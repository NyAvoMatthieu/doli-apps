<template>
  <div class="chart-wrapper">
    <canvas ref="canvasRef"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { Chart, DoughnutController, ArcElement, Tooltip, Legend } from 'chart.js'

Chart.register(DoughnutController, ArcElement, Tooltip, Legend)

const props = defineProps({
  data: {
    type: Object,
    default: () => ({ Homme: 0, Femme: 0 })
  }
})

const canvasRef = ref(null)
let chartInstance = null

function formatAmount(val) {
  return new Intl.NumberFormat('fr-MG', { style: 'currency', currency: 'MGA', maximumFractionDigits: 0 }).format(val)
}

function buildChart() {
  if (chartInstance) chartInstance.destroy()
  chartInstance = new Chart(canvasRef.value, {
    type: 'doughnut',
    data: {
      labels: ['Homme', 'Femme'],
      datasets: [{
        data: [props.data.Homme, props.data.Femme],
        backgroundColor: ['#6c63ff', '#e91e8c'],
        borderColor: ['#5a52e0', '#c2176f'],
        borderWidth: 2,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#8b8fa8', font: { size: 13 }, padding: 16 }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${formatAmount(ctx.parsed)}`
          }
        }
      }
    }
  })
}

onMounted(buildChart)
watch(() => props.data, buildChart, { deep: true })
</script>

<style scoped>
.chart-wrapper {
  max-width: 280px;
  margin: 0 auto;
}
</style>
