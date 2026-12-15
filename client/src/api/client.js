// Sunucuyla konusan tek yer. Her istege (varsa) JWT eklenir, hatalar tek bicimde firlatilir.
const TOKEN_KEY = 'otel_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Sunucudan gelen hata: durum kodu (401, 409 ...) ve alan bazli ayrintilar (details) tasir
export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message)
    this.status = status
    this.details = details
  }

  // Formda alan altinda gostermek icin: { email: 'Gecerli bir e-posta girin', ... }
  fieldErrors() {
    const out = {}
    for (const d of this.details) if (!out[d.field]) out[d.field] = d.message
    return out
  }
}

// 401 gelirse (oturum suresi doldu) AuthContext'e haber vermek icin
let onUnauthorized = () => {}
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}

export async function api(path, { method = 'GET', body, query } = {}) {
  let url = `/api${path}`
  if (query) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') params.set(k, v)
    }
    const qs = params.toString()
    if (qs) url += `?${qs}`
  }

  const headers = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.')
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)

  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized()
    throw new ApiError(res.status, data?.error || 'Beklenmeyen bir hata oluştu', data?.details || [])
  }
  return data
}
