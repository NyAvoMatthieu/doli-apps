<template>
  <div class="page">
    <RouterLink to="/employees" class="back-link">← Retour</RouterLink>
    <h1 class="page__title">Créer un salaire</h1>

    <p v-if="error" class="alert alert--error">{{ error }}</p>

    <SalaryForm
      :employees="employeeStore.employees"
      :loading="loading"
      @submit="onSubmit"
      @cancel="$router.back()"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useSalaryStore } from '@/stores/salaryStore'
import SalaryForm from '@/components/salary/SalaryForm.vue'

const router = useRouter()
const employeeStore = useEmployeeStore()
const salaryStore = useSalaryStore()

const loading = ref(false)
const error = ref('')

onMounted(() => employeeStore.fetchAll())

async function onSubmit(salaryData) {
  loading.value = true
  error.value = ''
  try {
    const created = await salaryStore.createSalary(salaryData)
    router.push(`/employees/${created.employeeId}`)
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>
