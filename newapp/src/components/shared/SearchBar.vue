<template>
  <form class="search-bar" @submit.prevent="onSubmit" novalidate>
    <div class="search-bar__fields">
      <!-- Champ de texte libre toujours présent -->
      <BaseInput
        v-model="localFilters.search"
        placeholder="Rechercher…"
        class="search-bar__text"
      />

      <!-- Filtres supplémentaires injectés via slot -->
      <slot :filters="localFilters" />
    </div>

    <div class="search-bar__actions">
      <BaseButton type="submit" variant="primary">Rechercher</BaseButton>
      <BaseButton type="button" variant="ghost" @click="onReset">Réinitialiser</BaseButton>
    </div>
  </form>
</template>

<script setup>
import { reactive, watch } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

/**
 * SearchBar — barre de recherche multicritère extensible.
 *
 * Utilisation :
 *   <SearchBar v-model="filters" @search="fetchEmployees">
 *     <template #default="{ filters }">
 *       <BaseSelect v-model="filters.gender" :options="genderOptions" />
 *     </template>
 *   </SearchBar>
 */
const props = defineProps({
  /** Filtres initiaux (objet plat) */
  modelValue: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:modelValue', 'search', 'reset'])

// Copie locale réactive pour ne pas muter la prop directement
const localFilters = reactive({ search: '', ...props.modelValue })

watch(() => props.modelValue, (v) => Object.assign(localFilters, v), { deep: true })

function onSubmit() {
  emit('update:modelValue', { ...localFilters })
  emit('search', { ...localFilters })
}

function onReset() {
  Object.keys(localFilters).forEach(k => (localFilters[k] = ''))
  emit('update:modelValue', { ...localFilters })
  emit('reset')
}
</script>
