<template>
  <div class="page">
    <RouterLink :to="backLink" class="back-link">← Retour</RouterLink>
    <h1 class="page__title">Paiement de salaire</h1>

    <div v-if="store.loading" class="loading">Chargement…</div>
    <div v-else-if="!salary" class="alert alert--error">Salaire introuvable.</div>
    <template v-else>
      <p v-if="error" class="alert alert--error">{{ error }}</p>
      <p v-if="successMsg" class="alert alert--success">{{ successMsg }}</p>

      <PaymentForm
        :salary="salary"
        :loading="paying"
        @submit="onPay"
        @cancel="$router.back()"
      />

      <PaymentHistoryList :payments="store.payments" />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useSalaryStore } from '@/stores/salaryStore'
import { isSalaryFullyPaid } from '@/models/Salary'
import PaymentForm from '@/components/payment/PaymentForm.vue'
import PaymentHistoryList from '@/components/payment/PaymentHistoryList.vue'

const route = useRoute()
const store = useSalaryStore()
const salaryId = Number(route.params.id)

const paying = ref(false)
const error = ref('')
const successMsg = ref('')

onMounted(async () => {
  await store.fetchById(salaryId)
  await store.fetchPayments(salaryId)
})

const salary = computed(() => store.selectedSalary)
const backLink = computed(() =>
  salary.value ? `/employees/${salary.value.employeeId}` : '/employees'
)

async function onPay(paymentData) {
  paying.value = true
  error.value = ''
  successMsg.value = ''
  try {
    await store.addPayment(salaryId, paymentData)
    successMsg.value = isSalaryFullyPaid(store.selectedSalary)
      ? 'Salaire entièrement réglé ✅'
      : 'Paiement partiel enregistré ✅'
  } catch (e) {
    error.value = e.message
  } finally {
    paying.value = false
  }
}
</script>
