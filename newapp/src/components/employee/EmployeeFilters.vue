<template>
  <SearchBar v-model="localFilters" @search="$emit('search', $event)" @reset="$emit('reset')">
    <template #default="{ filters }">
      <BaseSelect
        v-model="filters.gender"
        :options="genderOptions"
        placeholder="Tous les genres"
      />
      <BaseInput
        v-model="filters.department"
        placeholder="Département"
      />
    </template>
  </SearchBar>
</template>

<script setup>
import { reactive, watch } from 'vue'
import SearchBar from '@/components/shared/SearchBar.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseInput from '@/components/base/BaseInput.vue'

/**
 * EmployeeFilters — filtres spécifiques à la liste des employés
 * Étend SearchBar avec des filtres métier (genre, département)
 */
const props = defineProps({
  modelValue: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:modelValue', 'search', 'reset'])

const localFilters = reactive({ search: '', gender: '', department: '', ...props.modelValue })

watch(localFilters, (v) => emit('update:modelValue', { ...v }), { deep: true })

const genderOptions = [
  { value: 'M', label: 'Homme' },
  { value: 'F', label: 'Femme' },
  { value: 'OTHER', label: 'Autre' }
]
</script>
