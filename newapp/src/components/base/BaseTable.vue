<template>
  <div class="table-wrapper">
    <table class="table">
      <thead class="table__head">
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            class="table__th"
            :class="{ 'table__th--sortable': col.sortable }"
            @click="col.sortable && onSort(col.key)"
          >
            {{ col.label }}
            <span v-if="col.sortable && sortKey === col.key" class="table__sort-icon">
              {{ sortOrder === 'asc' ? '↑' : '↓' }}
            </span>
          </th>
          <th v-if="$slots.actions" class="table__th">Actions</th>
        </tr>
      </thead>
      <tbody class="table__body">
        <tr v-if="loading">
          <td :colspan="columns.length + ($slots.actions ? 1 : 0)" class="table__empty">
            Chargement…
          </td>
        </tr>
        <tr v-else-if="!rows.length">
          <td :colspan="columns.length + ($slots.actions ? 1 : 0)" class="table__empty">
            {{ emptyMessage }}
          </td>
        </tr>
        <tr
          v-for="row in rows"
          v-else
          :key="row[rowKey]"
          class="table__row"
          @click="$emit('row-click', row)"
        >
          <td
            v-for="col in columns"
            :key="col.key"
            class="table__td"
          >
            <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
              {{ row[col.key] }}
            </slot>
          </td>
          <td v-if="$slots.actions" class="table__td table__td--actions">
            <slot name="actions" :row="row" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref } from 'vue'

/**
 * BaseTable — tableau de données générique avec tri et slots par cellule
 *
 * @prop columns - [{ key, label, sortable? }]
 * @prop rows    - données à afficher
 * @prop rowKey  - clé unique par ligne (défaut: 'id')
 */
defineProps({
  columns:      { type: Array, required: true },
  rows:         { type: Array, default: () => [] },
  rowKey:       { type: String, default: 'id' },
  loading:      { type: Boolean, default: false },
  emptyMessage: { type: String, default: 'Aucune donnée à afficher.' }
})

const emit = defineEmits(['row-click', 'sort'])

const sortKey = ref('')
const sortOrder = ref('asc')

function onSort(key) {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortOrder.value = 'asc'
  }
  emit('sort', { key: sortKey.value, order: sortOrder.value })
}
</script>
