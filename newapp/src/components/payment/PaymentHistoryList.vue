<template>
  <div class="payment-history">
    <h3 class="payment-history__title">Historique des paiements</h3>
    <p v-if="!payments.length" class="payment-history__empty">Aucun paiement enregistré.</p>
    <ul v-else class="payment-history__list">
      <li v-for="p in payments" :key="p.id" class="payment-history__item">
        <span class="payment-history__date">{{ formatDate(p.paymentDate) }}</span>
        <span class="payment-history__amount">{{ formatCurrency(p.amount) }}</span>
        <span class="payment-history__method">{{ methodLabel(p.paymentMethod) }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { PAYMENT_METHOD_LABELS } from '@/models/SalaryPayment'
import { formatDate, formatCurrency } from '@/utils/formatters'

defineProps({
  payments: { type: Array, default: () => [] }
})

function methodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] ?? method
}
</script>
