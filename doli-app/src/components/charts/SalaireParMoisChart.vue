<template>
  <div class="chart-wrapper">
    <canvas ref="canvasRef"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import {
  Chart, LineController, LineElement, PointElement,
  LinearScale, CategoryScale, Tooltip, Legend, Filler
} from 'chart.js'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler)

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  }
})

const canvasRef = ref(null)
let chartInstance = null

function buildChart() {
  if (chartInstance) chartInstance.destroy()
  chartInstance = new Chart(canvasRef.value, {
    type: 'line',
    data: {
      labels: props.data.map(d => d.mois),
      datasets: [{
        label: 'Masse salariale',
        data: props.data.map(d => d.total),
        borderColor: '#6c63ff',
        backgroundColor: 'rgba(108,99,255,0.1)',
        borderWidth: 2.5,
        pointBackgroundColor: '#6c63ff',
        pointRadius: 5,
        pointHoverRadius: 7,
        fill: true,
        tension: 0.35
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${new Intl.NumberFormat('fr-MG').format(ctx.parsed.y)} MGA`
          }
        }
      },
      scales: {
        x: {
          ticks: { color: '#8b8fa8', font: { size: 12 } },
          grid: { color: 'rgba(46,50,80,0.5)' }
        },
        y: {
          ticks: {
            color: '#8b8fa8',
            font: { size: 12 },
            callback: (val) => new Intl.NumberFormat('fr-MG', { notation: 'compact' }).format(val)
          },
          grid: { color: 'rgba(46,50,80,0.5)' }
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
  width: 100%;
}
</style>
