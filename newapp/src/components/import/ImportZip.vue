<template>
  <div class="import-zip">
    <h3 class="import-zip__title">{{ label }}</h3>
    <label class="file-drop" :class="{ 'file-drop--over': isDragOver }">
      <input
        type="file"
        accept=".zip"
        class="file-drop__input"
        @change="onFileChange"
        @dragover.prevent="isDragOver = true"
        @dragleave="isDragOver = false"
        @drop.prevent="onDrop"
      />
      <span class="file-drop__text">
        {{ selectedFile ? selectedFile.name : 'Glissez un fichier ZIP ici ou cliquez pour sélectionner' }}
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

const props = defineProps({
  label:     { type: String, default: 'Import ZIP (photos)' },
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
  if (file?.name.endsWith('.zip')) selectedFile.value = file
}

function onUpload() {
  if (selectedFile.value) emit('upload', selectedFile.value)
}
</script>
