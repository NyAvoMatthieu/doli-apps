<template>
  <form class="payment-form" @submit.prevent="onSubmit" novalidate>
    <div class="payment-form__summary">
      <p>Montant total : <strong>{{ formatCurrency(salary.amount) }}</strong></p>
      <p>Déjà payé : <strong>{{ formatCurrency(salary.amount - salary.remainingAmount) }}</strong></p>
      <p>Reste à payer : <strong class="payment-form__remaining">{{ formatCurrency(salary.remainingAmount) }}</strong></p>
    </div>

    <BaseInput
      v-model.number="form.amountEuros"
      label="Montant à payer (€)"
      type="number"
      step="0.01"
      :min="0.01"
      :max="centimesToEuros(salary.remainingAmount)"
      :error="errors.amount"
      required
    />
    <BaseSelect
      v-model="form.paymentMethod"
      label="Moyen de paiement"
      :options="methodOptions"
      :error="errors.paymentMethod"
      required
    />
    <BaseInput
      v-model="form.paymentDate"
      label="Date de règlement"
      type="date"
      :error="errors.paymentDate"
      required
    />
    <div class="payment-form__actions">
      <BaseButton type="submit" :loading="loading">Valider le paiement</BaseButton>
      <BaseButton type="button" variant="ghost" @click="$emit('cancel')">Annuler</BaseButton>
    </div>
  </form>
</template>

<script setup>
import { reactive } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/models/SalaryPayment'
import { formatCurrency, eurosToCentimes, centimesToEuros } from '@/utils/formatters'

const props = defineProps({
  salary:  { type: Object, required: true },
  loading: { type: Boolean, default: false }
})

const emit = defineEmits(['submit', 'cancel'])

const form = reactive({
  amountEuros: centimesToEuros(props.salary.remainingAmount),
  paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
  paymentDate: new Date().toISOString().split('T')[0]
})

const errors = reactive({ amount: '', paymentMethod: '', paymentDate: '' })

const methodOptions = Object.entries(PAYMENT_METHOD_LABELS).map(
  ([value, label]) => ({ value, label })
)

function validate() {
  const maxEuros = centimesToEuros(props.salary.remainingAmount)
  errors.amount = (form.amountEuros > 0 && form.amountEuros <= maxEuros) ? '' : 'Montant invalide'
  errors.paymentMethod = form.paymentMethod ? '' : 'Moyen de paiement requis'
  errors.paymentDate = form.paymentDate ? '' : 'Date requise'
  return !Object.values(errors).some(Boolean)
}

function onSubmit() {
  if (!validate()) return
  emit('submit', {
    amount: eurosToCentimes(form.amountEuros),
    paymentMethod: form.paymentMethod,
    paymentDate: form.paymentDate
  })
}
</script>
