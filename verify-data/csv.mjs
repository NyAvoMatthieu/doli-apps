// Utilitaires de parsing CSV et dates, réutilisés par les scripts de vérification.
// Reproduit volontairement la même logique que ImportService.java / GenerateSalaireMoisView.vue
// pour que les comparaisons soient cohérentes avec ce que l'appli fait réellement.

/**
 * Parse une ligne CSV en gérant les guillemets doublés ("") et les virgules
 * dans les valeurs entre guillemets (même logique que parseCsvLine côté Java).
 */
export function parseCsvLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
        continue
      }
      inQuotes = !inQuotes
    } else if (c === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += c
    }
  }
  result.push(current)
  return result
}

/** Parse un CSV complet (avec en-tête) en tableau d'objets { colonne: valeur } */
export function parseCsv(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim() !== '')
  if (lines.length === 0) return []
  const header = parseCsvLine(lines[0]).map(h => h.trim())
  return lines.slice(1).map(line => {
    const cols = parseCsvLine(line)
    const row = {}
    header.forEach((h, i) => { row[h] = (cols[i] ?? '').trim() })
    return row
  })
}

/** "677,56" ou "677.56" → 677.56 */
export function parseMontant(str) {
  return parseFloat(String(str).trim().replace(',', '.'))
}

/** "08/03/2026" ou "08/03/26" → { y, m, d } */
export function parseDateFr(str) {
  const m = String(str).trim().match(/^(\d{2})\/(\d{2})\/(\d{2,4})$/)
  if (!m) return null
  let [, d, mo, y] = m
  if (y.length === 2) y = (Number(y) < 70 ? '20' : '19') + y
  return { y: Number(y), m: Number(mo), d: Number(d) }
}

/** { y, m, d } → timestamp Unix (secondes) à minuit UTC */
export function toUnixUTC({ y, m, d }) {
  return Math.floor(Date.UTC(y, m - 1, d) / 1000)
}

/** { y, m, d } → "dd/MM/yyyy" pour affichage */
export function fmtDate({ y, m, d }) {
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

/**
 * Parse le format custom des paiements : {["08/03/26",890],["08/03/26",300]}
 * → [{ date: {y,m,d}, montant }]
 */
export function parsePaiements(raw) {
  const result = []
  const re = /\["([^"]+)",([\d.,]+)\]/g
  let match
  while ((match = re.exec(raw))) {
    const date = parseDateFr(match[1])
    const montant = parseMontant(match[2])
    if (date) result.push({ date, montant })
  }
  return result
}

/** Écart en jours entiers entre deux timestamps Unix (valeur absolue) */
export function joursEcart(ts1, ts2) {
  return Math.round(Math.abs(Number(ts1) - Number(ts2)) / 86400)
}

/** Lit un argument --nom valeur depuis process.argv */
export function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`)
  return i !== -1 ? process.argv[i + 1] : def
}

export async function fetchJson(base, path) {
  const res = await fetch(`${base}${path}`)
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`)
  return res.json()
}
