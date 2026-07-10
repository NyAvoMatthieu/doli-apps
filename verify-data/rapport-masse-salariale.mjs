#!/usr/bin/env node
/**
 * Reproduit en ligne de commande les chiffres du Dashboard (useDashboard.js) :
 * total, masse salariale par genre, masse salariale par mois — sans graphique.
 * Utile pour comparer avec ce qu'affiche l'UI et détecter un décalage.
 *
 * Usage :
 *   node rapport-masse-salariale.mjs [--base http://localhost:5173]
 */
import { arg, fetchJson } from './csv.mjs'

const BASE = arg('base', 'http://localhost:5173')

function formatAmount(v) {
  return new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 2 }).format(v) + ' MGA'
}

async function main() {
  const [salaires, users] = await Promise.all([
    fetchJson(BASE, '/api/dolibarr/salaries?limit=500'),
    fetchJson(BASE, '/api/dolibarr/users?limit=500')
  ])

  const userMap = {}
  for (const u of users) userMap[u.id] = u

  // ── Total ──
  const total = salaires.reduce((s, x) => s + (Number(x.amount) || 0), 0)

  // ── Par genre (même règle que useDashboard.js : gender==='woman' → Femme, sinon Homme) ──
  const parGenre = { Homme: 0, Femme: 0 }
  for (const s of salaires) {
    const u = userMap[s.fk_user]
    const genre = u?.gender === 'woman' ? 'Femme' : 'Homme'
    parGenre[genre] += Number(s.amount) || 0
  }

  // ── Par mois (dateep = date de fin = date de règlement), regroupement en UTC ──
  const parMois = {}
  for (const s of salaires) {
    if (!s.dateep) continue
    const d = new Date(Number(s.dateep) * 1000)
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
    parMois[key] = (parMois[key] || 0) + (Number(s.amount) || 0)
  }

  const nbSalaries = new Set(salaires.map(s => String(s.fk_user))).size

  console.log('═══ Rapport masse salariale ═══\n')
  console.log(`Nombre de salariés distincts : ${nbSalaries}`)
  console.log(`Nombre de salaires (lignes)  : ${salaires.length}`)
  console.log(`Total masse salariale        : ${formatAmount(total)}\n`)

  console.log('── Par genre ──')
  for (const [genre, montant] of Object.entries(parGenre)) {
    const pct = total > 0 ? ((montant / total) * 100).toFixed(1) : '0.0'
    console.log(`  ${genre.padEnd(8)} : ${formatAmount(montant).padStart(16)}  (${pct}%)`)
  }

  console.log('\n── Par mois (date de fin / règlement) ──')
  for (const [mois, montant] of Object.entries(parMois).sort()) {
    console.log(`  ${mois} : ${formatAmount(montant)}`)
  }
}

main().catch(e => { console.error('Erreur :', e.message); process.exit(1) })
