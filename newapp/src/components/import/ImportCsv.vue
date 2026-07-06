<template>
  <div class="import-csv">
    <h3 class="import-csv__title">{{ label }}</h3>
    <label class="file-drop" :class="{ 'file-drop--over': isDragOver }">
      <input
        type="file"
        accept=".csv"
        class="file-drop__input"
        @change="onFileChange"
        @dragover.prevent="isDragOver = true"
        @dragleave="isDragOver = false"
        @drop.prevent="onDrop"
      />
      <span class="file-drop__text">
        {{ selectedFile ? selectedFile.name : 'Glissez un fichier CSV ici ou cliquez pour sélectionner' }}
      </span>
    </label>
    <BaseButton
      :disabled="!selectedFile"
      :loading="uploading"
      @click="onUpload"
    >
      Importer
    </BaseButton>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'

/**
 * ImportCsv — sélection et envoi d'un fichier CSV
 * L'upload réel est délégué à la page parente via emit
 */
const props = defineProps({
  label:     { type: String, default: 'Import CSV' },
  uploading: { type: Boolean, default: false }
})

const emit = defineEmits(['upload'])

const selectedFile = ref(null)
const isDragOver = ref(false)

function onFileChange(e) {
  selectedFile.value = e.target.files[0] ?? null
}

function onDrop(e) {
  isDragOver.value = false
  const file = e.dataTransfer.files[0]
  if (file?.name.endsWith('.csv')) selectedFile.value = file
}

function onUpload() {
  if (selectedFile.value) emit('upload', selectedFile.value)
}
</script>
