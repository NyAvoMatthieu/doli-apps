<template>
  <div v-if="result" class="import-result" :class="statusClass">
    <p class="import-result__summary">
      ✅ <strong>{{ result.imported }}</strong> enregistrement(s) importé(s)
    </p>

    <ul v-if="result.warnings.length" class="import-result__list import-result__list--warning">
      <li v-for="(w, i) in result.warnings" :key="i">⚠️ {{ w }}</li>
    </ul>

    <ul v-if="result.errors.length" class="import-result__list import-result__list--error">
      <li v-for="(e, i) in result.errors" :key="i">❌ {{ e }}</li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from 'vue'

/**
 * ImportResultPanel — affichage du résultat d'un import
 */
const props = defineProps({
  result: { type: Object, default: null }
})

const statusClass = computed(() => {
  if (!props.result) return ''
  return props.result.errors.length ? 'import-result--error' : 'import-result--success'
})
</script>
