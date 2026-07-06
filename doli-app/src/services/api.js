export async function apiFetch(url, options = {}) {
  const isFormData = options.body instanceof FormData

  const headers = isFormData
    ? { ...options.headers }
    : { 'Content-Type': 'application/json', ...options.headers }

  const res = await fetch(url, {
    ...options,
    headers
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`HTTP ${res.status} — ${text || res.statusText}`)
  }

  const contentType = res.headers.get('content-type')
  if (contentType && contentType.includes('application/json')) {
    return res.json()
  }
  return res.text()
}
