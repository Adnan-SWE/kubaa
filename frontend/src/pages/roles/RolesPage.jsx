import { useEffect, useState, useMemo, useCallback } from 'react'
import { toast } from 'react-toastify'
import { rolesApi } from '../../api/rolesApi'
import { permissionsApi } from '../../api/permissionsApi'
import { usePermission } from '../../hooks/usePermission'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import './RolesPage.css'

// ============================================================================
//  ROBUST DATA EXTRACTION HELPERS (unchanged)
// ============================================================================

function extractArrayFromResponse(res) {
  if (Array.isArray(res)) return res
  if (res && typeof res === 'object') {
    const knownKeys = ['data', 'permissions', 'items', 'results', 'records', 'rows']
    for (const key of knownKeys) {
      if (res[key] !== undefined) {
        const extracted = extractArrayFromResponse(res[key])
        if (extracted.length) return extracted
      }
    }
    if (Object.keys(res).every(k => !isNaN(parseInt(k)))) {
      return Object.values(res)
    }
    for (const key in res) {
      if (Array.isArray(res[key])) {
        return extractArrayFromResponse(res[key])
      }
    }
  }
  return []
}

function normalisePermission(perm) {
  if (typeof perm === 'string') return { id: perm, name: perm }
  if (perm && typeof perm === 'object') {
    const name =
      perm.name ??
      perm.permission ??
      perm.slug ??
      perm.key ??
      perm.code ??
      perm.permission_name ??
      perm.label ??
      (perm.id && typeof perm.id === 'string' ? perm.id : null)
    const finalName = name || String(perm.id || JSON.stringify(perm))
    const id = perm.id ?? finalName
    return { id, name: finalName, ...perm }
  }
  return { id: String(perm), name: String(perm) }
}

function extractPermissions(res) {
  return extractArrayFromResponse(res).map(normalisePermission)
}

function extractRoles(res) {
  return extractArrayFromResponse(res).map(normaliseRole)
}

function normaliseRole(role) {
  const rawPerms = role.permissions ?? []
  const permissions = rawPerms.map(p =>
    typeof p === 'string'
      ? { id: p, name: p }
      : { id: p.id ?? p.name, name: p.name ?? p.permission ?? p.slug, ...p }
  )
  return { ...role, permissions }
}

function groupPermissions(permissions) {
  return permissions.reduce((acc, perm) => {
    const name = perm.name
    if (!name) return acc
    const [module] = name.split('.')
    if (!acc[module]) acc[module] = []
    acc[module].push(perm)
    return acc
  }, {})
}

const MODULE_ICONS = {
  dashboard: '📊', team: '👥', users: '👤', roles: '🛡️', permissions: '🔑',
  slider: '🖼️', category: '🗂️', project: '📁', news: '📰', blog: '✍️',
  about: 'ℹ️', product: '📦', contact: '📬', client: '🤝', default: '⚙️',
}

// ============================================================================
//  THEME-AWARE INLINE MODAL (uses CSS variables)
// ============================================================================
function InlineModal({ title, onClose, children, wide }) {
  return (
    <div
      className="pm-overlay"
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
    >
      <div
        style={{
          background: 'var(--bg-card, #fff)',
          borderRadius: '16px',
          maxWidth: wide ? '920px' : '600px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          overflow: 'hidden',
          border: '1px solid var(--border, #e2e8f0)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--border, #e2e8f0)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
            background: 'var(--bg-page, #f8fafc)',
          }}
        >
          <h3 style={{
            fontSize: '17px',
            fontWeight: 800,
            margin: 0,
            color: 'var(--txt-primary, #0f172a)',
            letterSpacing: '-0.2px',
          }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              cursor: 'pointer',
              color: 'var(--txt-muted, #94a3b8)',
              lineHeight: 1,
              padding: '2px 6px',
              borderRadius: '6px',
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.target.style.background = 'var(--bg-hover, #f1f5f9)'}
            onMouseLeave={e => e.target.style.background = 'none'}
          >
            ×
          </button>
        </div>

        {/* Body — scrollable */}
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

// ============================================================================
//  PERMISSION GROUP CARD (new component for the redesigned permission UI)
// ============================================================================
function PermissionGroupCard({ module, perms, selectedPerms, toggleModule, togglePerm }) {
  const allChecked = perms.every(p => selectedPerms.includes(p.name))
  const someChecked = perms.some(p => selectedPerms.includes(p.name))
  const icon = MODULE_ICONS[module] || MODULE_ICONS.default
  const selectedCount = perms.filter(p => selectedPerms.includes(p.name)).length
  const isActive = selectedCount > 0

  return (
    <div className={`permission-group-card ${isActive ? 'permission-group-card--active' : ''}`}>
      <div className="permission-group-header">
        <label className="permission-group-header__label">
          <input
            type="checkbox"
            checked={allChecked}
            ref={el => { if (el) el.indeterminate = someChecked && !allChecked }}
            onChange={() => toggleModule(perms)}
            className="perm-checkbox"
          />
          <span className="perm-module-icon">{icon}</span>
          <span className="perm-module-name">{module}</span>
        </label>
        <span className="perm-group-selected">
          {selectedCount}/{perms.length}
        </span>
      </div>

      <div className="permission-group-body">
        {perms.map(perm => {
          const action = perm.name.split('.')[1] || perm.name
          const isChecked = selectedPerms.includes(perm.name)
          return (
            <label
              key={perm.id ?? perm.name}
              className={`permission-item ${isChecked ? 'permission-item--checked' : ''}`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => togglePerm(perm.name)}
                className="perm-checkbox"
              />
              <span className="perm-action-badge" data-action={action}>
                {action}
              </span>
              <span className="perm-item-name" title={perm.name}>
                {perm.name}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
//  MAIN COMPONENT
// ============================================================================
export default function RolesPage() {
  const { can } = usePermission()

  // ── State ──────────────────────────────────────────────────────────────
  const [roles, setRoles] = useState([])
  const [allPerms, setAllPerms] = useState([])
  const [loading, setLoading] = useState(false)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isPermsOpen, setIsPermsOpen] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [roleName, setRoleName] = useState('')
  const [nameError, setNameError] = useState('')
  const [selectedPerms, setSelectedPerms] = useState([])
  const [permSearch, setPermSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [permsLoading, setPermsLoading] = useState(false)

  const [confirm, setConfirm] = useState(null)

  // ── Data loading ───────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [rolesRes, permsRes] = await Promise.all([
        rolesApi.getAll(),
        permissionsApi.getAll(),
      ])
      setRoles(extractRoles(rolesRes))
      setAllPerms(extractPermissions(permsRes))
    } catch (err) {
      console.error('[RolesPage] load error:', err)
      toast.error('Failed to load roles and permissions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // ── Grouped permissions ────────────────────────────────────────────────
  const groupedPerms = useMemo(() => groupPermissions(allPerms), [allPerms])

  const filteredGrouped = useMemo(() => {
    if (!permSearch.trim()) return groupedPerms
    const q = permSearch.toLowerCase()
    const result = {}
    Object.entries(groupedPerms).forEach(([mod, perms]) => {
      const matched = perms.filter(p => p.name.toLowerCase().includes(q))
      if (matched.length) result[mod] = matched
    })
    return result
  }, [groupedPerms, permSearch])

  // ── Modal handlers ─────────────────────────────────────────────────────
  const openCreate = () => {
    setEditingRole(null)
    setRoleName('')
    setNameError('')
    setSelectedPerms([])
    setPermSearch('')
    setIsFormOpen(true)
  }

  const openEdit = (role) => {
    setEditingRole(role)
    setRoleName(role.name)
    setNameError('')
    setSelectedPerms(role.permissions.map(p => p.name))
    setPermSearch('')
    setIsFormOpen(true)
  }

  const openPermsModal = async (role) => {
    setPermsLoading(true)
    setEditingRole(role)
    setPermSearch('')
    setSelectedPerms(role.permissions.map(p => p.name))
    setIsPermsOpen(true)

    try {
      const res = await rolesApi.getOne(role.id)
      const fresh = normaliseRole(res.data?.data ?? role)
      setEditingRole(fresh)
      setSelectedPerms(fresh.permissions.map(p => p.name))
    } catch (err) {
      console.warn('[RolesPage] Could not refresh role permissions', err)
    } finally {
      setPermsLoading(false)
    }
  }

  const closeFormModal = () => {
    setIsFormOpen(false)
    setEditingRole(null)
    setRoleName('')
    setNameError('')
    setSelectedPerms([])
    setPermSearch('')
  }

  const closePermsModal = () => {
    setIsPermsOpen(false)
    setEditingRole(null)
    setSelectedPerms([])
    setPermSearch('')
    setPermsLoading(false)
  }

  // ── Permission toggle helpers ─────────────────────────────────────────
  const togglePerm = (name) =>
    setSelectedPerms(prev =>
      prev.includes(name) ? prev.filter(p => p !== name) : [...prev, name]
    )

  const toggleModule = (modPerms) => {
    const names = modPerms.map(p => p.name)
    const allChecked = names.every(n => selectedPerms.includes(n))
    if (allChecked) {
      setSelectedPerms(prev => prev.filter(n => !names.includes(n)))
    } else {
      setSelectedPerms(prev => [...new Set([...prev, ...names])])
    }
  }

  const selectAll = () => setSelectedPerms(allPerms.map(p => p.name))
  const clearAll = () => setSelectedPerms([])

  // ── Save role (create or update) ──────────────────────────────────────
  const handleSaveRole = async () => {
    const trimmed = roleName.trim()
    if (!trimmed) { setNameError('Role name is required'); return }
    setSaving(true)
    try {
      if (editingRole) {
        await rolesApi.update(editingRole.id, { name: trimmed })
        await rolesApi.assignPermissions(editingRole.id, selectedPerms)
        toast.success(`Role "${trimmed}" updated`)
      } else {
        const res = await rolesApi.create({ name: trimmed })
        const newRole = normaliseRole(res.data?.data ?? res)
        if (selectedPerms.length > 0) {
          await rolesApi.assignPermissions(newRole.id, selectedPerms)
        }
        toast.success(`Role "${trimmed}" created`)
      }
      closeFormModal()
      loadData()
    } catch (err) {
      const msg = err.response?.data?.errors?.name?.[0] ||
                  err.response?.data?.message ||
                  'Save failed'
      setNameError(msg)
    } finally {
      setSaving(false)
    }
  }

  // ── Save only permissions ─────────────────────────────────────────────
  const handleSavePerms = async () => {
    setSaving(true)
    try {
      await rolesApi.assignPermissions(editingRole.id, selectedPerms)
      toast.success(`Permissions saved for "${editingRole.name}"`)
      closePermsModal()
      loadData()
    } catch (err) {
      console.error('[RolesPage] assignPermissions error:', err)
      toast.error(err.response?.data?.message || 'Failed to save permissions')
    } finally {
      setSaving(false)
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────
  const askDelete = (role) => {
    setConfirm({
      title: 'Delete Role',
      message: `Delete the role "${role.name}"? Users assigned will lose access.`,
      variant: 'danger',
      onConfirm: () => handleDelete(role),
    })
  }

  const handleDelete = async (role) => {
    try {
      await rolesApi.delete(role.id)
      toast.success(`Role "${role.name}" deleted`)
      loadData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed')
    }
  }

  // ─── Shared permission panel (toolbar + grid) ─────────────────────────
  const renderPermissionsPanel = () => (
    <>
      <div className="perms-toolbar">
        <input
          type="text"
          placeholder="Search permissions…"
          value={permSearch}
          onChange={e => setPermSearch(e.target.value)}
          className="search-input perms-search"
          disabled={permsLoading}
        />
        <div className="perms-toolbar-actions">
          <button className="btn btn-ghost btn-sm" onClick={selectAll} disabled={permsLoading}>
            Select all
          </button>
          <button className="btn btn-ghost btn-sm" onClick={clearAll} disabled={permsLoading}>
            Clear all
          </button>
          <span className="perm-count-badge">
            {selectedPerms.length} / {allPerms.length}
          </span>
        </div>
      </div>

      {allPerms.length === 0 ? (
        <div className="perms-empty-notice">
          <span>⚠️</span>
          <p>No permissions found in the system.</p>
          <p style={{ fontSize: '12px' }}>Please check if the permissions API returned data.</p>
        </div>
      ) : Object.keys(filteredGrouped).length === 0 && permSearch ? (
        <div className="perms-empty">No permissions match your search.</div>
      ) : (
        <div className="permission-grid">
          {Object.entries(filteredGrouped).map(([module, perms]) => (
            <PermissionGroupCard
              key={module}
              module={module}
              perms={perms}
              selectedPerms={selectedPerms}
              toggleModule={toggleModule}
              togglePerm={togglePerm}
            />
          ))}
        </div>
      )}
    </>
  )

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="roles-page">

      {/* ─── Page Header ──────────────────────────────────────────────────── */}
      <div className="roles-header">
        <div className="roles-header__left">
          <h2 className="roles-header__title">Role Management</h2>
          <p className="roles-header__subtitle">
            Manage user roles and assign system permissions to control access.
          </p>
        </div>
        <div className="roles-header__right">
          <button className="btn btn-primary" onClick={openCreate}>
            + Add Role
          </button>
        </div>
      </div>

      {/* ─── Summary Bar ──────────────────────────────────────────────────── */}
      {!loading && roles.length > 0 && (
        <div className="roles-summary">
          <div className="summary-stat">
            <span className="summary-num">{roles.length}</span>
            <span className="summary-label">Total Roles</span>
          </div>
          <div className="summary-stat">
            <span className="summary-num">{allPerms.length}</span>
            <span className="summary-label">Permissions</span>
          </div>
          <div className="summary-stat">
            <span className="summary-num">
              {roles.reduce((n, r) => n + (r.permissions?.length ?? 0), 0)}
            </span>
            <span className="summary-label">Assignments</span>
          </div>
        </div>
      )}

      {/* ─── Roles Grid ───────────────────────────────────────────────────── */}
      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner" />
          <p>Loading roles…</p>
        </div>
      ) : roles.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🛡️</span>
          <p>No roles created yet.</p>
          <button className="btn btn-primary" onClick={openCreate}>Create First Role</button>
        </div>
      ) : (
        <div className="roles-grid">
          {roles.map(role => (
            <div key={role.id} className="role-card">
              {/* Accent stripe */}
              <div className="role-card__stripe" />

              <div className="role-card__body">
                {/* Card header */}
                <div className="role-card__header">
                  <div className="role-card__icon">🛡️</div>
                  <div className="role-card__meta">
                    <h3 className="role-name">{role.name}</h3>
                    <div className="role-card__badges">
                      <span className="badge-perm-count">
                        🔑 {role.permissions.length} permission{role.permissions.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Permission preview tags */}
                {role.permissions.length > 0 ? (
                  <div className="role-perms-preview">
                    {role.permissions.slice(0, 6).map(p => (
                      <span key={p.id ?? p.name} className="badge badge-perm-sm">{p.name}</span>
                    ))}
                    {role.permissions.length > 6 && (
                      <span className="badge badge-gray">+{role.permissions.length - 6} more</span>
                    )}
                  </div>
                ) : (
                  <p className="role-no-perms">No permissions assigned yet.</p>
                )}
              </div>

              {/* Action bar */}
              <div className="role-card__actions">
                <button className="btn btn-outline btn-sm" onClick={() => openEdit(role)}>
                  ✏️ Edit
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => openPermsModal(role)}>
                  🔑 Permissions
                </button>
                {role.name !== 'admin' && (
                  <button className="btn btn-danger btn-sm" onClick={() => askDelete(role)}>
                    🗑️ Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Role Form Modal ──────────────────────────────────────────────── */}
      {isFormOpen && (
        <InlineModal
          title={editingRole ? 'Edit Role' : 'Create Role'}
          onClose={closeFormModal}
          wide
        >
          <div className="modal-form">

            {/* Role Information Section */}
            <div className="form-section">
              <div className="form-section__header">
                <h4 className="form-section__title">
                  🏷️ Role Information
                </h4>
              </div>
              <div className="form-section__body">
                <div className="form-group">
                  <label htmlFor="roleName">
                    Role Name <span className="required">*</span>
                  </label>
                  <input
                    id="roleName"
                    type="text"
                    value={roleName}
                    onChange={e => { setRoleName(e.target.value); setNameError('') }}
                    placeholder="e.g. editor, moderator"
                    className={`form-input ${nameError ? 'form-input--error' : ''}`}
                    autoFocus
                    onKeyDown={e => e.key === 'Enter' && handleSaveRole()}
                  />
                  {nameError && <span className="form-error">{nameError}</span>}
                  <span className="form-hint">Use lowercase letters, numbers, or hyphens.</span>
                </div>
              </div>
            </div>

            {/* Permission Assignment Section */}
            <div className="form-section">
              <div className="form-section__header">
                <h4 className="form-section__title">
                  🔑 Permission Assignment
                </h4>
                <span className="perm-count-badge">
                  {selectedPerms.length} / {allPerms.length} selected
                </span>
              </div>
              <div className="form-section__body">
                {renderPermissionsPanel()}
              </div>
            </div>

            {/* Action buttons */}
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={closeFormModal} disabled={saving}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveRole} disabled={saving}>
                {saving ? 'Saving…' : editingRole ? 'Update Role' : 'Create Role'}
              </button>
            </div>
          </div>
        </InlineModal>
      )}

      {/* ─── Permissions Only Modal ───────────────────────────────────────── */}
      {isPermsOpen && editingRole && (
        <InlineModal
          title={`Permissions — ${editingRole.name}`}
          onClose={closePermsModal}
          wide
        >
          <div className="perms-modal-body">
            {permsLoading ? (
              <div className="perms-loading">
                <div className="loading-spinner" />
                <p>Loading permissions…</p>
              </div>
            ) : (
              renderPermissionsPanel()
            )}
          </div>

          <div className="modal-actions perms-modal-footer">
            <button className="btn btn-outline" onClick={closePermsModal} disabled={saving}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSavePerms}
              disabled={saving || permsLoading}
            >
              {saving ? 'Saving…' : `Save Permissions (${selectedPerms.length})`}
            </button>
          </div>
        </InlineModal>
      )}

      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
    </div>
  )
}