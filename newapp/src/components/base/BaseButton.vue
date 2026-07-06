<template>
  <button
    :type="type"
    :class="['btn', `btn--${variant}`, `btn--${size}`, { 'btn--loading': loading }]"
    :disabled="disabled || loading"
    v-bind="$attrs"
  >
    <span v-if="loading" class="btn__spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<script setup>
/**
 * BaseButton — bouton générique avec variantes et état de chargement
 */
defineProps({
  type:     { type: String, default: 'button' },
  variant:  { type: String, default: 'primary', validator: v => ['primary','secondary','danger','ghost'].includes(v) },
  size:     { type: String, default: 'md', validator: v => ['sm','md','lg'].includes(v) },
  loading:  { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})

defineOptions({ inheritAttrs: false })
</script>
