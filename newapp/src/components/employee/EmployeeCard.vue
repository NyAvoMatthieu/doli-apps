<template>
  <div class="employee-card" @click="$emit('click', employee)">
    <img
      :src="employee.photo ?? '/placeholder-avatar.png'"
      :alt="`Photo de ${fullName}`"
      class="employee-card__photo"
    />
    <div class="employee-card__info">
      <p class="employee-card__name">{{ fullName }}</p>
      <p class="employee-card__dept">{{ employee.department }}</p>
      <span class="employee-card__gender">{{ genderLabel }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getFullName } from '@/models/Employee'

const props = defineProps({
  employee: { type: Object, required: true }
})

defineEmits(['click'])

const fullName = computed(() => getFullName(props.employee))
const GENDER_LABELS = { M: 'Homme', F: 'Femme', OTHER: 'Autre' }
const genderLabel = computed(() => GENDER_LABELS[props.employee.gender] ?? props.employee.gender)
</script>
