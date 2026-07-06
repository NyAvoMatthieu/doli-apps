import { defineStore } from 'pinia'
import { ref } from 'vue'
import { importCSV, importZIP } from '../services/sqlite.service.js'

export const useImportStore = defineStore('import', () => {
  const status = ref('idle') // 'idle' | 'loading' | 'success' | 'error'
  const message = ref('')

  async function importCSVFiles(file1, file2) {
    status.value = 'loading'
    message.value = 'Import CSV en cours...'
    try {
      const formData = new FormData()
      formData.append('file1', file1)
      formData.append('file2', file2)
      await importCSV(formData)
      status.value = 'success'
      message.value = 'Fichiers CSV importés avec succès.'
    } catch (e) {
      status.value = 'error'
      message.value = `Erreur lors de l'import CSV : ${e.message}`
    }
  }

  async function importZIPFile(file) {
    status.value = 'loading'
    message.value = 'Import ZIP en cours...'
    try {
      const formData = new FormData()
      formData.append('file', file)
      await importZIP(formData)
      status.value = 'success'
      message.value = 'Fichier ZIP importé avec succès.'
    } catch (e) {
      status.value = 'error'
      message.value = `Erreur lors de l'import ZIP : ${e.message}`
    }
  }

  function resetStatus() {
    status.value = 'idle'
    message.value = ''
  }

  return { status, message, importCSVFiles, importZIPFile, resetStatus }
})
