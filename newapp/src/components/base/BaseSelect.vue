<template>
  <div class="form-field">
    <label v-if="label" :for="selectId" class="form-field__label">
      {{ label }}
      <span v-if="required" class="form-field__required" aria-hidden="true">*</span>
    </label>
    <select
      :id="selectId"
      v-bind="$attrs"
      :value="modelValue"
      :required="required"
      :disabled="disabled"
      :class="['form-field__select', { 'form-field__select--error': !!error }]"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
    <p v-if="error" class="form-field__error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'

/**
 * BaseSelect — liste déroulante générique
 * @prop options - tableau de { value, label }
 */
defineProps({
  modelValue:  { type: [String, Number], default: '' },
  label:       { type: String, default: '' },
  options:     { type: Array, default: () => [] }, // [{ value, label }]
  placeholder: { type: String, default: '' },
  required:    { type: Boolean, default: false },
  disabled:    { type: Boolean, default: false },
  error:       { type: String, default: '' },
  id:          { type: String, default: '' }
})

defineEmits(['update:modelValue'])
defineOptions({ inheritAttrs: false })

const selectId = computed(() => `select-${Math.random().toString(36).slice(2, 7)}`)
</script>
