<template>
  <div class="page">
    <div class="page__header">
      <h1 class="page__title">Salariés</h1>
      <RouterLink to="/salaries/create">
        <BaseButton>+ Créer un salaire</BaseButton>
      </RouterLink>
    </div>

    <EmployeeFilters v-model="filters" @search="onSearch" @reset="onReset" />

    <p v-if="store.error" class="alert alert--error">{{ store.error }}</p>

    <BaseTable
      :columns="columns"
      :rows="store.employees"
      :loading="store.loading"
      empty-message="Aucun salarié trouvé."
      @row-click="onRowClick"
    >
      <template #cell-gender="{ value }">{{ genderLabel(value) }}</template>
      <template #cell-photo="{ row }">
        <img :src="row.photo ?? '/placeholder-avatar.png'" :alt="row.firstname" class="table-avatar" />
      </template>
      <template #actions="{ row }">
        <RouterLink :to="`/employees/${row.id}`">
          <BaseButton size="sm" variant="ghost">Voir</BaseButton>
        </RouterLink>
      </template>
    </BaseTable>
  </div>
</template>

<script setup>
import { reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useEmployeeStore } from '@/stores/employeeStore'
import EmployeeFilters from '@/components/employee/EmployeeFilters.vue'
import BaseTable from '@/components/base/BaseTable.vue'
import BaseButton from '@/components/base/BaseButton.vue'

const store = useEmployeeStore()
const router = useRouter()

const filters = reactive({ search: '', gender: '', department: '' })

const columns = [
  { key: 'photo',      label: '' },
  { key: 'lastname',   label: 'Nom',        sortable: true },
  { key: 'firstname',  label: 'Prénom',     sortable: true },
  { key: 'gender',     label: 'Genre' },
  { key: 'department', label: 'Département', sortable: true }
]

const GENDER_LABELS = { M: 'Homme', F: 'Femme', OTHER: 'Autre' }
function genderLabel(g) { return GENDER_LABELS[g] ?? g }

onMounted(() => store.fetchAll())

function onSearch(f)  { store.fetchAll(f) }
function onReset()    { store.fetchAll() }
function onRowClick(row) { router.push(`/employees/${row.id}`) }
</script>
