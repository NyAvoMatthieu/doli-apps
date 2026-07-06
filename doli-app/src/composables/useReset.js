import { ref } from 'vue'
import { deleteEmploye, getAllSalaires, deleteSalaire, getEmployes, getAllPayments, deletePaiement } from '../services/dolibarr.service.js'
import { resetData as resetSQLite } from '../services/sqlite.service.js'

export function useReset() {
    const showConfirm = ref(false)
    const resetStatus = ref('idle')
    const resetMessage = ref('')

    function openConfirm() { showConfirm.value = true }
    function closeConfirm() { showConfirm.value = false }

    async function resetData() {
        resetStatus.value = 'loading'
        showConfirm.value = false

        try {
            // 1. Récupérer tous les paiements et les supprimer
            const allPayments = await getAllPayments()
            for (const p of allPayments) {
                await deletePaiement(p.id)
            }

            // 2. Supprimer tous les salaires
            const salaires = await getAllSalaires()
            for (const sal of salaires) {
                await deleteSalaire(sal.id)
            }

            // 3. Supprimer les users sauf admin
            const users = await getEmployes()
            for (const user of users) {
                if (String(user.id) !== '1') {
                    await deleteEmploye(user.id)
                }
            }

            // 4. Reset SQLite
            await resetSQLite()

            resetStatus.value = 'success'
            resetMessage.value = 'Données réinitialisées avec succès.'
        } catch (e) {
            resetStatus.value = 'error'
            resetMessage.value = `Échec : ${e.message}`
        }
    }

    return { showConfirm, resetStatus, resetMessage, openConfirm, closeConfirm, resetData }
}