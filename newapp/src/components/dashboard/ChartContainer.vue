<template>
  <div class="chart-container">
    <h3 v-if="title" class="chart-container__title">{{ title }}</h3>
    <div v-if="loading" class="chart-container__loading">Chargement…</div>
    <div v-else-if="isEmpty" class="chart-container__empty">{{ emptyMessage }}</div>
    <div v-else class="chart-container__canvas-wrapper">
      <slot />
    </div>
  </div>
</template>

<script setup>
/**
 * ChartContainer — enveloppe réutilisable pour n'importe quel graphique.
 * Gère le titre, l'état de chargement et l'état vide.
 * Le graphique réel est passé via slot.
 */
defineProps({
  title:        { type: String, default: '' },
  loading:      { type: Boolean, default: false },
  isEmpty:      { type: Boolean, default: false },
  emptyMessage: { type: String, default: 'Aucune donnée disponible.' }
})
</script>
