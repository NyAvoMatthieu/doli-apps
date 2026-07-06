<template>
  <BaseModal
    v-model="proxyOpen"
    :title="title"
    size="sm"
    persistent
  >
    <p class="confirm-dialog__message">{{ message }}</p>
    <template #footer>
      <BaseButton variant="ghost" @click="onCancel">Annuler</BaseButton>
      <BaseButton :variant="confirmVariant" :loading="loading" @click="onConfirm">
        {{ confirmLabel }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup>
import { computed } from 'vue'
import BaseModal from './BaseModal.vue'
import BaseButton from './BaseButton.vue'

/**
 * ConfirmDialog — modale de confirmation générique
 */
const props = defineProps({
  modelValue:     { type: Boolean, default: false },
  title:          { type: String, default: 'Confirmation' },
  message:        { type: String, required: true },
  confirmLabel:   { type: String, default: 'Confirmer' },
  confirmVariant: { type: String, default: 'danger' },
  loading:        { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const proxyOpen = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

function onConfirm() { emit('confirm') }
function onCancel()  { emit('update:modelValue', false); emit('cancel') }
</script>
