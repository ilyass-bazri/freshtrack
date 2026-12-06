const TOKEN_KEY = 'freshtrack_token'

// shortcut: token in localStorage, switch to Sanctum SPA cookie auth before any real deployment.
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

const MESSAGES = {
  403: 'Action réservée au gérant.',
  404: 'Élément introuvable. Il a peut-être été supprimé.',
  422: 'Corrigez les champs indiqués.',
  429: 'Trop de tentatives. Réessayez dans une minute.',
}

/** Single entry point to the Laravel API (proxied by Vite under /api). */
export async function api(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get()
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Serveur injoignable. Vérifiez que l’API Laravel est démarrée.')
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStore.clear()
      window.dispatchEvent(new Event('auth:expired'))
    }
    const message = res.status === 409 ? data.message : MESSAGES[res.status] ?? data.message ?? 'Erreur du serveur. Réessayez.'
    throw new ApiError(res.status, message, data.errors ?? {})
  }
  return data
}
