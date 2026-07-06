<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="modelValue"
        class="modal-overlay"
        role="dialog"
        :aria-modal="true"
        :aria-labelledby="titleId"
        @click.self="onOverlayClick"
      >
        <div class="modal" :class="`modal--${size}`">
          <header class="modal__header">
            <h2 :id="titleId" class="modal__title">{{ title }}</h2>
            <button
              v-if="closable"
              class="modal__close"
              aria-label="Fermer"
              @click="$emit('update:modelValue', false)"
            >✕</button>
          </header>
          <div class="modal__body">
            <slot />
          </div>
          <footer v-if="$slots.footer" class="modal__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'

/**
 * BaseModal — fenêtre modale accessible avec Teleport
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title:      { type: String, required: true },
  size:       { type: String, default: 'md', validator: v => ['sm','md','lg','xl'].includes(v) },
  closable:   { type: Boolean, default: true },
  persistent: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])

const titleId = computed(() => `modal-title-${Math.random().toString(36).slice(2, 7)}`)

function onOverlayClick() {
  if (!props.persistent) emit('update:modelValue', false)
}
</script>
