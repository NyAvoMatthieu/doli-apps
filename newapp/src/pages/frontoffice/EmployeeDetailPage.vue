<template>
  <div class="page">
    <RouterLink to="/employees" class="back-link">← Retour à la liste</RouterLink>

    <div v-if="store.loading" class="loading">Chargement…</div>
    <div v-else-if="!employee" class="alert alert--error">Salarié introuvable.</div>
    <template v-else>
      <div class="employee-profile">
        <img
          :src="employee.photo ?? '/placeholder-avatar.png'"
          :alt="`Photo de ${fullName}`"
          class="employee-profile__photo"
        />
        <div class="employee-profile__info">
          <h1 class="page__title">{{ fullName }}</h1>
          <p>{{ employee.department }}</p>
          <p>{{ genderLabel }}</p>
        </div>
      </div>

      <section class="employee-salaries">
        <div class="section-header">
          <h2 class="section-header__title">Salaires</h2>
          <RouterLink :to="`/salaries/create?employeeId=${employee.id}`">
            <BaseButton size="sm">+ Créer un salaire</BaseButton>
          </RouterLink>
        </div>

        <BaseTable
          :columns="salaryColumns"
          :rows="salaryStore.salaries"
          :loading="salaryStore.loading"
          empty-message="Aucun salaire enregistré."
        >
          <template #cell-amount="{ value }">{{ formatCurrency(value) }}</template>
          <template #cell-remainingAmount="{ value }">{{ formatCurrency(value) }}</template>
          <template #cell-status="{ value }">
            <SalaryStatusBadge :status="value" />
          </template>
          <template #actions="{ row }">
            <RouterLink :to="`/salaries/${row.id}/payment`">
              <BaseButton size="sm" variant="secondary" :disabled="isSalaryFullyPaid(row)">
                Payer
              </BaseButton>
            </RouterLink>
          </template>
        </BaseTable>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useSalaryStore } from '@/stores/salaryStore'
import { getFullName, } from '@/models/Employee'
import { isSalaryFullyPaid } from '@/models/Salary'
import { formatCurrency } from '@/utils/formatters'
import BaseTable from '@/components/base/BaseTable.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import SalaryStatusBadge from '@/components/salary/SalaryStatusBadge.vue'

const route = useRoute()
const store = useEmployeeStore()
const salaryStore = useSalaryStore()
const id = Number(route.params.id)

onMounted(async () => {
  await store.fetchById(id)
  await salaryStore.fetchAll({ employeeId: id })
})

const employee = computed(() => store.selectedEmployee)
const fullName = computed(() => employee.value ? getFullName(employee.value) : '')
const GENDER_LABELS = { M: 'Homme', F: 'Femme', OTHER: 'Autre' }
const genderLabel = computed(() => GENDER_LABELS[employee.value?.gender] ?? '')

const salaryColumns = [
  { key: 'month',           label: 'Mois',            sortable: true },
  { key: 'amount',          label: 'Montant brut' },
  { key: 'remainingAmount', label: 'Reste à payer' },
  { key: 'status',          label: 'Statut' }
]
</script>
