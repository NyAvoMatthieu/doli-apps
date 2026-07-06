<template>
  <div class="page">
    <h1 class="page__title">Import de données</h1>

    <div class="import-grid">
      <section class="import-section">
        <ImportCsv
          label="Employés (CSV)"
          :uploading="uploadingEmployees"
          @upload="onUploadEmployeesCsv"
        />
        <ImportResultPanel :result="resultEmployees" />
      </section>

      <section class="import-section">
        <ImportCsv
          label="Salaires (CSV)"
          :uploading="uploadingSalaries"
          @upload="onUploadSalariesCsv"
        />
        <ImportResultPanel :result="resultSalaries" />
      </section>

      <section class="import-section">
        <ImportZip
          label="Photos (ZIP)"
          :uploading="uploadingPhotos"
          @upload="onUploadPhotosZip"
        />
        <ImportResultPanel :result="resultPhotos" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import ImportCsv from '@/components/import/ImportCsv.vue'
import ImportZip from '@/components/import/ImportZip.vue'
import ImportResultPanel from '@/components/import/ImportResultPanel.vue'
import ImportService from '@/services/ImportService'

// États de chargement et résultats indépendants par type d'import
const uploadingEmployees = ref(false)
const uploadingSalaries  = ref(false)
const uploadingPhotos    = ref(false)
const resultEmployees    = ref(null)
const resultSalaries     = ref(null)
const resultPhotos       = ref(null)

async function onUploadEmployeesCsv(file) {
  uploadingEmployees.value = true
  try { resultEmployees.value = await ImportService.importEmployeesCsv(file) }
  catch (e) { resultEmployees.value = { imported: 0, errors: [e.message], warnings: [] } }
  finally { uploadingEmployees.value = false }
}

async function onUploadSalariesCsv(file) {
  uploadingSalaries.value = true
  try { resultSalaries.value = await ImportService.importSalariesCsv(file) }
  catch (e) { resultSalaries.value = { imported: 0, errors: [e.message], warnings: [] } }
  finally { uploadingSalaries.value = false }
}

async function onUploadPhotosZip(file) {
  uploadingPhotos.value = true
  try { resultPhotos.value = await ImportService.importPhotosZip(file) }
  catch (e) { resultPhotos.value = { imported: 0, errors: [e.message], warnings: [] } }
  finally { uploadingPhotos.value = false }
}
</script>
