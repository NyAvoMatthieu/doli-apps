<template>
  <div class="form-field">
    <label v-if="label" :for="inputId" class="form-field__label">
      {{ label }}
      <span v-if="required" class="form-field__required" aria-hidden="true">*</span>
    </label>
    <input
      :id="inputId"
      v-bind="$attrs"
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :class="['form-field__input', { 'form-field__input--error': !!error }]"
      @input="$emit('update:modelValue', $event.target.value)"
    />
    <p v-if="error" class="form-field__error" role="alert">{{ error }}</p>
    <p v-else-if="hint" class="form-field__hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'

/**
 * BaseInput — champ de saisie avec label, validation et hint
 */
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  label:      { type: String, default: '' },
  type:       { type: String, default: 'text' },
  placeholder:{ type: String, default: '' },
  required:   { type: Boolean, default: false },
  disabled:   { type: Boolean, default: false },
  error:      { type: String, default: '' },
  hint:       { type: String, default: '' },
  id:         { type: String, default: '' }
})

defineEmits(['update:modelValue'])
defineOptions({ inheritAttrs: false })

const inputId = computed(() => props.id || `input-${Math.random().toString(36).slice(2, 7)}`)
</script>
