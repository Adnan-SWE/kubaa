import { useState, useCallback, useEffect, useRef } from 'react'
import { toast } from 'react-toastify'
import { useCrud } from '../../hooks/useCrud'
import { requisitionApi } from '../../api/requisitionApi'
import './Requisition.css'

// ── Helpers ──────────────────────────────────────────────────────
const STORAGE_BASE = (import.meta.env.VITE_STORAGE_URL ?? import.meta.env.VITE_API_URL?.replace('/api', '') ?? '').replace(/\/$/, '')

function fmt(val) {
  return val ?? '—'
}
function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function fileUrl(path) {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  const clean = path.replace(/^\/+/, '')
  return `${STORAGE_BASE}/storage/${clean}`
}

function fileName(path) {
  if (!path) return 'attachment'
  return path.split('/').pop() || 'attachment'
}

async function downloadFile(url, name) {
  try {
    const res = await fetch(url, { credentials: 'same-origin' })
    if (!res.ok) throw new Error('Download failed')
    const blob = await res.blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    URL.revokeObjectURL(a.href)
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

// ── Modal Overlay (FIXED: no backdrop close) ─────────────────────
function ModalOverlay({ onClose, children }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const h = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', h) }
  }, [onClose])
  // ✅ Removed onClick on overlay → backdrop click does nothing
  return (
    <div className="modal-overlay">
      {children}
    </div>
  )
}

// ── RequisitionForm (Create / Edit) ──────────────────────────────
const EMPTY_FORM = { name: '', company_name: '', project: '', contact: '', location: '', email: '', file: '' }

function RequisitionForm({ editing, onSave, onClose, loading }) {
  const [form, setForm] = useState(editing ? { ...editing, file: editing.file ?? '' } : EMPTY_FORM)
  const [errors, setErrors] = useState({})

  const set = (key, val) => { setForm(f => ({ ...f, [key]: val })); setErrors(e => ({ ...e, [key]: null })) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    try {
      await onSave(form)
    } catch (err) {
      if (err && typeof err === 'object' && !err.message) setErrors(err)
    }
  }

  const field = (key, label, type = 'text', placeholder = '') => (
    <div className="form-field">
      <label className="form-label">{label}</label>
      <input
        type={type}
        className={`form-input${errors[key] ? ' error' : ''}`}
        value={form[key]}
        onChange={e => set(key, e.target.value)}
        placeholder={placeholder}
      />
      {errors[key] && <p className="field-error">{Array.isArray(errors[key]) ? errors[key][0] : errors[key]}</p>}
    </div>
  )

  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-card">
        <div className="modal-head">
          <div className="modal-head-icon">📋</div>
          <div>
            <h3>{editing ? 'Edit Requisition' : 'New Requisition'}</h3>
            <p>{editing ? 'Update requisition details' : 'Fill in the details to create a requisition'}</p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {errors.general && <div className="error-banner" style={{ marginBottom: '0.875rem' }}>{errors.general}</div>}
            <div className="form-grid form-grid-2">
              {field('name',         'Contact Name',   'text', 'Full name')}
              {field('company_name', 'Company Name',   'text', 'Organisation or company')}
              {field('project',      'Project',        'text', 'Project title or reference')}
              {field('contact',      'Phone / Contact','text', '+880...')}
              {field('location',     'Location',       'text', 'City or district')}
              {field('email',        'Email',          'email','email@example.com')}
            </div>
            <div className="form-grid" style={{ marginTop: '1rem' }}>
              <div className="form-field">
                <label className="form-label">Attachment / File URL <span style={{ fontWeight: 400, color: 'var(--txt-muted)' }}>(optional)</span></label>
                <input
                  type="text"
                  className={`form-input${errors.file ? ' error' : ''}`}
                  value={form.file}
                  onChange={e => set('file', e.target.value)}
                  placeholder="https://... or leave blank"
                />
                {errors.file && <p className="field-error">{Array.isArray(errors.file) ? errors.file[0] : errors.file}</p>}
              </div>
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <><span className="btn-spinner" /> Saving…</> : (editing ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  )
}

// ── AttachmentCell — reusable in table and ViewModal ─────────────
function AttachmentCell({ file }) {
  if (!file) return <span className="no-attachment">No Attachment</span>
  const url  = fileUrl(file)
  const name = fileName(file)
  return (
    <button
      className="btn-download"
      title={`Download ${name}`}
      onClick={() => downloadFile(url, name)}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      Download
    </button>
  )
}

// ── ViewModal ─────────────────────────────────────────────────────
function ViewModal({ item, onClose }) {
  const textRows = [
    ['Contact Name',  item.name],
    ['Company',       item.company_name],
    ['Project',       item.project],
    ['Phone',         item.contact],
    ['Location',      item.location],
    ['Email',         item.email],
    ['Submitted',     fmtDate(item.created_at)],
  ]
  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-card">
        <div className="modal-head">
          <div className="modal-head-icon">👁️</div>
          <div><h3>Requisition Details</h3><p>#{item.id}</p></div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="view-grid view-grid-2">
            {textRows.map(([k, v]) => (
              <div key={k} className="view-row">
                <span className="view-key">{k}</span>
                <span className="view-val">{fmt(v)}</span>
              </div>
            ))}
            <div className="view-row view-row-full">
              <span className="view-key">Attachment</span>
              <span className="view-val">
                <AttachmentCell file={item.file} />
              </span>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </ModalOverlay>
  )
}

// ── DeleteConfirm ─────────────────────────────────────────────────
function DeleteConfirm({ item, onConfirm, onClose, loading }) {
  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-card" style={{ maxWidth: 400 }}>
        <div className="confirm-body">
          <div className="confirm-icon">🗑️</div>
          <h3>Delete Requisition?</h3>
          <p>This will permanently remove <strong>{item.name}</strong>'s requisition. This action cannot be undone.</p>
        </div>
        <div className="modal-foot">
          <button className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <><span className="btn-spinner" /> Deleting…</> : 'Delete'}
          </button>
        </div>
      </div>
    </ModalOverlay>
  )
}

// ── Table Skeleton Component ─────────────────────────────────────
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['name', 'company', 'project', 'contact', 'email', 'attachment', 'date', 'actions'].map(col => (
        <Shimmer key={col} className="skel-th" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-name" />
        <Shimmer className="skel-td-company" />
        <Shimmer className="skel-td-project" />
        <Shimmer className="skel-td-contact" />
        <Shimmer className="skel-td-email" />
        <Shimmer className="skel-td-attachment" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
)

// ── Main Page ─────────────────────────────────────────────────────
export default function Requisition() {
  const {
    items, meta, loading, params,
    modalOpen, editingItem, viewingItem,
    fetchData, createItem, updateItem, deleteItem,
    openCreateModal, openEditModal, openViewModal, closeModal,
    handlePageChange, handleSearch, handleSort,
  } = useCrud(requisitionApi)

  const [deletingItem, setDeletingItem] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const searchRef = useRef(null)

  const handleSave = async (data) => {
    setSaving(true)
    try {
      if (editingItem) await updateItem(editingItem.id, data)
      else             await createItem(data)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleteLoading(true)
    try {
      await deleteItem(deletingItem.id)
      setDeletingItem(null)
    } catch { /* toast shown in useCrud */ }
    finally { setDeleteLoading(false) }
  }

  const sortIcon = (field) => {
    if (params.sort_field !== field) return ' ↕'
    return params.sort_order === 'asc' ? ' ↑' : ' ↓'
  }

  const withAttachment = items.filter(i => i.file).length

  const stats = [
    { label: 'Total',           value: meta?.total ?? '—', icon: '📋' },
    { label: 'This Page',       value: items.length,        icon: '📄' },
    { label: 'With Attachment', value: withAttachment,      icon: '📎' },
  ]

  return (
    <div className="req-page">
      {/* Header */}
      <div className="req-header">
        <div>
          <h2>Requisitions</h2>
          <p className="text-muted">Manage all incoming service / project requisitions.</p>
        </div>
        <button className="btn-primary" onClick={openCreateModal}>＋ New Requisition</button>
      </div>

      {/* Stats */}
      <div className="stats-row">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div>
              <p className="stat-label">{s.label}</p>
              <p className="stat-value">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input
            ref={searchRef}
            type="text"
            className="search-input"
            placeholder="Search by name, company, project or email…"
            defaultValue={params.search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <button className="btn-ghost" onClick={() => fetchData()}>⟳ Refresh</button>
      </div>

      {/* Table or Skeleton */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <>
          <div className="table-card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name', params.sort_order === 'asc' ? 'desc' : 'asc')}>Name{sortIcon('name')}</th>
                    <th onClick={() => handleSort('company_name', params.sort_order === 'asc' ? 'desc' : 'asc')}>Company{sortIcon('company_name')}</th>
                    <th>Project</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Attachment</th>
                    <th onClick={() => handleSort('created_at', params.sort_order === 'asc' ? 'desc' : 'asc')}>Submitted{sortIcon('created_at')}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr><td colSpan={8} className="empty-state">📭 No requisitions found</td></tr>
                  ) : (
                    items.map(item => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                        <td>{item.company_name}</td>
                        <td>{item.project}</td>
                        <td className="td-muted">{item.contact}</td>
                        <td className="td-muted" style={{ fontSize: '0.8rem' }}>{item.email}</td>
                        <td><AttachmentCell file={item.file} /></td>
                        <td className="td-muted">{fmtDate(item.created_at)}</td>
                        <td>
                          <div className="td-actions">
                            <button className="btn-icon" title="View" onClick={() => openViewModal(item)}>👁️</button>
                            <button className="btn-icon" title="Edit" onClick={() => openEditModal(item)}>✏️</button>
                            <button className="btn-icon danger" title="Delete" onClick={() => setDeletingItem(item)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {meta && meta.last_page > 1 && (
              <div className="pagination">
                <span className="pagination-info">
                  Showing {((meta.current_page - 1) * meta.per_page) + 1}–{Math.min(meta.current_page * meta.per_page, meta.total)} of {meta.total}
                </span>
                <div className="pagination-btns">
                  <button className="page-btn" disabled={meta.current_page === 1} onClick={() => handlePageChange(meta.current_page - 1)}>‹</button>
                  {Array.from({ length: meta.last_page }, (_, i) => i + 1)
                    .filter(p => Math.abs(p - meta.current_page) <= 2)
                    .map(p => (
                      <button key={p} className={`page-btn${p === meta.current_page ? ' active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>
                    ))}
                  <button className="page-btn" disabled={meta.current_page === meta.last_page} onClick={() => handlePageChange(meta.current_page + 1)}>›</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      {modalOpen && (
        <RequisitionForm editing={editingItem} onSave={handleSave} onClose={closeModal} loading={saving} />
      )}
      {viewingItem && !modalOpen && (
        <ViewModal item={viewingItem} onClose={closeModal} />
      )}
      {deletingItem && (
        <DeleteConfirm item={deletingItem} onConfirm={handleDelete} onClose={() => setDeletingItem(null)} loading={deleteLoading} />
      )}
    </div>
  )
}