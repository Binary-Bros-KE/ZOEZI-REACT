import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { FaUserPlus, FaKey, FaEdit, FaTrashAlt, FaLock, FaUnlock } from "react-icons/fa"
import { LuRefreshCcw } from "react-icons/lu"
import AdminLayout from "../AdminLayout/AdminLayout"
import { ADMIN_AUTH_KEY } from "../../../utils/adminFetch"

const API_BASE_URL = import.meta.env.VITE_SERVER_URL
const ADMIN_USERS_URL = `${API_BASE_URL}/api/admin/users`
const MIN_PASSWORD_LENGTH = 8

const GOLD = '#d4a644'
const DARK = '#2b2520'

const formatDateTime = (value) => value
  ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
  : "Never"

const request = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`)
  return data
}

const inputClass = "w-full px-4 py-2 border-2 rounded-lg focus:outline-none"

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b-2" style={{ borderColor: GOLD, backgroundColor: '#f5f5f3' }}>
          <h2 className="text-xl font-bold" style={{ color: DARK }}>{title}</h2>
        </div>
        <div className="p-6 space-y-4">{children}</div>
      </div>
    </div>
  )
}

function ModalButtons({ onCancel, confirmLabel, busy, danger }) {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="flex-1 px-4 py-2 rounded-lg font-semibold border-2 disabled:opacity-50"
        style={{ borderColor: DARK, color: DARK }}
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="flex-1 px-4 py-2 rounded-lg font-semibold text-white disabled:opacity-50"
        style={{ backgroundColor: danger ? '#d32f2f' : GOLD }}
      >
        {busy ? 'Saving...' : confirmLabel}
      </button>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1" style={{ color: DARK }}>{label}</label>
      {children}
    </div>
  )
}

export default function AdminUsers() {
  const [admins, setAdmins] = useState([])
  const [pendingEnvAdmins, setPendingEnvAdmins] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // modal: { mode: 'create' | 'edit' | 'reset' | 'self' | 'delete', admin? }
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchAdmins()
  }, [])

  const fetchAdmins = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await request(ADMIN_USERS_URL)
      setAdmins(data.data?.admins || [])
      setPendingEnvAdmins(data.data?.pendingEnvAdmins || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const openModal = (mode, admin = null) => {
    setModal({ mode, admin })
    setForm(mode === 'edit' ? { username: admin.username } : {})
    setBusy(false)
  }

  const closeModal = () => {
    if (!busy) setModal(null)
  }

  const setField = (name) => (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))

  const checkNewPassword = (password, confirm) => {
    if (!password || password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    if (password !== confirm) return 'Passwords do not match'
    return null
  }

  const run = async (action, successMessage) => {
    setBusy(true)
    try {
      const data = await action()
      toast.success(successMessage || data.message)
      setModal(null)
      fetchAdmins()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const { mode, admin } = modal

    if (mode === 'create') {
      const problem = checkNewPassword(form.password, form.confirm)
      if (problem) return toast.error(problem)
      return run(() => request(ADMIN_USERS_URL, {
        method: 'POST',
        body: JSON.stringify({ username: form.username, password: form.password })
      }))
    }

    if (mode === 'edit') {
      return run(() => request(`${ADMIN_USERS_URL}/${admin._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ username: form.username })
      }))
    }

    if (mode === 'reset') {
      const problem = checkNewPassword(form.password, form.confirm)
      if (problem) return toast.error(problem)
      return run(() => request(`${ADMIN_USERS_URL}/${admin._id}/password`, {
        method: 'PUT',
        body: JSON.stringify({ password: form.password })
      }))
    }

    if (mode === 'self') {
      const problem = checkNewPassword(form.newPassword, form.confirm)
      if (problem) return toast.error(problem)
      return run(async () => {
        const data = await request(`${ADMIN_USERS_URL}/me/password`, {
          method: 'PUT',
          body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword })
        })
        // Other sessions were logged out; keep this one going with the new token
        try {
          const auth = JSON.parse(localStorage.getItem(ADMIN_AUTH_KEY)) || {}
          localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify({ ...auth, token: data.data.token, expiresAt: data.data.expiresAt }))
        } catch {
          // ignore; the next request will prompt a fresh login
        }
        return data
      })
    }

    if (mode === 'delete') {
      return run(() => request(`${ADMIN_USERS_URL}/${admin._id}`, { method: 'DELETE' }))
    }
  }

  const toggleActive = (admin) => run(
    () => request(`${ADMIN_USERS_URL}/${admin._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !admin.active })
    }),
    admin.active ? `"${admin.username}" deactivated` : `"${admin.username}" activated`
  )

  const unlock = (admin) => run(() => request(`${ADMIN_USERS_URL}/${admin._id}/unlock`, { method: 'POST' }))

  const statusBadge = (admin) => {
    if (!admin.active) return { label: 'Inactive', color: '#6b7280' }
    if (admin.locked) return { label: 'Locked', color: '#f59e0b' }
    return { label: 'Active', color: '#2b8a3e' }
  }

  const iconButton = "p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold" style={{ color: DARK }}>Admin Users</h2>
            <p className="text-gray-600">Manage who can sign in to this admin panel</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => openModal('self')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold border-2"
              style={{ borderColor: DARK, color: DARK }}
            >
              <FaKey /> Change My Password
            </button>
            <button
              onClick={() => openModal('create')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-white"
              style={{ backgroundColor: GOLD }}
            >
              <FaUserPlus /> Add Admin
            </button>
            <button
              onClick={fetchAdmins}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-gray-600"
            >
              <LuRefreshCcw /> Refresh
            </button>
          </div>
        </div>

        {pendingEnvAdmins.length > 0 && (
          <div className="mb-6 p-4 rounded-lg border-l-4 bg-amber-50" style={{ borderColor: GOLD }}>
            <p className="text-sm" style={{ color: DARK }}>
              <strong>Not signed in yet:</strong> {pendingEnvAdmins.join(', ')}. These admins still come from the server's env file
              and will appear here after their first login.
            </p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-x-auto">
          {isLoading ? (
            <p className="p-6 text-gray-600">Loading admins...</p>
          ) : error ? (
            <div className="p-6">
              <p className="text-red-600 mb-3">❌ {error}</p>
              <button onClick={fetchAdmins} className="px-4 py-2 rounded-lg bg-gray-600 text-white font-semibold">Retry</button>
            </div>
          ) : admins.length === 0 ? (
            <p className="p-6 text-gray-600">No admin accounts yet.</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr style={{ backgroundColor: GOLD }}>
                  <th className="px-4 py-3 text-white font-bold">Username</th>
                  <th className="px-4 py-3 text-white font-bold">Status</th>
                  <th className="px-4 py-3 text-white font-bold">Last Login</th>
                  <th className="px-4 py-3 text-white font-bold">Created</th>
                  <th className="px-4 py-3 text-white font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => {
                  const badge = statusBadge(admin)
                  return (
                    <tr key={admin._id} className="border-b last:border-b-0">
                      <td className="px-4 py-3 font-semibold" style={{ color: DARK }}>
                        {admin.username}
                        {admin.isSelf && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">You</span>}
                        {admin.inEnv && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600" title="Still listed in the server env file">env</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-3 py-1 rounded-full text-xs font-bold text-white" style={{ backgroundColor: badge.color }}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDateTime(admin.lastLoginAt)}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDateTime(admin.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 text-lg">
                          <button className={iconButton} title="Edit username" onClick={() => openModal('edit', admin)} style={{ color: '#3b82f6' }}>
                            <FaEdit />
                          </button>
                          <button
                            className={iconButton}
                            title={admin.isSelf ? 'Use "Change My Password"' : 'Reset password'}
                            disabled={admin.isSelf}
                            onClick={() => openModal('reset', admin)}
                            style={{ color: GOLD }}
                          >
                            <FaKey />
                          </button>
                          {admin.locked && (
                            <button className={iconButton} title="Unlock (too many failed logins)" disabled={busy} onClick={() => unlock(admin)} style={{ color: '#f59e0b' }}>
                              <FaUnlock />
                            </button>
                          )}
                          <button
                            className={iconButton}
                            title={admin.isSelf ? 'You cannot deactivate yourself' : admin.active ? 'Deactivate' : 'Activate'}
                            disabled={admin.isSelf || busy}
                            onClick={() => toggleActive(admin)}
                            style={{ color: admin.active ? '#6b7280' : '#2b8a3e' }}
                          >
                            {admin.active ? <FaLock /> : <FaUnlock />}
                          </button>
                          <button
                            className={iconButton}
                            title={admin.isSelf ? 'You cannot delete yourself' : 'Delete'}
                            disabled={admin.isSelf}
                            onClick={() => openModal('delete', admin)}
                            style={{ color: '#ef4444' }}
                          >
                            <FaTrashAlt />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modal?.mode === 'create' && (
        <Modal title="➕ Add Admin" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Username">
              <input className={inputClass} style={{ borderColor: GOLD }} value={form.username || ''} onChange={setField('username')} autoFocus autoComplete="off" />
            </Field>
            <Field label={`Password (min ${MIN_PASSWORD_LENGTH} characters)`}>
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.password || ''} onChange={setField('password')} autoComplete="new-password" />
            </Field>
            <Field label="Confirm password">
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.confirm || ''} onChange={setField('confirm')} autoComplete="new-password" />
            </Field>
            <ModalButtons onCancel={closeModal} confirmLabel="Create Admin" busy={busy} />
          </form>
        </Modal>
      )}

      {modal?.mode === 'edit' && (
        <Modal title="✏️ Edit Admin" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Username">
              <input className={inputClass} style={{ borderColor: GOLD }} value={form.username || ''} onChange={setField('username')} autoFocus autoComplete="off" />
            </Field>
            {modal.admin.isSelf && (
              <p className="text-sm text-gray-600">You'll sign in with the new username next time.</p>
            )}
            <ModalButtons onCancel={closeModal} confirmLabel="Save" busy={busy} />
          </form>
        </Modal>
      )}

      {modal?.mode === 'reset' && (
        <Modal title={`🔑 Reset Password: ${modal.admin.username}`} onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-gray-600">They will be signed out everywhere and must use the new password.</p>
            <Field label={`New password (min ${MIN_PASSWORD_LENGTH} characters)`}>
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.password || ''} onChange={setField('password')} autoFocus autoComplete="new-password" />
            </Field>
            <Field label="Confirm new password">
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.confirm || ''} onChange={setField('confirm')} autoComplete="new-password" />
            </Field>
            <ModalButtons onCancel={closeModal} confirmLabel="Reset Password" busy={busy} />
          </form>
        </Modal>
      )}

      {modal?.mode === 'self' && (
        <Modal title="🔑 Change My Password" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Current password">
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.currentPassword || ''} onChange={setField('currentPassword')} autoFocus autoComplete="current-password" />
            </Field>
            <Field label={`New password (min ${MIN_PASSWORD_LENGTH} characters)`}>
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.newPassword || ''} onChange={setField('newPassword')} autoComplete="new-password" />
            </Field>
            <Field label="Confirm new password">
              <input type="password" className={inputClass} style={{ borderColor: GOLD }} value={form.confirm || ''} onChange={setField('confirm')} autoComplete="new-password" />
            </Field>
            <p className="text-sm text-gray-600">Your other sessions (other browsers or devices) will be signed out.</p>
            <ModalButtons onCancel={closeModal} confirmLabel="Change Password" busy={busy} />
          </form>
        </Modal>
      )}

      {modal?.mode === 'delete' && (
        <Modal title="🗑️ Delete Admin" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-gray-700">
              Permanently delete <strong>{modal.admin.username}</strong>? They will lose access immediately. This cannot be undone.
            </p>
            <p className="text-sm text-gray-600">To remove access temporarily, deactivate the account instead.</p>
            <ModalButtons onCancel={closeModal} confirmLabel="Delete Permanently" busy={busy} danger />
          </form>
        </Modal>
      )}
    </AdminLayout>
  )
}
