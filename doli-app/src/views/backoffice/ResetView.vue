<template>
  <div class="reset-page">
    <div class="page-header">
      <h1>Réinitialisation des données</h1>
      <p class="page-subtitle">Zone d'administration — action irréversible</p>
    </div>

    <!-- Warning card -->
    <div class="warning-card card">
      <div class="warning-icon">⚠️</div>
      <div class="warning-content">
        <h2>Attention</h2>
        <p>
          Cette action supprime <strong>toutes les données importées</strong> de la base SQLite locale.
          Elle est <strong>irréversible</strong> : salaires, paiements et images seront définitivement effacés.
        </p>
        <ul class="warning-list">
          <li>Tous les salaires enregistrés seront supprimés</li>
          <li>Tous les historiques de paiements seront supprimés</li>
          <li>Les données Dolibarr ne sont pas affectées</li>
        </ul>
      </div>
    </div>

    <!-- Status messages -->
    <div v-if="resetStatus === 'success'" class="alert alert-success">
      ✓ Données réinitialisées avec succès.
    </div>
    <div v-if="resetStatus === 'error'" class="alert alert-error">
      ✗ {{ resetMessage }}
    </div>

    <!-- Action -->
    <div class="action-zone card">
      <div class="action-info">
        <h3>Réinitialiser la base de données</h3>
        <p>Toutes les données de la base SQLite seront effacées. Cette action ne peut pas être annulée.</p>
      </div>
      <button
        class="btn-danger btn-reset"
        @click="openConfirm"
        :disabled="resetStatus === 'loading'"
      >
        {{ resetStatus === 'loading' ? 'Réinitialisation...' : '🗑 Réinitialiser les données' }}
      </button>
    </div>

    <!-- Modal de confirmation -->
    <Teleport to="body">
      <div v-if="showConfirm" class="modal-overlay" @click.self="closeConfirm">
        <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-header">
            <span class="modal-icon">🗑</span>
            <h2 id="modal-title">Confirmer la réinitialisation</h2>
          </div>

          <div class="modal-body">
            <p>Êtes-vous sûr de vouloir supprimer toutes les données ?</p>
            <p class="modal-warning">Cette action est <strong>définitive</strong> et ne peut pas être annulée.</p>
          </div>

          <div class="modal-footer">
            <button class="btn-ghost modal-btn" @click="closeConfirm">
              Annuler
            </button>
            <button class="btn-danger modal-btn" @click="resetData">
              ✓ Confirmer la réinitialisation
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useReset } from '../../composables/useReset.js'

const { showConfirm, resetStatus, resetMessage, openConfirm, closeConfirm, resetData } = useReset()
</script>

<style scoped>
.reset-page { display: flex; flex-direction: column; gap: 1.5rem; }

.page-header h1 { font-size: 22px; font-weight: 700; }
.page-subtitle { color: var(--color-text-muted); font-size: 14px; margin-top: 0.2rem; }

/* Warning card */
.warning-card {
  display: flex;
  gap: 1.25rem;
  align-items: flex-start;
  border: 1px solid rgba(231,76,60,0.35);
  background: rgba(231,76,60,0.06);
}

.warning-icon { font-size: 28px; flex-shrink: 0; margin-top: 2px; }

.warning-content h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-danger);
  margin-bottom: 0.5rem;
}

.warning-content p { font-size: 14px; color: var(--color-text); line-height: 1.6; }
.warning-content strong { color: var(--color-danger); }

.warning-list {
  margin-top: 0.75rem;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.warning-list li {
  font-size: 13px;
  color: var(--color-text-muted);
}

/* Status alerts */
.alert {
  padding: 1rem 1.25rem;
  border-radius: var(--radius);
  font-size: 14px;
  font-weight: 500;
}

.alert-success {
  background: rgba(46,204,113,0.12);
  color: var(--color-success);
  border: 1px solid rgba(46,204,113,0.3);
}

.alert-error {
  background: rgba(231,76,60,0.12);
  color: var(--color-danger);
  border: 1px solid rgba(231,76,60,0.3);
}

/* Action zone */
.action-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
}

.action-info h3 { font-size: 15px; font-weight: 600; margin-bottom: 0.25rem; }
.action-info p { font-size: 13px; color: var(--color-text-muted); }

.btn-reset {
  flex-shrink: 0;
  padding: 0.75rem 1.5rem;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.btn-reset:disabled { opacity: 0.5; cursor: not-allowed; }

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
  animation: fadeIn 0.15s ease;
}

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.modal-box {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  padding: 2rem;
  width: 100%;
  max-width: 440px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  animation: slideUp 0.2s ease;
}

@keyframes slideUp { from { transform: translateY(16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.modal-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.modal-icon { font-size: 24px; }

.modal-header h2 {
  font-size: 18px;
  font-weight: 700;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}

.modal-body p { font-size: 14px; color: var(--color-text); }

.modal-warning {
  color: var(--color-danger) !important;
  font-size: 13px !important;
  background: rgba(231,76,60,0.08);
  border-radius: 6px;
  padding: 0.6rem 0.8rem;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.modal-btn {
  padding: 0.65rem 1.2rem;
  font-size: 14px;
  font-weight: 600;
}

@media (max-width: 600px) {
  .action-zone { flex-direction: column; align-items: flex-start; }
  .btn-reset { width: 100%; }
  .modal-footer { flex-direction: column-reverse; }
  .modal-btn { width: 100%; }
}
</style>
