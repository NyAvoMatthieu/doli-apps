<template>
  <div class="stat-card">
    <p class="stat-card__label">{{ label }}</p>
    <p class="stat-card__value">{{ formattedValue }}</p>
    <p v-if="subtitle" class="stat-card__subtitle">{{ subtitle }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatCurrency } from '@/utils/formatters'

/**
 * StatCard — carte de statistique réutilisable
 */
const props = defineProps({
  label:    { type: String, required: true },
  value:    { type: [String, Number], required: true },
  subtitle: { type: String, default: '' },
  /** Si true, formate value comme un montant en euros */
  currency: { type: Boolean, default: false }
})

const formattedValue = computed(() =>
  props.currency ? formatCurrency(props.value) : props.value
)
</script>
