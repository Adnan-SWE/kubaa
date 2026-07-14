/**
 * CommitteeSessions.jsx — Admin: Committee Session Management
 *
 * Full CRUD for committee sessions:
 *  • List with member count, status badge, sort, search, pagination
 *  • Create / Edit session modal
 *  • Status override modal
 *  • Delete confirmation
 *  • Navigate to members page per session
 *
 * Modal behaviour:
 *  • Does NOT close on backdrop click — only Cancel / ✕ / success close it.
 *  • Unsaved data is preserved until user intentionally dismisses.
 *
 * Styling: matches Gallery.jsx + MainLayout.jsx CSS variable system.
 * Supports dark mode via var(--*) tokens.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import './Committee.css'

// ── API helpers ───────────────────────────────────────────────────────────────
const getToken = () =>
  localStorage.getItem('token') ||
  localStorage.getItem('auth_token') ||
  localStorage.getItem('access_token') ||
  ''

const authHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
  Accept: 'application/json',
})

async function apiFetch(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { ...authHeaders(), ...opts.headers },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(body.message || `HTTP ${res.status}`)
    err.errors = body.errors || {}
    err.status = res.status
    throw err
  }
  return body
}

async function apiJSON(method, url, data) {
  return apiFetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = {
    active:   { bg: 'rgba(34,197,94,0.12)',  color: '#16a34a', label: 'Active'   },
    upcoming: { bg: 'rgba(59,130,246,0.12)', color: '#2563eb', label: 'Upcoming' },
    expired:  { bg: 'rgba(107,114,128,0.12)',color: '#6b7280', label: 'Expired'  },
  }
  const s = cfg[status] || cfg.expired
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 10px', borderRadius: 20,
      background: s.bg, color: s.color,
      fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.3px',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
      {s.label}
    </span>
  )
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────
function SkeletonRows({ count = 5 }) {
  return Array.from({ length: count }).map((_, i) => (
    <tr key={i}>
      {[180, 100, 90, 90, 70, 110].map((w, j) => (
        <td key={j} style={{ padding: '0.875rem 1rem' }}>
          <div className="cmt-skel shimmer" style={{ height: 14, width: w, borderRadius: 6 }} />
        </td>
      ))}
    </tr>
  ))
}

// ══════════════════════════════════════════════════════════════════════════════
//  SESSION FORM MODAL (Create / Edit)
// ══════════════════════════════════════════════════════════════════════════════
function SessionModal({ mode, session, onClose, onSaved }) {
  const isEdit = mode === 'edit'

  const [form, setForm] = useState({
    title:           session?.title        || '',
    session_name:    session?.session_name || '',
    start_date:      session?.start_date   || '',
    end_date:        session?.end_date     || '',
    description:     session?.description  || '',
    status:          session?.status       || '',
    status_override: session?.status_override || false,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const set = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    setErrors(e => ({ ...e, [key]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setSaving(true)
    try {
      const payload = {
        title:        form.title.trim(),
        session_name: form.session_name.trim(),
        start_date:   form.start_date,
        end_date:     form.end_date,
        description:  form.description.trim() || undefined,
      }
      // Only send status if override is active
      if (form.status_override && form.status) {
        payload.status          = form.status
        payload.status_override = true
      }

      let result
      if (isEdit) {
        result = await apiJSON('PUT', `/api/committee-sessions/${session.id}`, payload)
      } else {
        result = await apiJSON('POST', '/api/committee-sessions', payload)
      }
      toast.success(isEdit ? 'Session updated!' : 'Session created!')
      onSaved(result.data)
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length) {
        // Flatten Laravel validation arrays
        const flat = {}
        for (const [k, v] of Object.entries(err.errors)) {
          flat[k] = Array.isArray(v) ? v[0] : v
        }
        setErrors(flat)
      } else {
        toast.error(err.message || 'Save failed')
      }
    } finally {
      setSaving(false)
    }
  }

  // Prevent backdrop clicks from closing
  const stopProp = (e) => e.stopPropagation()

  return (
    <div className="cmt-overlay" onClick={stopProp /* intentionally no close on backdrop */}>
      <div className="cmt-modal" onClick={stopProp}>
        <div className="cmt-modal-header">
          <div className="cmt-modal-title-row">
            <div className="cmt-modal-icon cmt-icon-blue">📅</div>
            <div>
              <h3 className="cmt-modal-title">{isEdit ? 'Edit Session' : 'New Committee Session'}</h3>
              <p className="cmt-modal-sub">{isEdit ? 'Update session details' : 'Create a new committee tenure session'}</p>
            </div>
          </div>
          <button className="cmt-close-btn" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form className="cmt-form" onSubmit={handleSubmit} noValidate>

          <div className="cmt-field-row">
            <div className="cmt-field">
              <label className="cmt-label">Title <span className="cmt-required">*</span></label>
              <input
                className={`cmt-input${errors.title ? ' cmt-input-error' : ''}`}
                value={form.title}
                onChange={e => set('title', e.target.value)}
                placeholder="e.g. KUBAA Executive Committee 2024–2026"
              />
              {errors.title && <p className="cmt-error">{errors.title}</p>}
            </div>
            <div className="cmt-field">
              <label className="cmt-label">Session Name / Code <span className="cmt-required">*</span></label>
              <input
                className={`cmt-input${errors.session_name ? ' cmt-input-error' : ''}`}
                value={form.session_name}
                onChange={e => set('session_name', e.target.value)}
                placeholder="e.g. 2024-2026"
              />
              {errors.session_name && <p className="cmt-error">{errors.session_name}</p>}
            </div>
          </div>

          <div className="cmt-field-row">
            <div className="cmt-field">
              <label className="cmt-label">Start Date <span className="cmt-required">*</span></label>
              <input
                type="date"
                className={`cmt-input${errors.start_date ? ' cmt-input-error' : ''}`}
                value={form.start_date}
                onChange={e => set('start_date', e.target.value)}
              />
              {errors.start_date && <p className="cmt-error">{errors.start_date}</p>}
            </div>
            <div className="cmt-field">
              <label className="cmt-label">End Date <span className="cmt-required">*</span></label>
              <input
                type="date"
                className={`cmt-input${errors.end_date ? ' cmt-input-error' : ''}`}
                value={form.end_date}
                onChange={e => set('end_date', e.target.value)}
              />
              {errors.end_date && <p className="cmt-error">{errors.end_date}</p>}
            </div>
          </div>

          <div className="cmt-field">
            <label className="cmt-label">Description</label>
            <textarea
              className="cmt-input cmt-textarea"
              rows={3}
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Optional description of this committee session…"
            />
          </div>

          {/* Status override */}
          <div className="cmt-field">
            <label className="cmt-checkbox-row">
              <input
                type="checkbox"
                checked={form.status_override}
                onChange={e => set('status_override', e.target.checked)}
                className="cmt-checkbox"
              />
              <span className="cmt-label" style={{ marginBottom: 0 }}>Override automatic status</span>
            </label>
            <p className="cmt-hint">By default, status is computed from dates. Enable this to set it manually.</p>
            {form.status_override && (
              <select
                className="cmt-input cmt-select"
                value={form.status}
                onChange={e => set('status', e.target.value)}
                style={{ marginTop: '0.5rem' }}
              >
                <option value="">Select status…</option>
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
              </select>
            )}
            {errors.status && <p className="cmt-error">{errors.status}</p>}
          </div>

          <div className="cmt-modal-actions">
            <button type="button" className="cmt-btn cmt-btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="cmt-btn cmt-btn-primary" disabled={saving}>
              {saving ? <><span className="cmt-spinner" /> Saving…</> : isEdit ? 'Update Session' : 'Create Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  STATUS OVERRIDE MODAL
// ══════════════════════════════════════════════════════════════════════════════
function StatusModal({ session, onClose, onSaved }) {
  const [status, setStatus]   = useState(session.status || 'active')
  const [saving, setSaving]   = useState(false)

  const stopProp = (e) => e.stopPropagation()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await apiJSON('PATCH', `/api/committee-sessions/${session.id}/status`, {
        status,
        status_override: true,
      })
      toast.success('Status updated!')
      onSaved(result.data)
    } catch (err) {
      toast.error(err.message || 'Failed to update status')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cmt-overlay" onClick={stopProp}>
      <div className="cmt-modal cmt-modal-sm" onClick={stopProp}>
        <div className="cmt-modal-header">
          <div className="cmt-modal-title-row">
            <div className="cmt-modal-icon cmt-icon-amber">⚡</div>
            <div>
              <h3 className="cmt-modal-title">Override Status</h3>
              <p className="cmt-modal-sub">{session.title}</p>
            </div>
          </div>
          <button className="cmt-close-btn" onClick={onClose}>×</button>
        </div>
        <form className="cmt-form" onSubmit={handleSubmit}>
          <div className="cmt-field">
            <label className="cmt-label">New Status</label>
            <select className="cmt-input cmt-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
            </select>
            <p className="cmt-hint">This manually overrides the date-computed status.</p>
          </div>
          <div className="cmt-modal-actions">
            <button type="button" className="cmt-btn cmt-btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="cmt-btn cmt-btn-primary" disabled={saving}>
              {saving ? <><span className="cmt-spinner" /> Saving…</> : 'Apply'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  DELETE CONFIRM MODAL
// ══════════════════════════════════════════════════════════════════════════════
function DeleteModal({ session, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)

  const stopProp = (e) => e.stopPropagation()

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await apiFetch(`/api/committee-sessions/${session.id}`, { method: 'DELETE' })
      toast.success('Session deleted')
      onDeleted(session.id)
    } catch (err) {
      toast.error(err.message || 'Failed to delete')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="cmt-overlay" onClick={stopProp}>
      <div className="cmt-modal cmt-modal-sm" onClick={stopProp}>
        <div className="cmt-modal-header">
          <div className="cmt-modal-title-row">
            <div className="cmt-modal-icon cmt-icon-red">🗑</div>
            <div>
              <h3 className="cmt-modal-title">Delete Session</h3>
              <p className="cmt-modal-sub">This cannot be undone</p>
            </div>
          </div>
          <button className="cmt-close-btn" onClick={onClose} disabled={deleting}>×</button>
        </div>
        <div className="cmt-form">
          <p className="cmt-delete-msg">
            Are you sure you want to delete <strong>"{session.title}"</strong>?
            {session.members_count > 0 && (
              <span className="cmt-delete-warning">
                ⚠ This session has <strong>{session.members_count}</strong> member{session.members_count !== 1 ? 's' : ''} which will also be permanently deleted.
              </span>
            )}
          </p>
          <div className="cmt-modal-actions">
            <button className="cmt-btn cmt-btn-ghost" onClick={onClose} disabled={deleting}>Cancel</button>
            <button className="cmt-btn cmt-btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? <><span className="cmt-spinner" /> Deleting…</> : 'Delete Session'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ══════════════════════════════════════════════════════════════════════════════
export default function CommitteeSessions() {
  const navigate = useNavigate()

  const [sessions, setSessions]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [meta, setMeta]           = useState({ current_page: 1, last_page: 1, total: 0 })
  const [page, setPage]           = useState(1)
  const [search, setSearch]       = useState('')
  const [status, setStatus]       = useState('')
  const [sortField, setSortField] = useState('start_date')
  const [sortOrder, setSortOrder] = useState('desc')

  // Modal state
  const [modal, setModal]         = useState(null) // { mode: 'create'|'edit'|'status'|'delete', session }
  const searchTimer               = useRef(null)

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page,
        per_page: 15,
        search,
        sort_field: sortField,
        sort_order: sortOrder,
        ...(status ? { status } : {}),
      })
      const data = await apiFetch(`/api/committee-sessions?${params}`)
      setSessions(data.data || [])
      setMeta({
        current_page: data.meta?.current_page || 1,
        last_page:    data.meta?.last_page    || 1,
        total:        data.meta?.total        || 0,
      })
    } catch (err) {
      toast.error('Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }, [page, search, status, sortField, sortOrder])

  useEffect(() => { fetchSessions() }, [fetchSessions])

  // ── Search debounce ───────────────────────────────────────────────────────
  const handleSearch = (val) => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => { setSearch(val); setPage(1) }, 350)
  }

  // ── Sort ──────────────────────────────────────────────────────────────────
  const handleSort = (field) => {
    if (sortField === field) setSortOrder(o => o === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortOrder('asc') }
    setPage(1)
  }
  const sortIcon = (field) =>
    sortField === field ? (sortOrder === 'asc' ? ' ↑' : ' ↓') : ' ↕'

  // ── Modal callbacks ───────────────────────────────────────────────────────
  const handleSaved = (updated) => {
    setModal(null)
    fetchSessions()
  }
  const handleDeleted = (id) => {
    setModal(null)
    setSessions(s => s.filter(x => x.id !== id))
    setMeta(m => ({ ...m, total: Math.max(0, m.total - 1) }))
  }

  return (
    <div className="cmt-page">

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="cmt-page-header">
        <div>
          <h2 className="cmt-page-title">Committee Sessions</h2>
          <p className="cmt-page-sub">{meta.total} session{meta.total !== 1 ? 's' : ''} total</p>
        </div>
        <button
          className="cmt-btn cmt-btn-primary"
          onClick={() => setModal({ mode: 'create', session: null })}
        >
          + New Session
        </button>
      </div>

      {/* ── Filters ──────────────────────────────────────────────────────── */}
      <div className="cmt-filters">
        <div className="cmt-search-wrap">
          <span className="cmt-search-icon">🔍</span>
          <input
            className="cmt-search-input"
            type="text"
            placeholder="Search sessions…"
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <select
          className="cmt-input cmt-select cmt-filter-select"
          value={status}
          onChange={e => { setStatus(e.target.value); setPage(1) }}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="upcoming">Upcoming</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <div className="cmt-table-wrap">
        <div className="cmt-table-scroll">
        <table className="cmt-table">
          <thead>
            <tr>
              <th className="cmt-th sortable" onClick={() => handleSort('title')}>
                Title{sortIcon('title')}
              </th>
              <th className="cmt-th">Session Code</th>
              <th className="cmt-th sortable" onClick={() => handleSort('start_date')}>
                Dates{sortIcon('start_date')}
              </th>
              <th className="cmt-th">Status</th>
              <th className="cmt-th" style={{ textAlign: 'center' }}>Members</th>
              <th className="cmt-th cmt-th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonRows />
            ) : sessions.length === 0 ? (
              <tr className="cmt-empty-row">
                <td colSpan={6}>
                  <div className="cmt-empty">
                    <div className="cmt-empty-icon">📅</div>
                    <p className="cmt-empty-title">No sessions found</p>
                    <p className="cmt-empty-sub">Create your first committee session to get started.</p>
                  </div>
                </td>
              </tr>
            ) : sessions.map(s => (
              <tr key={s.id} className="cmt-row">
                <td className="cmt-td cmt-td-primary">
                  <div className="cmt-session-title">{s.title}</div>
                  {s.description && (
                    <div className="cmt-session-desc">{s.description}</div>
                  )}
                </td>
                <td className="cmt-td" data-label="Session Code">
                  <span className="cmt-code-badge">{s.session_name}</span>
                </td>
                <td className="cmt-td" data-label="Dates">
                  <span className="cmt-dates">
                    <span>{s.start_date}</span>
                    <span className="cmt-date-sep">→</span>
                    <span>{s.end_date}</span>
                  </span>
                </td>
                <td className="cmt-td" data-label="Status">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <StatusBadge status={s.status} />
                    {s.status_override && (
                      <span className="cmt-override-tag">override</span>
                    )}
                  </span>
                </td>
                <td className="cmt-td" data-label="Members" style={{ textAlign: 'center' }}>
                  <span className="cmt-count-badge">{s.members_count ?? 0}</span>
                </td>
                <td className="cmt-td cmt-td-actions">
                  <div className="cmt-actions">
                    <button
                      className="cmt-icon-btn cmt-icon-btn-primary"
                      title="Manage Members"
                      onClick={() => navigate(`/admin/committee-sessions/${s.id}/members`)}
                    >
                      👥
                    </button>
                    <button
                      className="cmt-icon-btn"
                      title="Override Status"
                      onClick={() => setModal({ mode: 'status', session: s })}
                    >
                      ⚡
                    </button>
                    <button
                      className="cmt-icon-btn"
                      title="Edit Session"
                      onClick={() => setModal({ mode: 'edit', session: s })}
                    >
                      ✏️
                    </button>
                    <button
                      className="cmt-icon-btn cmt-icon-btn-danger"
                      title="Delete Session"
                      onClick={() => setModal({ mode: 'delete', session: s })}
                    >
                      🗑
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* ── Pagination ───────────────────────────────────────────────────── */}
      {meta.last_page > 1 && (
        <div className="cmt-pagination">
          <button
            className="cmt-btn cmt-btn-ghost cmt-pag-btn"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >‹ Prev</button>
          <span className="cmt-pag-info">
            Page {meta.current_page} of {meta.last_page}
          </span>
          <button
            className="cmt-btn cmt-btn-ghost cmt-pag-btn"
            disabled={page >= meta.last_page}
            onClick={() => setPage(p => p + 1)}
          >Next ›</button>
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────────────────── */}
      {modal?.mode === 'create' && (
        <SessionModal mode="create" session={null} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
      {modal?.mode === 'edit' && (
        <SessionModal mode="edit" session={modal.session} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
      {modal?.mode === 'status' && (
        <StatusModal session={modal.session} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
      {modal?.mode === 'delete' && (
        <DeleteModal session={modal.session} onClose={() => setModal(null)} onDeleted={handleDeleted} />
      )}
    </div>
  )
}