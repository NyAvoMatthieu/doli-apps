const DOLAPIKEY = import.meta.env.DOLAPIKEY

const headers = {
  'DOLAPIKEY': DOLAPIKEY,
  'Content-Type': 'application/json'
}

async function doFetch(url, options = {}) {
  const res = await fetch(url, { headers, ...options })
  if (!res.ok) {
    const text = await res.text()
    console.error('Dolibarr error:', res.status, text)
    throw new Error(`HTTP ${res.status} — ${text}`)
  }
  const text = await res.text()
  if (!text || text.trim() === '') return []
  try {
    return JSON.parse(text)
  } catch (e) {
    console.error('JSON parse error:', text)
    return []
  }
}

export function getEmployes() {
  return doFetch('/api/dolibarr/users?limit=500&sortfield=t.rowid&sortorder=ASC')
}

export function getAllSalaires() {
  return doFetch('/api/dolibarr/salaries?limit=100')
}

// Récupère un salaire précis par son id (utile pour la page "Payer ce salaire")
export function getSalaireById(id) {
  return doFetch(`/api/dolibarr/salaries/${id}`)
}

// export function createEmploye(data) {
//   return doFetch('/api/dolibarr/hrm/employees', {
//     method: 'POST',
//     body: JSON.stringify(data)
//   })
// }
// Créer un employé/user avec son salaire inclus
export function createEmploye(data) {
  return doFetch('/api/dolibarr/users', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function createSalaire(data) {
  return doFetch('/api/dolibarr/salaries', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function deleteSalaire(id) {
  return doFetch(`/api/dolibarr/salaries/${id}`, { method: 'DELETE' })
}

export function deleteEmploye(id) {
  return doFetch(`/api/dolibarr/users/${id}`, { method: 'DELETE' })
}

export function getUserById(id) {
  return doFetch(`/api/dolibarr/users/${id}`)
}

export function deletePaiement(id) {
  return doFetch(`/api/dolibarr/salaries/${id}/payments`, { method: 'DELETE' })
}

export function getSalairesByUser(fkUser) {
  return doFetch(`/api/dolibarr/salaries?sortfield=t.datesp&sortorder=DESC&limit=500`)
    .then(list => list.filter(s => String(s.fk_user) === String(fkUser)))
}

export function getAllPayments() {
  return doFetch('/api/dolibarr/salaries/payments?limit=500')
}

export function getPaymentsBySalaire(salaireId) {
  return getAllPayments().then(payments =>
    payments.filter(p => String(p.fk_salary) === String(salaireId))
  )
}

const ACCOUNT_ID = 1

export function createPaiement(salaireId, data) {
  const id = String(salaireId)
  return doFetch(`/api/dolibarr/salaries/${salaireId}/payments`, {
    method: 'POST',
    body: JSON.stringify({
      paiementtype: 6,
      datepaye: Number(data.date),           // ← forcer number
      chid: Number(salaireId),               // ← forcer number
      amounts: { [id]: Number(data.amount) }, // ← clé string, valeur number
      accountid: ACCOUNT_ID
    })
  })
}