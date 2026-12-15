// Attaches the admin token to API requests made from admin pages,
// so the ~50 admin fetch calls don't each need to set the header.
const API_BASE_URL = import.meta.env.VITE_SERVER_URL

export const ADMIN_AUTH_KEY = 'adminAuth'
export const ADMIN_AUTH_EXPIRED_EVENT = 'admin-auth-expired'

export const getAdminToken = () => {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_AUTH_KEY))?.token || null
  } catch {
    return null
  }
}

const isApiRequest = (url) => Boolean(API_BASE_URL) && url.startsWith(API_BASE_URL)
const isAdminPage = () => window.location.pathname.startsWith('/admin')
const isLoginRequest = (url) => url.startsWith(`${API_BASE_URL}/api/admin/auth`)

export const installAdminFetch = () => {
  if (window.__adminFetchInstalled) return
  window.__adminFetchInstalled = true

  const originalFetch = window.fetch.bind(window)

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const token = getAdminToken()

    if (!token || !isAdminPage() || !isApiRequest(url) || isLoginRequest(url)) {
      return originalFetch(input, init)
    }

    // Leave requests that already carry their own credentials alone
    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined))
    if (headers.has('Authorization')) {
      return originalFetch(input, init)
    }
    headers.set('Authorization', `Bearer ${token}`)

    const response = await originalFetch(input, { ...init, headers })

    // Token expired, revoked or forged: drop the session so the login prompt shows again
    if (response.status === 401) {
      localStorage.removeItem(ADMIN_AUTH_KEY)
      window.dispatchEvent(new Event(ADMIN_AUTH_EXPIRED_EVENT))
    }

    return response
  }
}
