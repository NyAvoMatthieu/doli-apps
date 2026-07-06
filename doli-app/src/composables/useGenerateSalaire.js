/**
 * useGenerateSalaire.js
 * Composable de calcul de salaire avec prise en compte des jours fériés
 * 
 * APPROCHES IMPLÉMENTÉES :
 * ─────────────────────────────────────────────────────────────────────
 * 1. MONTANT FIXE          → le montant saisi est utilisé tel quel, 
 *                            les jours fériés sont affichés à titre informatif
 * 
 * 2. CALCUL JOURNALIER     → montant = tarifJour × joursOuvres
 *                            joursOuvres = joursTotal - week-ends - jours fériés
 * 
 * 3. DÉDUCTION JOURS FÉRIÉS→ montant = montantBrut - (tarifJour × nbJoursFeries)
 *                            utile si le montant brut est déjà connu mais qu'on
 *                            veut déduire les jours fériés non travaillés
 * 
 * 4. BONUS JOURS FÉRIÉS   → montant = montantBrut + (tarifJour × nbJoursFeries × coeffBonus)
 *                            pour les employés travaillant les jours fériés
 * ─────────────────────────────────────────────────────────────────────
 */

import { ref, computed } from 'vue'
import { getJoursFeries } from '../services/sqlite.service.js'

export function useGenerateSalaire() {

  const joursFeriesBD = ref([])       // tous les jours fériés depuis SQLite
  const joursFeriesPeriode = ref([])  // jours fériés dans la période sélectionnée
  const loadingJF = ref(false)

  // ══════════════════════════════════════════════════════════════
  //  CHARGEMENT DES JOURS FÉRIÉS
  // ══════════════════════════════════════════════════════════════

  async function chargerJoursFeries() {
    loadingJF.value = true
    try {
      joursFeriesBD.value = await getJoursFeries()
    } catch (e) {
      console.error('Erreur chargement jours fériés:', e)
      joursFeriesBD.value = []
    } finally {
      loadingJF.value = false
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  UTILITAIRES DE DATE
  //  Méthode : comparaison par timestamp JS (new Date)
  //  Les dates sont normalisées à minuit UTC pour éviter les
  //  décalages de fuseau horaire
  // ══════════════════════════════════════════════════════════════

  /**
   * Convertit une string "yyyy-MM-dd" en Date à minuit UTC
   */
  function toDate(str) {
    return new Date(str + 'T00:00:00')
  }

  /**
   * Vérifie si une date est un week-end (samedi=6, dimanche=0)
   * Méthode : getDay() natif JS
   */
  function estWeekend(date) {
    const jour = date.getDay()
    return jour === 0 || jour === 6
  }

  /**
   * Vérifie si deux dates sont le même jour (ignore l'heure)
   * Méthode : comparaison des composantes year/month/day
   */
  function memJour(d1, d2) {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    )
  }

  /**
   * Retourne tous les jours entre dateDebut et dateFin (inclusif)
   * Méthode : itération jour par jour avec +86400000ms
   */
  function tousLesJours(dateDebut, dateFin) {
    const jours = []
    const current = new Date(dateDebut)
    while (current <= dateFin) {
      jours.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }
    return jours
  }

  // ══════════════════════════════════════════════════════════════
  //  CALCUL DES JOURS FÉRIÉS DANS UNE PÉRIODE
  //  Méthode : pour chaque jour férié stocké en BD,
  //  - si récurrent → on remplace l'année par celle de la période
  //    et on vérifie si la date résultante est dans l'intervalle
  //  - si non récurrent → on vérifie directement la date
  //  Les jours fériés tombant un week-end sont exclus du décompte
  //  (ils n'ont pas d'impact sur les jours ouvrés)
  // ══════════════════════════════════════════════════════════════

  function getJoursFeriesDansPeriode(dateDebutStr, dateFinStr) {
    const debut = toDate(dateDebutStr)
    const fin = toDate(dateFinStr)
    const result = []

    for (const jf of joursFeriesBD.value) {
      const dateJF = toDate(jf.date)

      if (jf.recurrent) {
        // Méthode récurrence : tester pour chaque année couverte par la période
        const anneeDebut = debut.getFullYear()
        const anneeFin = fin.getFullYear()

        for (let annee = anneeDebut; annee <= anneeFin; annee++) {
          const dateAjustee = new Date(dateJF)
          dateAjustee.setFullYear(annee)

          if (dateAjustee >= debut && dateAjustee <= fin && !estWeekend(dateAjustee)) {
            result.push({
              ...jf,
              dateEffective: dateAjustee.toISOString().split('T')[0],
              annee
            })
          }
        }
      } else {
        // Non récurrent : date fixe
        if (dateJF >= debut && dateJF <= fin && !estWeekend(dateJF)) {
          result.push({
            ...jf,
            dateEffective: jf.date,
            annee: dateJF.getFullYear()
          })
        }
      }
    }

    // Trier par date effective
    return result.sort((a, b) => a.dateEffective.localeCompare(b.dateEffective))
  }

  // ══════════════════════════════════════════════════════════════
  //  CALCUL DES JOURS OUVRÉS
  //  Méthode : itération sur tous les jours de la période,
  //  exclusion des week-ends et des jours fériés non-weekend
  //  Complexité : O(n) où n = nombre de jours dans la période
  // ══════════════════════════════════════════════════════════════

  function calculerJoursOuvres(dateDebutStr, dateFinStr) {
    const debut = toDate(dateDebutStr)
    const fin = toDate(dateFinStr)
    const jours = tousLesJours(debut, fin)
    const feriesNonWeekend = getJoursFeriesDansPeriode(dateDebutStr, dateFinStr)

    let joursOuvres = 0
    for (const jour of jours) {
      if (estWeekend(jour)) continue

      const estFerie = feriesNonWeekend.some(jf => memJour(toDate(jf.dateEffective), jour))
      if (estFerie) continue

      joursOuvres++
    }

    return {
      joursTotal: jours.length,
      joursWeekend: jours.filter(j => estWeekend(j)).length,
      joursFeries: feriesNonWeekend.length,
      joursOuvres
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  APPROCHE 1 — MONTANT FIXE (informatif)
  //  Méthode : aucun calcul, retourne le montant tel quel
  //  + liste des jours fériés dans la période pour information
  // ══════════════════════════════════════════════════════════════

  function calculMontantFixe(montant, dateDebutStr, dateFinStr) {
    const feries = getJoursFeriesDansPeriode(dateDebutStr, dateFinStr)
    const stats = calculerJoursOuvres(dateDebutStr, dateFinStr)

    return {
      montantFinal: montant,
      montantOriginal: montant,
      ajustement: 0,
      joursFeriesPeriode: feries,
      stats,
      description: `Montant fixe — ${feries.length} jour(s) férié(s) dans la période (non déduits)`
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  APPROCHE 2 — CALCUL JOURNALIER
  //  Méthode : montant = tarifJour × joursOuvres
  //  Le tarif journalier est déduit depuis le montant mensuel
  //  de référence ou saisi directement
  //  Formule : tarifJour = montantMensuelRef / joursOuvresMoisRef
  //            montantFinal = tarifJour × joursOuvresPeriode
  // ══════════════════════════════════════════════════════════════

  function calculJournalier(tarifJour, dateDebutStr, dateFinStr) {
    const stats = calculerJoursOuvres(dateDebutStr, dateFinStr)
    const montantFinal = tarifJour * stats.joursOuvres
    const feries = getJoursFeriesDansPeriode(dateDebutStr, dateFinStr)

    return {
      montantFinal: Math.round(montantFinal),
      tarifJour,
      joursOuvres: stats.joursOuvres,
      joursFeriesPeriode: feries,
      stats,
      description: `${tarifJour} MGA/jour × ${stats.joursOuvres} jours ouvrés = ${Math.round(montantFinal)} MGA`
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  APPROCHE 3 — DÉDUCTION JOURS FÉRIÉS
  //  Méthode : montantFinal = montantBrut - (tarifJour × nbJoursFeries)
  //  Le tarif journalier est calculé depuis le montant brut
  //  et le nombre de jours ouvrés total de la période
  //  Formule : tarifJour = montantBrut / (joursOuvres + nbJoursFeries)
  //            déduction = tarifJour × nbJoursFeries
  // ══════════════════════════════════════════════════════════════

  function calculAvecDeduction(montantBrut, dateDebutStr, dateFinStr) {
    const stats = calculerJoursOuvres(dateDebutStr, dateFinStr)
    const feries = getJoursFeriesDansPeriode(dateDebutStr, dateFinStr)
    const nbJoursFeries = feries.length

    // Tarif journalier basé sur les jours ouvrés + jours fériés
    const joursBase = stats.joursOuvres + nbJoursFeries
    const tarifJour = joursBase > 0 ? montantBrut / joursBase : 0
    const deduction = tarifJour * nbJoursFeries
    const montantFinal = montantBrut - deduction

    return {
      montantFinal: Math.round(montantFinal),
      montantOriginal: montantBrut,
      tarifJour: Math.round(tarifJour),
      deduction: Math.round(deduction),
      nbJoursFeries,
      joursFeriesPeriode: feries,
      stats,
      description: `${montantBrut} MGA − (${Math.round(tarifJour)} MGA/jour × ${nbJoursFeries} jour(s) férié(s)) = ${Math.round(montantFinal)} MGA`
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  APPROCHE 4 — BONUS JOURS FÉRIÉS TRAVAILLÉS
  //  Méthode : montantFinal = montantBrut + (tarifJour × nbJoursFeries × coeffBonus)
  //  Coefficient bonus typique : 1.0 (double paie) ou 0.5 (majoration 50%)
  //  Formule : tarifJour = montantBrut / joursOuvres
  //            bonus = tarifJour × nbJoursFeries × coeffBonus
  // ══════════════════════════════════════════════════════════════

  function calculAvecBonus(montantBrut, dateDebutStr, dateFinStr, coeffBonus = 1.0) {
    const stats = calculerJoursOuvres(dateDebutStr, dateFinStr)
    const feries = getJoursFeriesDansPeriode(dateDebutStr, dateFinStr)
    const nbJoursFeries = feries.length

    const tarifJour = stats.joursOuvres > 0 ? montantBrut / stats.joursOuvres : 0
    const bonus = tarifJour * nbJoursFeries * coeffBonus
    const montantFinal = montantBrut + bonus

    return {
      montantFinal: Math.round(montantFinal),
      montantOriginal: montantBrut,
      tarifJour: Math.round(tarifJour),
      bonus: Math.round(bonus),
      coeffBonus,
      nbJoursFeries,
      joursFeriesPeriode: feries,
      stats,
      description: `${montantBrut} MGA + bonus (${Math.round(tarifJour)} MGA/jour × ${nbJoursFeries} jour(s) × ${coeffBonus}) = ${Math.round(montantFinal)} MGA`
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  DISPATCHER — choisit l'approche selon le mode sélectionné
  //  Modes : 'fixe' | 'journalier' | 'deduction' | 'bonus'
  // ══════════════════════════════════════════════════════════════

  function calculer(mode, params) {
    const { montant, tarifJour, dateDebut, dateFin, coeffBonus } = params

    switch (mode) {
      case 'fixe':
        return calculMontantFixe(montant, dateDebut, dateFin)
      case 'journalier':
        return calculJournalier(tarifJour, dateDebut, dateFin)
      case 'deduction':
        return calculAvecDeduction(montant, dateDebut, dateFin)
      case 'bonus':
        return calculAvecBonus(montant, dateDebut, dateFin, coeffBonus ?? 1.0)
      default:
        throw new Error(`Mode inconnu : ${mode}`)
    }
  }

  return {
    // État
    joursFeriesBD,
    joursFeriesPeriode,
    loadingJF,

    // Chargement
    chargerJoursFeries,

    // Utilitaires exposés
    getJoursFeriesDansPeriode,
    calculerJoursOuvres,

    // Approches individuelles
    calculMontantFixe,      // Approche 1 — montant fixe + info
    calculJournalier,       // Approche 2 — tarif/jour × jours ouvrés
    calculAvecDeduction,    // Approche 3 — déduction jours fériés
    calculAvecBonus,        // Approche 4 — bonus jours fériés travaillés

    // Dispatcher
    calculer
  }
}