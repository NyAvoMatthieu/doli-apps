#!/usr/bin/env node
/**
 * Vérifie que les employés / salaires / paiements d'un import CSV (Feuille 1 + Feuille 2)
 * existent bien dans Dolibarr, avec les bons montants et les bonnes dates.
 *
 * Usage :
 *   node verify-import.mjs --employes Feuille_1.csv --salaires Feuille_2.csv [--base http://localhost:5173] [--tolerance 1]
 *
 * Prérequis : le serveur Vite (npm run dev, port 5173 par défaut) doit tourner,
 * car c'est lui qui proxifie /api/dolibarr/* avec la clé DOLAPIKEY.
 */
import { readFileSync } from 'fs'
import { parseCsv, parseMontant, parseDateFr, toUnixUTC, fmtDate, parsePaiements, joursEcart, arg, fetchJson } from './csv.mjs'

const BASE = arg('base', 'http://localhost:5173')
const empFile = arg('employes')
const salFile = arg('salaires')
const TOLERANCE = Number(arg('tolerance', '1')) // jours de tolérance sur les dates

if (!empFile || !salFile) {
  console.error('Usage: node verify-import.mjs --employes Feuille_1.csv --salaires Feuille_2.csv [--base http://localhost:5173] [--tolerance 1]')
  process.exit(1)
}

async function main() {
  const employesCsv = parseCsv(readFileSync(empFile, 'utf-8'))
  const salairesCsv = parseCsv(readFileSync(salFile, 'utf-8'))

  console.log(`📄 CSV : ${employesCsv.length} employé(s), ${salairesCsv.length} ligne(s) de salaire\n`)

  const [dolibarrUsers, dolibarrSalaires, dolibarrPaiements] = await Promise.all([
    fetchJson(BASE, '/api/dolibarr/users?limit=500'),
    fetchJson(BASE, '/api/dolibarr/salaries?limit=500'),
    fetchJson(BASE, '/api/dolibarr/salaries/payments?limit=500')
  ])

  console.log(`🗄️  Dolibarr : ${dolibarrUsers.length} user(s), ${dolibarrSalaires.length} salaire(s), ${dolibarrPaiements.length} paiement(s)\n`)

  // ── 1. Employés : ref_employe (CSV) → nom → id Dolibarr (par lastname) ──
  console.log('── Employés ──')
  const mappingNomToId = {}
  let employesOk = 0, employesManquants = 0
  for (const emp of employesCsv) {
    const match = dolibarrUsers.find(u => (u.lastname || '').trim().toLowerCase() === emp.nom.trim().toLowerCase())
    if (match) {
      mappingNomToId[emp.nom] = match.id
      console.log(`  ✓ ${emp.nom} → Dolibarr id ${match.id}`)
      employesOk++
    } else {
      console.log(`  ✗ ${emp.nom} — INTROUVABLE dans Dolibarr`)
      employesManquants++
    }
  }

  // ── 2. Salaires + paiements ──
  console.log('\n── Salaires ──')
  let salairesOk = 0, salairesEcartDate = 0, salairesManquants = 0
  let paiementsOk = 0, paiementsManquants = 0

  for (const row of salairesCsv) {
    const emp = employesCsv.find(e => e.ref_employe === row.ref_employe)
    const nomEmploye = emp?.nom ?? `ref#${row.ref_employe}`
    const fkUser = mappingNomToId[nomEmploye]
    const montantAttendu = parseMontant(row.montant)
    const dateDebut = parseDateFr(row.date_debut)
    const dateFin = parseDateFr(row.date_fin)
    const tsFin = dateFin ? toUnixUTC(dateFin) : null

    if (!fkUser) {
      console.log(`  ✗ Salaire réf ${row.ref_salaire} (${nomEmploye}) — employé introuvable, ignoré`)
      salairesManquants++
      continue
    }

    const candidat = dolibarrSalaires.find(s =>
      String(s.fk_user) === String(fkUser) &&
      Math.abs(parseFloat(s.amount) - montantAttendu) < 0.01 &&
      (tsFin === null || joursEcart(s.dateep, tsFin) <= TOLERANCE)
    )

    if (!candidat) {
      console.log(`  ✗ Salaire réf ${row.ref_salaire} (${nomEmploye}, ${montantAttendu} MGA, fin ${row.date_fin}) — INTROUVABLE dans Dolibarr`)
      salairesManquants++
      continue
    }

    const ecart = tsFin !== null ? joursEcart(candidat.dateep, tsFin) : 0
    if (ecart > 0) {
      console.log(`  ⚠ Salaire réf ${row.ref_salaire} (${nomEmploye}) trouvé (id ${candidat.id}) mais date décalée de ${ecart} jour(s)`)
      salairesEcartDate++
    } else {
      console.log(`  ✓ Salaire réf ${row.ref_salaire} (${nomEmploye}) → Dolibarr id ${candidat.id}`)
    }
    salairesOk++

    // Paiements rattachés à cette ligne
    const paiementsCsv = row.paiement ? parsePaiements(row.paiement) : []
    for (const p of paiementsCsv) {
      const tsPaiement = toUnixUTC(p.date)
      const paiementMatch = dolibarrPaiements.find(pay =>
        String(pay.fk_salary) === String(candidat.id) &&
        Math.abs(parseFloat(pay.amount) - p.montant) < 0.01 &&
        joursEcart(pay.datep || pay.datepaye, tsPaiement) <= TOLERANCE
      )
      if (paiementMatch) {
        paiementsOk++
      } else {
        console.log(`     ✗ Paiement ${p.montant} MGA du ${fmtDate(p.date)} — INTROUVABLE`)
        paiementsManquants++
      }
    }
  }

  console.log('\n═══ Résumé ═══')
  console.log(`Employés  : ${employesOk} trouvés, ${employesManquants} manquants`)
  console.log(`Salaires  : ${salairesOk} trouvés (dont ${salairesEcartDate} avec écart de date > ${TOLERANCE}j), ${salairesManquants} manquants`)
  console.log(`Paiements : ${paiementsOk} trouvés, ${paiementsManquants} manquants`)

  if (employesManquants + salairesManquants + paiementsManquants > 0) process.exitCode = 1
}

main().catch(e => { console.error('Erreur :', e.message); process.exit(1) })
