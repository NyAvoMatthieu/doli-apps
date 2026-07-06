/**
 * Client HTTP centralisé basé sur fetch natif.
 * Fournit get / post / put / patch / delete avec :
 *   - injection automatique du token d'authentification
 *   - sérialisation / désérialisation JSON
 *   - normalisation des erreurs HTTP
 *   - émission d'un événement global sur expiration de session
 */

const BASE_URL = '/api'

/**
 * Classe d'erreur HTTP enrichie
 */
export class HttpError extends Error {
  constructor(status, message, data = null) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.data = data
  }
}

/**
 * Construit les headers par défaut, en injectant le token si présent.
 * @param {HeadersInit} extra - headers supplémentaires
 * @returns {Headers}
 */
function buildHeaders(extra = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json', ...extra })
  const token = sessionStorage.getItem('auth_token')
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  return headers
}

/**
 * Exécute une requête fetch et normalise la réponse.
 * @param {string} path      - chemin relatif à BASE_URL (ex: '/employees')
 * @param {RequestInit} init - options fetch
 * @returns {Promise<any>}   - corps de la réponse désérialisé
 */
async function request(path, init = {}) {
  const url = `${BASE_URL}${path}`

  const response = await fetch(url, {
    ...init,
    headers: buildHeaders(init.headers)
  })

  // Tentative de lecture JSON (certaines réponses 204 sont vides)
  const contentType = response.headers.get('Content-Type') ?? ''
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    if (response.status === 401) {
      sessionStorage.removeItem('auth_token')
      window.dispatchEvent(new CustomEvent('auth:expired'))
    }
    const message = (typeof data === 'object' ? data?.message : data) ?? `Erreur HTTP ${response.status}`
    throw new HttpError(response.status, message, data)
  }

  return data
}

// ─── Méthodes exposées ────────────────────────────────────────────────────────

const httpClient = {
  /** @param {string} path */
  get: (path) => request(path, { method: 'GET' }),

  /** @param {string} path @param {any} body */
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),

  /** @param {string} path @param {any} body */
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),

  /** @param {string} path @param {any} body */
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),

  /** @param {string} path */
  delete: (path) => request(path, { method: 'DELETE' }),

  /**
   * Envoi multipart (fichiers CSV, ZIP…)
   * Ne positionne pas Content-Type : le navigateur le fait avec le boundary.
   * @param {string} path
   * @param {FormData} formData
   */
  upload: (path, formData) => {
    const headers = new Headers()
    const token = sessionStorage.getItem('auth_token')
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return request(path, { method: 'POST', body: formData, headers })
  }
}

export default httpClient
