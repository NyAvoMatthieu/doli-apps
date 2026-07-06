<template>
  <div class="page">
    <h1 class="page__title">Réinitialisation des données</h1>
    <div class="reset-card">
      <p class="reset-card__warning">
        ⚠️ Cette action supprime <strong>toutes les données</strong> de l'application.
        Elle est irréversible.
      </p>
      <BaseButton variant="danger" @click="showConfirm = true">
        Réinitialiser les données
      </BaseButton>
    </div>

    <ConfirmDialog
      v-model="showConfirm"
      title="Confirmer la réinitialisation"
      message="Toutes les données seront supprimées définitivement. Continuer ?"
      confirm-label="Réinitialiser"
      :loading="loading"
      @confirm="onReset"
    />

    <div v-if="success" class="alert alert--success" role="status">
      ✅ Les données ont été réinitialisées avec succès.
    </div>
    <div v-if="errorMsg" class="alert alert--error" role="alert">
      ❌ {{ errorMsg }}
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import ConfirmDialog from '@/components/base/ConfirmDialog.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ResetService from '@/services/ResetService'

const showConfirm = ref(false)
const loading = ref(false)
const success = ref(false)
const errorMsg = ref('')

async function onReset() {
  loading.value = true
  success.value = false
  errorMsg.value = ''
  try {
    await ResetService.resetAll()
    showConfirm.value = false
    success.value = true
  } catch (e) {
    errorMsg.value = e.message
  } finally {
    loading.value = false
  }
}
</script>
