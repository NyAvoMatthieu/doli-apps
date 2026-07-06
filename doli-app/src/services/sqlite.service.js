import { apiFetch } from './api.js'

const BASE = '/api/sqlite'

export function getSalaires() {
  return apiFetch(`${BASE}/salaires`)
}

export function createSalaire(data) {
  return apiFetch(`${BASE}/salaires`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function resetData() {
  return apiFetch(`${BASE}/reset`, { method: 'DELETE' })
}

export function importCSV(formData) {
  return apiFetch(`${BASE}/import/csv`, {
    method: 'POST',
    body: formData
  })
}

export function importZIP(formData) {
  return apiFetch(`${BASE}/import/zip`, {
    method: 'POST',
    body: formData
  })
}

export function uploadPhoto(formData) {
  return fetch(`${BASE}/import/photo`, {
    method: 'POST',
    body: formData
  }).then(r => r.json())
}

export function getPhotoByDolibarrId(dolibarrId) {
  return apiFetch(`${BASE}/import/photo/${dolibarrId}`)
}

// ── Jours fériés ──
export function getJoursFeries() {
  return apiFetch(`${BASE}/jours-feries`)
}

export function createJourFerie(data) {
  return apiFetch(`${BASE}/jours-feries`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function updateJourFerie(id, data) {
  return apiFetch(`${BASE}/jours-feries/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}

export function deleteJourFerie(id) {
  return apiFetch(`${BASE}/jours-feries/${id}`, { method: 'DELETE' })
}