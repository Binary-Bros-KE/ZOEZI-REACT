// Attaches the admin token to API requests made from admin pages,
// so the ~50 admin fetch calls don't each need to set the header.
const API_BASE_URL = import.meta.env.VITE_SERVER_URL

export const ADMIN_AUTH_KEY = 'adminAuth'
export const ADMIN_AUTH_EXPIRED_EVENT = 'admin-auth-expired'
export const ADMIN_AUTH_LOGIN_EVENT = 'admin-auth-login'

// Must match the 401 message from the server's admin guards
const ADMIN_AUTH_REQUIRED_MESSAGE = 'Admin authentication required'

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

// Resolves with the token once the admin logs in through the login prompt
const waitForAdminLogin = () => new Promise((resolve) => {
  window.addEventListener(ADMIN_AUTH_LOGIN_EVENT, () => resolve(getAdminToken()), { once: true })
})

const isAdminAuthFailure = async (response) => {
  if (response.status !== 401) return false
  try {
    const body = await response.clone().json()
    return body?.message === ADMIN_AUTH_REQUIRED_MESSAGE
  } catch {
    return false
  }
}

export const installAdminFetch = () => {
  if (window.__adminFetchInstalled) return
  window.__adminFetchInstalled = true

  const originalFetch = window.fetch.bind(window)

  const sendWithToken = (input, init, headers, token) => {
    headers.set('Authorization', `Bearer ${token}`)
    return originalFetch(input, { ...init, headers })
  }

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url

    if (!isAdminPage() || !isApiRequest(url) || isLoginRequest(url)) {
      return originalFetch(input, init)
    }

    // Leave requests that already carry their own credentials alone
    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined))
    if (headers.has('Authorization')) {
      return originalFetch(input, init)
    }

    // Pages load data on mount, before the admin has logged in; hold those requests until they do
    const token = getAdminToken() || await waitForAdminLogin()

    const response = await sendWithToken(input, init, headers, token)
    if (!(await isAdminAuthFailure(response))) return response

    // Token expired, revoked or forged: drop the session, show the login prompt, then retry once.
    // The guard rejects before the route handler runs, so retrying is safe.
    localStorage.removeItem(ADMIN_AUTH_KEY)
    window.dispatchEvent(new Event(ADMIN_AUTH_EXPIRED_EVENT))
    return sendWithToken(input, init, headers, await waitForAdminLogin())
  }
}
