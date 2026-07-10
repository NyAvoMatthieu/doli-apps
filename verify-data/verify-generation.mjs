#!/usr/bin/env node
/**
 * Recalcule indépendamment les intervalles manquants + montants attendus pour
 * la génération "par mois" (même logique que GenerateSalaireMoisView.vue),
 * et compare au contenu réel de Dolibarr.
 *
 * Usage :
 *   node verify-generation.mjs --mois 3 --annee 2024 --tarifJour 20 --majoration 100 \
 *        --employes "Rasoabe,Rajenja" [--base http://localhost:5173]
 *
 * Note : le filtrage par poste/genre/heures de l'UI n'est pas reproduit ici
 * (ces champs sont stockés côté Dolibarr et le mapping exact peut varier) —
 * on demande directement la liste des salariés concernés via --employes (par nom).
 */
import { arg, fetchJson } from './csv.mjs'

const BASE = arg('base', 'http://localhost:5173')
const MOIS = Number(arg('mois'))
const ANNEE = Number(arg('annee'))
const TARIF = Number(arg('tarifJour'))
const MAJORATION = Number(arg('majoration', '0'))
const EMPLOYES = (arg('employes', '') || '').split(',').map(s => s.trim()).filter(Boolean)

if (!MOIS || !ANNEE || !TARIF || EMPLOYES.length === 0) {
  console.error('Usage: node verify-generation.mjs --mois 3 --annee 2024 --tarifJour 20 --majoration 100 --employes "Rasoabe,Rajenja" [--base http://localhost:5173]')
  process.exit(1)
}

// ── Dates : tout en UTC pour ne dépendre d'aucun fuseau local ──
const toUTCDate = (y, m, d) => new Date(Date.UTC(y, m - 1, d))
const estWeekend = date => { const j = date.getUTCDay(); return j === 0 || j === 6 }
const addDays = (date, n) => { const r = new Date(date); r.setUTCDate(r.getUTCDate() + n); return r }
const dateKey = date => date.toISOString().split('T')[0]
const fmt = date => `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${date.getUTCFullYear()}`

function feriesDansMois(feries, annee, mois) {
  const debut = toUTCDate(annee, mois, 1)
  const fin = new Date(Date.UTC(annee, mois, 0))
  const set = new Set()
  for (const f of feries) {
    const [fy, fm, fd] = f.date.split('-').map(Number)
    const d = f.recurrent ? toUTCDate(annee, fm, fd) : toUTCDate(fy, fm, fd)
    if (d >= debut && d <= fin && !estWeekend(d)) set.add(dateKey(d))
  }
  return set
}

function joursCouverts(salairesEmploye, annee, mois) {
  const debut = toUTCDate(annee, mois, 1)
  const fin = new Date(Date.UTC(annee, mois, 0))
  const set = new Set()
  for (const s of salairesEmploye) {
    let d1 = new Date(Number(s.datesp) * 1000)
    let d2 = new Date(Number(s.dateep) * 1000)
    if (d1 < debut) d1 = debut
    if (d2 > fin) d2 = fin
    for (let cur = new Date(d1); cur <= d2; cur = addDays(cur, 1)) set.add(dateKey(cur))
  }
  return set
}

function getIntervallesManquants(salairesEmploye, annee, mois) {
  const debutMois = toUTCDate(annee, mois, 1)
  const finMois = new Date(Date.UTC(annee, mois, 0))
  if (salairesEmploye.length === 0) return [{ debut: debutMois, fin: finMois }]

  const couverts = joursCouverts(salairesEmploye, annee, mois)
  const intervalles = []
  let debutGap = null
  for (let cur = new Date(debutMois); cur <= finMois; cur = addDays(cur, 1)) {
    if (!couverts.has(dateKey(cur))) {
      if (!debutGap) debutGap = new Date(cur)
    } else if (debutGap) {
      intervalles.push({ debut: debutGap, fin: addDays(cur, -1) })
      debutGap = null
    }
  }
  if (debutGap) intervalles.push({ debut: debutGap, fin: finMois })
  return intervalles
}

function calculerMontantIntervalle(debut, fin, tarifJour, pctMajoration, feriesSet) {
  let montant = 0, joursOuvres = 0, joursFeries = 0
  for (let cur = new Date(debut); cur <= fin; cur = addDays(cur, 1)) {
    if (estWeekend(cur)) continue
    if (feriesSet.has(dateKey(cur))) { montant += tarifJour * (1 + pctMajoration / 100); joursFeries++ }
    else { montant += tarifJour; joursOuvres++ }
  }
  return { montant: Math.round(montant), joursOuvres, joursFeries }
}

async function main() {
  const [users, salairesAll, feries] = await Promise.all([
    fetchJson(BASE, '/api/dolibarr/users?limit=500'),
    fetchJson(BASE, '/api/dolibarr/salaries?limit=500'),
    fetchJson(BASE, '/api/sqlite/jours-feries')
  ])

  const feriesSet = feriesDansMois(feries, ANNEE, MOIS)
  console.log(`📅 Jours fériés retenus pour ${MOIS}/${ANNEE} : ${[...feriesSet].join(', ') || '(aucun)'}\n`)

  let totalGlobalAttendu = 0
  let anomalies = 0

  for (const nom of EMPLOYES) {
    const user = users.find(u => (u.lastname || '').toLowerCase() === nom.toLowerCase())
    if (!user) { console.log(`✗ ${nom} — introuvable dans Dolibarr\n`); anomalies++; continue }

    const salairesEmploye = salairesAll.filter(s => String(s.fk_user) === String(user.id))
    const intervalles = getIntervallesManquants(salairesEmploye, ANNEE, MOIS)

    console.log(`── ${nom} (id ${user.id}) ──`)
    if (intervalles.length === 0) {
      console.log('  Mois déjà entièrement couvert, rien à générer.\n')
      continue
    }

    let totalAttendu = 0
    for (const interval of intervalles) {
      const { montant, joursOuvres, joursFeries } = calculerMontantIntervalle(interval.debut, interval.fin, TARIF, MAJORATION, feriesSet)
      totalAttendu += montant
      totalGlobalAttendu += montant

      const label = `${fmt(interval.debut)} → ${fmt(interval.fin)}`
      const debutJourEpoch = Math.floor(interval.debut.getTime() / 1000 / 86400)
      const finJourEpoch = Math.floor(interval.fin.getTime() / 1000 / 86400)

      const trouve = salairesAll.find(s =>
        String(s.fk_user) === String(user.id) &&
        Math.floor(Number(s.datesp) / 86400) === debutJourEpoch &&
        Math.floor(Number(s.dateep) / 86400) === finJourEpoch
      )

      if (!trouve) {
        console.log(`  ⏳ ${label} — attendu ${montant} MGA (${joursOuvres}j ouvrés + ${joursFeries}j fériés) — PAS ENCORE GÉNÉRÉ`)
      } else {
        const ecart = Math.abs(parseFloat(trouve.amount) - montant)
        if (ecart < 0.01) {
          console.log(`  ✓ ${label} — ${montant} MGA — OK (id ${trouve.id})`)
        } else {
          console.log(`  ✗ ${label} — attendu ${montant} MGA, trouvé ${trouve.amount} MGA (id ${trouve.id}) — ÉCART`)
          anomalies++
        }
      }
    }
    console.log(`  Total attendu pour ${nom} : ${totalAttendu} MGA\n`)
  }

  console.log(`═══ Total attendu (tous employés) : ${totalGlobalAttendu} MGA ═══`)
  if (anomalies > 0) process.exitCode = 1
}

main().catch(e => { console.error('Erreur :', e.message); process.exit(1) })
