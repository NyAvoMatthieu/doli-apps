<template>
  <form class="salary-form" @submit.prevent="onSubmit" novalidate>
    <BaseSelect
      v-model="form.employeeId"
      label="Salarié"
      :options="employeeOptions"
      placeholder="Sélectionner un salarié"
      :error="errors.employeeId"
      required
    />
    <BaseInput
      v-model="form.month"
      label="Mois"
      type="month"
      :error="errors.month"
      required
    />
    <BaseInput
      v-model.number="form.amountEuros"
      label="Montant brut (€)"
      type="number"
      step="0.01"
      min="0"
      :error="errors.amount"
      required
    />
    <div class="salary-form__actions">
      <BaseButton type="submit" :loading="loading">Enregistrer</BaseButton>
      <BaseButton type="button" variant="ghost" @click="$emit('cancel')">Annuler</BaseButton>
    </div>
  </form>
</template>

<script setup>
import { reactive, computed } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { eurosToCentimes } from '@/utils/formatters'

const props = defineProps({
  employees: { type: Array, default: () => [] },
  loading:   { type: Boolean, default: false }
})

const emit = defineEmits(['submit', 'cancel'])

const form = reactive({ employeeId: '', month: '', amountEuros: '' })
const errors = reactive({ employeeId: '', month: '', amount: '' })

const employeeOptions = computed(() =>
  props.employees.map(e => ({ value: e.id, label: `${e.firstname} ${e.lastname}` }))
)

function validate() {
  errors.employeeId = form.employeeId ? '' : 'Salarié requis'
  errors.month = form.month ? '' : 'Mois requis'
  errors.amount = form.amountEuros > 0 ? '' : 'Montant invalide'
  return !Object.values(errors).some(Boolean)
}

function onSubmit() {
  if (!validate()) return
  emit('submit', {
    employeeId: Number(form.employeeId),
    month: form.month,
    amount: eurosToCentimes(form.amountEuros)
  })
}
</script>
