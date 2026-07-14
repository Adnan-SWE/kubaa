import { useState, useEffect } from 'react'
import { usersApi } from '../../api/usersApi'
import { rolesApi } from '../../api/rolesApi'
import { useCrud } from '../../hooks/useCrud'
import { usePermission } from '../../hooks/usePermission'
import Pagination from '../../components/common/Pagination'
import { toast } from 'react-toastify'
import './UsersPage.css'

const EMPTY_FORM = { name: '', email: '', password: '', role: '' }
const GRAD_CYCLE = ['gradient-1','gradient-2','gradient-3','gradient-4','gradient-5','gradient-6','gradient-7','gradient-8']

function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}
function getGradient(id) {
  return GRAD_CYCLE[(id - 1) % GRAD_CYCLE.length]
}

export default function UsersPage() {
  const { can } = usePermission()

  const {
    items: users,
    meta,
    loading,
    modalOpen,
    editingItem,
    openCreateModal,
    openEditModal,
    deleteItem,
    closeModal,
    handlePageChange,
    handleSearch,
    fetchData,
  } = useCrud(usersApi, {
    defaultParams: {
      page: 1,
      per_page: 15,
      search: '',
      sort_field: 'created_at',
      sort_order: 'desc',
    },
  })

  const [roles, setRoles] = useState([])
  const [rolesLoaded, setRolesLoaded] = useState(false)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)

  // ESC key handler for modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (modalOpen) closeModal()
        if (confirmDelete) setConfirmDelete(null)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [modalOpen, confirmDelete, closeModal])

  // Load roles lazily once on first modal open
  const ensureRoles = async () => {
    if (rolesLoaded) return
    try {
      const res = await rolesApi.getAll()
      setRoles(res.data?.data ?? [])
      setRolesLoaded(true)
    } catch {}
  }

  const handleOpenCreate = async () => {
    await ensureRoles()
    setFormData(EMPTY_FORM)
    setErrors({})
    openCreateModal()
  }

  const handleOpenEdit = async (user) => {
    await ensureRoles()
    setFormData({
      name:     user.name,
      email:    user.email,
      password: '',
      role:     user.roles?.[0] ?? '',
    })
    setErrors({})
    openEditModal(user)
  }

  const validate = () => {
    const errs = {}
    if (!formData.name.trim())  errs.name  = 'Full name is required'
    if (!formData.email.trim()) errs.email = 'Email address is required'
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Please enter a valid email'
    if (!editingItem && !formData.password) errs.password = 'Password is required'
    if (!editingItem && formData.password && formData.password.length < 6)
      errs.password = 'Password must be at least 6 characters'
    return errs
  }

  const handleSubmit = async () => {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSubmitting(true)
    setErrors({})

    try {
      const payload = { ...formData }
      if (editingItem && !payload.password) delete payload.password

      if (editingItem) {
        await usersApi.update(editingItem.id, payload)
        toast.success('User updated successfully')
      } else {
        await usersApi.create(payload)
        toast.success('User created successfully')
      }
      closeModal()
      await fetchData()
    } catch (err) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors)
      } else {
        toast.error(err.response?.data?.message || 'Operation failed')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (user) => {
    setConfirmDelete({
      id: user.id,
      name: user.name,
      onConfirm: async () => {
        try {
          await deleteItem(user.id)
          setConfirmDelete(null)
        } catch {
          setConfirmDelete(null)
        }
      },
    })
  }

  return (
    <div className="users-page">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>Users</h2>
          <p className="text-muted">Manage system users, roles, and access permissions.</p>
        </div>
        {can('users.create') && (
          <button className="btn-primary" onClick={handleOpenCreate}>
            + New User
          </button>
        )}
      </div>

      {/* ── Table Card ────────────────────────────────────────────────────── */}
      <div className="card">

        {/* Search */}
        <div className="search-bar">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search by name or email..."
              onChange={(e) => handleSearch(e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        {/* Table */}
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="loading-cell">
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '32px' }}>
                      <div className="spinner" />
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    <div className="empty-state-inline">
                      <span>👤</span>
                      <p>No users found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user, i) => (
                  <tr key={user.id}>
                    <td className="serial">
                      {(meta?.current_page - 1) * (meta?.per_page ?? 15) + i + 1}
                    </td>

                    <td>
                      <div className="user-cell">
                        <div className={`user-avatar ${getGradient(user.id)}`}>
                          {getInitials(user.name)}
                        </div>
                        <div>
                          <div className="user-name">{user.name}</div>
                          <div className="user-email-sub">{user.email}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      {user.roles?.length > 0
                        ? user.roles.map(r => (
                            <span key={r} className="badge badge-role">{r}</span>
                          ))
                        : <span className="badge badge-gray">No role</span>
                      }
                    </td>

                    <td>
                      {user.is_active !== false
                        ? <span className="badge-status badge-status--active"><span className="badge-dot" />Active</span>
                        : <span className="badge-status badge-status--inactive"><span className="badge-dot" />Inactive</span>
                      }
                    </td>

                    <td className="date-cell">
                      {user.created_at?.split(' ')[0] ?? user.created_at?.split('T')[0] ?? '—'}
                    </td>

                    <td className="actions-cell">
                      <div className="action-buttons">
                        {can('users.edit') && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleOpenEdit(user)}
                          >
                            Edit
                          </button>
                        )}
                        {can('users.delete') && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(user)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={meta} onPageChange={handlePageChange} />
      </div>

      {/* ── Create / Edit Modal (fixed: no backdrop close) ────────────────── */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? `Edit — ${editingItem.name}` : 'Add New User'}</h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name <span className="required">*</span></label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => { setFormData({ ...formData, name: e.target.value }); setErrors({ ...errors, name: '' }) }}
                    placeholder="John Doe"
                    autoFocus
                  />
                  {errors.name && <span className="form-error">{Array.isArray(errors.name) ? errors.name[0] : errors.name}</span>}
                </div>

                <div className="form-group">
                  <label>Email Address <span className="required">*</span></label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setErrors({ ...errors, email: '' }) }}
                    placeholder="john@example.com"
                  />
                  {errors.email && <span className="form-error">{Array.isArray(errors.email) ? errors.email[0] : errors.email}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>
                    {editingItem ? 'New Password' : 'Password'}{' '}
                    <span className="required">{!editingItem ? '*' : ''}</span>
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => { setFormData({ ...formData, password: e.target.value }); setErrors({ ...errors, password: '' }) }}
                    placeholder={editingItem ? 'Leave blank to keep current' : 'Min. 6 characters'}
                  />
                  {errors.password && <span className="form-error">{Array.isArray(errors.password) ? errors.password[0] : errors.password}</span>}
                </div>

                <div className="form-group">
                  <label>Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="">— No role assigned —</option>
                    {roles.map(r => (
                      <option key={r.id} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-outline" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button type="button" className="btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Saving...' : editingItem ? 'Save Changes' : 'Add User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal (inline, no backdrop close) ───────────────── */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete User</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-body" style={{ paddingBottom: '0.75rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete "{confirmDelete.name}"? This action cannot be undone.
              </p>
            </div>
            <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
              <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button
                type="button"
                className="btn-primary delete-confirm-btn"
                onClick={confirmDelete.onConfirm}
                style={{ background: '#ef4444', background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}