<template>
  <span class="badge" :class="`badge--${statusClass}`">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'
import { SALARY_STATUS } from '@/models/Salary'

const props = defineProps({
  status: { type: String, required: true }
})

const STATUS_CONFIG = {
  [SALARY_STATUS.PENDING]:   { label: 'En attente', class: 'warning' },
  [SALARY_STATUS.PARTIAL]:   { label: 'Partiel',    class: 'info' },
  [SALARY_STATUS.PAID]:      { label: 'Payé',       class: 'success' },
  [SALARY_STATUS.CANCELLED]: { label: 'Annulé',     class: 'neutral' }
}

const config = computed(() => STATUS_CONFIG[props.status] ?? { label: props.status, class: 'neutral' })
const label = computed(() => config.value.label)
const statusClass = computed(() => config.value.class)
</script>
