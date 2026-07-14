import { useEffect, useState, useMemo } from 'react'
import { toast } from 'react-toastify'
import { permissionsApi } from '../../api/permissionsApi'
import { usePermission } from '../../hooks/usePermission'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import './PermissionsPage.css'

// ─── Constants ───────────────────────────────────────────────────────────────
const MODULE_ICONS = {
  dashboard: '📊', team: '👥', users: '👤', roles: '🛡️', permissions: '🔑',
  slider: '🖼️', category: '🗂️', project: '📁', news: '📰', blog: '✍️',
  about: 'ℹ️', product: '📦', contact: '📬', client: '🤝',
}
const ACTION_COLORS = {
  view: 'action--view', create: 'action--create',
  edit: 'action--edit', delete: 'action--delete',
}
const COMMON_ACTIONS = ['view', 'create', 'edit', 'delete']
const EMPTY_FORM = { name: '' }

// ─── Theme‑aware Inline Modal (reused from RolesPage, but we'll copy it here) ──
function InlineModal({ title, onClose, children }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--bg-card, #fff)',
          borderRadius: '14px',
          maxWidth: '600px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          overflow: 'hidden',
          border: '1px solid var(--border, #e2e8f0)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--border, #e2e8f0)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
            background: 'var(--bg-page, #f8fafc)',
          }}
        >
          <h3 style={{
            fontSize: '18px',
            fontWeight: 700,
            margin: 0,
            color: 'var(--txt-primary, #0f172a)',
          }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: 'var(--txt-muted, #94a3b8)',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>
        <div style={{
          padding: '24px',
          overflowY: 'auto',
          flex: 1,
          background: 'var(--bg-card, #fff)',
        }}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function PermissionsPage() {
  const { can } = usePermission()

  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState(new Set())

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [confirm, setConfirm] = useState(null)

  // ── Load ────────────────────────────────────────────────────────────────────
  const load = async () => {
    setLoading(true)
    try {
      const res = await permissionsApi.getAll()
      const data = res.data?.data
      const flat = Array.isArray(data) ? data : (data?.flat ?? [])
      setPermissions(flat)
    } catch {
      toast.error('Failed to load permissions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // ── Grouping & filtering ────────────────────────────────────────────────────
  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q
      ? permissions.filter(p => p.name.toLowerCase().includes(q))
      : permissions

    return filtered.reduce((acc, perm) => {
      const [module] = perm.name.split('.')
      if (!acc[module]) acc[module] = []
      acc[module].push(perm)
      return acc
    }, {})
  }, [permissions, search])

  const modules = Object.keys(grouped).sort()

  // ── Collapse / expand ────────────────────────────────────────────────────────
  const isOpen = (module) => !collapsed.has(module)

  const toggleModule = (module) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(module)) next.delete(module)
      else next.add(module)
      return next
    })
  }

  const expandAll = () => setCollapsed(new Set())
  const collapseAll = () => setCollapsed(new Set(modules))

  // ── Modal ───────────────────────────────────────────────────────────────────
  const openCreate = (prefillModule = '') => {
    setForm({ name: prefillModule ? `${prefillModule}.` : '' })
    setErrors({})
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (perm) => {
    setForm({ name: perm.name })
    setErrors({})
    setEditing(perm)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
  }

  const validate = () => {
    const errs = {}
    const name = form.name.trim()
    if (!name) {
      errs.name = 'Permission name is required'
      return errs
    }
    if (!/^[a-z_]+\.[a-z_]+$/.test(name)) {
      errs.name = 'Format must be: module.action (e.g. blog.create)'
    }
    return errs
  }

  const handleSave = async () => {
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await permissionsApi.update(editing.id, { name: form.name.trim() })
        toast.success('Permission updated')
      } else {
        await permissionsApi.create({ name: form.name.trim() })
        toast.success('Permission created')
      }
      closeModal()
      load()
    } catch (err) {
      const apiErr = err.response?.data?.errors?.name?.[0] || err.response?.data?.message
      if (apiErr) setErrors({ name: apiErr })
      else toast.error('Save failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // ── Delete ──────────────────────────────────────────────────────────────────
  const askDelete = (perm) => {
    setConfirm({
      title: 'Delete Permission',
      message: `Delete permission "${perm.name}"? Any roles using it will lose this access.`,
      variant: 'danger',
      onConfirm: () => handleDelete(perm),
    })
  }

  const handleDelete = async (perm) => {
    try {
      await permissionsApi.delete(perm.id)
      toast.success(`Permission "${perm.name}" deleted`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed')
    }
  }

  // ── Quick-create a module with all standard actions ─────────────────────────
  const quickCreateModule = async (moduleName) => {
    const missing = COMMON_ACTIONS.filter(
      action => !permissions.some(p => p.name === `${moduleName}.${action}`)
    )
    if (missing.length === 0) {
      toast.info('All standard permissions already exist')
      return
    }

    setSaving(true)
    try {
      await Promise.all(
        missing.map(action =>
          permissionsApi.create({ name: `${moduleName}.${action}` })
        )
      )
      toast.success(`Created ${missing.length} permissions for "${moduleName}"`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create permissions')
    } finally {
      setSaving(false)
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="perms-page">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>Permissions</h2>
          <p className="text-muted">
            Granular permissions grouped by module. Assign them to roles to control access.
          </p>
        </div>
        {can('permissions.create') && (
          <button className="btn btn-primary" onClick={() => openCreate()}>
            + Add Permission
          </button>
        )}
      </div>

      {/* ── Summary Bar ───────────────────────────────────────────────────── */}
      <div className="perms-summary">
        <div className="summary-stat">
          <span className="summary-num">{permissions.length}</span>
          <span className="summary-label">Total Permissions</span>
        </div>
        <div className="summary-stat">
          <span className="summary-num">{modules.length}</span>
          <span className="summary-label">Modules</span>
        </div>
        {COMMON_ACTIONS.map(a => (
          <div key={a} className="summary-stat">
            <span className="summary-num">
              {permissions.filter(p => p.name.endsWith(`.${a}`)).length}
            </span>
            <span className={`summary-label action-label action--${a}`}>{a}</span>
          </div>
        ))}
      </div>

      {/* ── Search + expand controls ───────────────────────────────────────── */}
      <div className="card search-card">
        <input
          type="text"
          placeholder="Search permissions by name or module…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="search-input"
        />
        {search && (
          <button className="btn btn-ghost btn-sm" onClick={() => setSearch('')}>✕ Clear</button>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button className="btn btn-ghost btn-sm" onClick={expandAll} title="Expand all modules">
            ↕ Expand
          </button>
          <button className="btn btn-ghost btn-sm" onClick={collapseAll} title="Collapse all modules">
            ↕ Collapse
          </button>
        </div>
      </div>

      {/* ── Module Groups ─────────────────────────────────────────────────── */}
      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner" /><p>Loading permissions…</p>
        </div>
      ) : modules.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🔑</span>
          <p>{search ? 'No permissions match your search.' : 'No permissions defined yet.'}</p>
          {can('permissions.create') && !search && (
            <button className="btn btn-primary" onClick={() => openCreate()}>
              Create First Permission
            </button>
          )}
        </div>
      ) : (
        <div className="module-list">
          {modules.map(module => {
            const perms = grouped[module]
            const icon = MODULE_ICONS[module] || '⚙️'
            const open = isOpen(module)

            return (
              <div key={module} className={`module-card ${open ? 'module-card--open' : ''}`}>
                {/* Module header */}
                <div className="module-header" onClick={() => toggleModule(module)}>
                  <div className="module-header-left">
                    <span className="module-icon">{icon}</span>
                    <span className="module-name">{module}</span>
                    <span className="module-count">{perms.length}</span>
                  </div>
                  <div className="module-header-right">
                    {can('permissions.create') && (
                      <button
                        className="btn btn-ghost btn-xs"
                        title={`Quick-create all standard permissions for "${module}"`}
                        onClick={e => { e.stopPropagation(); quickCreateModule(module) }}
                      >
                        ⚡ Fill
                      </button>
                    )}
                    {can('permissions.create') && (
                      <button
                        className="btn btn-ghost btn-xs"
                        title={`Add permission for "${module}"`}
                        onClick={e => { e.stopPropagation(); openCreate(module) }}
                      >
                        + Add
                      </button>
                    )}
                    <span className="chevron">{open ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* Permission rows */}
                {open && (
                  <div className="module-perms">
                    {perms.map(perm => {
                      const action = perm.name.split('.')[1] || perm.name
                      return (
                        <div key={perm.id} className="perm-row">
                          <div className="perm-row-left">
                            <span className={`action-pill ${ACTION_COLORS[action] || 'action--default'}`}>
                              {action}
                            </span>
                            <code className="perm-code">{perm.name}</code>
                          </div>
                          <div className="perm-row-right">
                            {can('permissions.edit') && (
                              <button
                                className="btn btn-ghost btn-xs"
                                onClick={() => openEdit(perm)}
                                title="Edit permission"
                              >
                                ✏️
                              </button>
                            )}
                            {can('permissions.delete') && (
                              <button
                                className="btn btn-ghost btn-xs btn-ghost--danger"
                                onClick={() => askDelete(perm)}
                                title="Delete permission"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ─── Create / Edit Modal ───────────────────────────────────────────── */}
      {modalOpen && (
        <InlineModal title={editing ? 'Edit Permission' : 'Add Permission'} onClose={closeModal}>
          <div className="modal-form">
            <div className="form-group">
              <label htmlFor="permName">
                Permission Name <span className="required">*</span>
              </label>
              <input
                id="permName"
                type="text"
                value={form.name}
                onChange={e => { setForm({ name: e.target.value }); setErrors({}) }}
                placeholder="module.action — e.g. blog.create"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`}
                autoFocus
                onKeyDown={e => e.key === 'Enter' && handleSave()}
              />
              {errors.name && <span className="form-error">{errors.name}</span>}
              <span className="form-hint">
                Format: <code>module.action</code> using lowercase letters and underscores only.<br />
                Examples: <code>blog.create</code>, <code>team.delete</code>, <code>news.view</code>
              </span>
            </div>

            {/* Quick action shortcuts */}
            {!editing && (
              <div className="quick-actions">
                <span className="quick-label">Quick actions:</span>
                {COMMON_ACTIONS.map(a => (
                  <button
                    key={a}
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => {
                      const prefix = form.name.includes('.')
                        ? form.name.split('.')[0]
                        : form.name
                      setForm({ name: prefix ? `${prefix}.${a}` : `.${a}` })
                      setErrors({})
                    }}
                  >
                    .{a}
                  </button>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-outline" onClick={closeModal} disabled={saving}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Permission'}
              </button>
            </div>
          </div>
        </InlineModal>
      )}

      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
    </div>
  )
}