import { useState, useEffect } from 'react'
import { useCrud } from '../../hooks/useCrud'
import { registrationApi } from '../../api/registrationApi'
import '../requisition/Requisition.css'
import './Registration.css'

// ── SVG Icons (consistent with Projects, Footer, etc.) ────────────
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
)

const Icons = {
  document: (
    <IconContext size={22}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  list: (
    <IconContext size={22}>
      <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 7h8M8 12h8M8 17h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  checkCircle: (
    <IconContext size={22}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 12l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  clock: (
    <IconContext size={22}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="12 6 12 12 16 14" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  edit: (
    <IconContext>
      <path d="M17 3l4 4-12 12-4-1-1-4L17 3z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  user: (
    <IconContext>
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  trash: (
    <IconContext>
      <path d="M4 7h16M10 11v6M14 11v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M6 7h12l-1 13H7L6 7z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M9 4h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  search: (
    <IconContext size={16}>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="15" y1="15" x2="21" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  refresh: (
    <IconContext>
      <path d="M23 4v6h-6M1 20v-6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
}

// ── Helpers ──────────────────────────────────────────────────────
function fmt(val) { return val ?? '—' }
function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const SELECT_OPTS = {
  experience_level: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
  payment_type:     ['bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Cash', 'Other'],
  payment:          ['Paid', 'Pending', 'Waived'],
  gis_experience:   ['None', '< 1 year', '1–2 years', '3–5 years', '5+ years'],
  computer_skill:   ['Basic', 'Intermediate', 'Advanced'],
}

// ── Modal Overlay (no backdrop close) ────────────────────────────
function ModalOverlay({ onClose, children }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const h = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', h) }
  }, [onClose])
  return <div className="modal-overlay">{children}</div>
}

// ── RegistrationForm ──────────────────────────────────────────────
const EMPTY = {
  name: '', organization: '', office_address: '',
  mailing_address: '', mobile: '', email: '', education: '',
  computer_skill: '', gis_experience: '', experience_level: '',
  payment: '', payment_type: '', transaction_id: '',
}

function RegistrationForm({ editing, onSave, onClose, loading }) {
  const [form, setForm] = useState(editing ? { ...EMPTY, ...editing } : EMPTY)
  const [errors, setErrors] = useState({})

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: null })) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    try { await onSave(form) }
    catch (err) { if (err && typeof err === 'object' && !err.message) setErrors(err) }
  }

  const textField = (k, label, type = 'text', ph = '') => (
    <div className="form-field" key={k}>
      <label className="form-label">{label}</label>
      <input
        type={type}
        className={`form-input${errors[k] ? ' error' : ''}`}
        value={form[k]}
        onChange={e => set(k, e.target.value)}
        placeholder={ph}
      />
      {errors[k] && <p className="field-error">{Array.isArray(errors[k]) ? errors[k][0] : errors[k]}</p>}
    </div>
  )

  const selectField = (k, label) => (
    <div className="form-field" key={k}>
      <label className="form-label">{label}</label>
      <select
        className={`form-select${errors[k] ? ' error' : ''}`}
        value={form[k]}
        onChange={e => set(k, e.target.value)}
      >
        <option value="">— Select —</option>
        {(SELECT_OPTS[k] || []).map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      {errors[k] && <p className="field-error">{Array.isArray(errors[k]) ? errors[k][0] : errors[k]}</p>}
    </div>
  )

  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-card" style={{ maxWidth: 600 }}>
        <div className="modal-head">
          <div className="modal-head-icon">{Icons.edit}</div>
          <div>
            <h3>{editing ? 'Edit Registration' : 'New Registration'}</h3>
            <p>{editing ? 'Update participant registration' : 'Register a new training participant'}</p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {errors.general && <div className="error-banner" style={{ marginBottom: '0.875rem' }}>{errors.general}</div>}

            <p className="form-label" style={{ textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '0.5rem' }}>Personal Information</p>
            <div className="form-grid form-grid-2" style={{ marginBottom: '1rem' }}>
              {textField('name',         'Full Name',    'text', 'e.g. Md. Rahman')}
              {textField('organization', 'Organization', 'text', 'e.g. LGED')}
              {textField('mobile',       'Mobile',       'tel',  '+880...')}
              {textField('email',        'Email',        'email','email@example.com')}
              {textField('education',    'Education',    'text', 'e.g. B.Sc. in Geography')}
            </div>

            <p className="form-label" style={{ textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '0.5rem' }}>Address</p>
            <div className="form-grid form-grid-2" style={{ marginBottom: '1rem' }}>
              {textField('office_address',  'Office Address',  'text', 'Road, City')}
              {textField('mailing_address', 'Mailing Address', 'text', 'Road, City')}
            </div>

            <p className="form-label" style={{ textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '0.5rem' }}>Skills & Experience</p>
            <div className="form-grid form-grid-2" style={{ marginBottom: '1rem' }}>
              {selectField('computer_skill',  'Computer Skill')}
              {selectField('gis_experience',  'GIS Experience')}
              {selectField('experience_level','Experience Level')}
            </div>

            <p className="form-label" style={{ textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '0.5rem' }}>Payment</p>
            <div className="form-grid form-grid-2">
              {selectField('payment',      'Payment Status')}
              {selectField('payment_type', 'Payment Method')}
              {textField('transaction_id', 'Transaction ID', 'text', 'TXN-...')}
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <><span className="btn-spinner" /> Saving…</> : (editing ? 'Update' : 'Register')}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  )
}

// ── ViewModal ─────────────────────────────────────────────────────
function ViewModal({ item, onClose }) {
  const rows = [
    ['Full Name',        item.name],
    ['Organization',     item.organization],
    ['Office Address',   item.office_address],
    ['Mailing Address',  item.mailing_address],
    ['Mobile',           item.mobile],
    ['Email',            item.email],
    ['Education',        item.education],
    ['Computer Skill',   item.computer_skill],
    ['GIS Experience',   item.gis_experience],
    ['Experience Level', item.experience_level],
    ['Payment Status',   item.payment],
    ['Payment Method',   item.payment_type],
    ['Transaction ID',   item.transaction_id],
    ['Registered On',    fmtDate(item.created_at)],
  ]
  return (
    <ModalOverlay onClose={onClose}>
      <div className="modal-card" style={{ maxWidth: 580 }}>
        <div className="modal-head">
          <div className="modal-head-icon">{Icons.user}</div>
          <div><h3>Registration Details</h3><p>Participant #{item.id}</p></div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="view-grid view-grid-2">
            {rows.map(([k, v]) => (
              <div key={k} className="view-row">
                <span className="view-key">{k}</span>
                <span className="view-val">{fmt(v)}</span>
              </div>
            ))}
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
          <div className="confirm-icon">{Icons.trash}</div>
          <h3>Delete Registration?</h3>
          <p>This will permanently remove <strong>{item.name}</strong>'s registration. This action cannot be undone.</p>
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

// ── Payment badge helper ──────────────────────────────────────────
function PaymentBadge({ status }) {
  const map = { Paid: 'badge badge-green', Pending: 'badge badge-payment', Waived: 'badge badge-gray' }
  return <span className={map[status] ?? 'badge badge-gray'}>{status ?? '—'}</span>
}

// ── Table Skeleton Component (matches the 8‑column table) ─────────
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />

function TableSkeleton({ rows = 6 }) {
  return (
    <div className="skel-table-wrap">
      <div className="skel-table-inner">
        <div className="skel-table-head">
          <Shimmer className="skel-th" />{/* Name */}
          <Shimmer className="skel-th" />{/* Organization */}
          <Shimmer className="skel-th" />{/* Mobile */}
          <Shimmer className="skel-th" />{/* Email */}
          <Shimmer className="skel-th" />{/* Experience */}
          <Shimmer className="skel-th" />{/* Payment */}
          <Shimmer className="skel-th" />{/* Date */}
          <Shimmer className="skel-th" />{/* Actions */}
        </div>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="skel-table-row">
            <Shimmer className="skel-td-name" />
            <Shimmer className="skel-td-organization" />
            <Shimmer className="skel-td-mobile" />
            <Shimmer className="skel-td-email" />
            <Shimmer className="skel-td-experience" />
            <Shimmer className="skel-td-payment" />
            <Shimmer className="skel-td-date" />
            <div className="skel-td-actions">
              <Shimmer className="skel-btn" />
              <Shimmer className="skel-btn" />
              <Shimmer className="skel-btn" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────
export default function Registration() {
  const {
    items, meta, loading, params,
    modalOpen, editingItem, viewingItem,
    fetchData, createItem, updateItem, deleteItem,
    openCreateModal, openEditModal, openViewModal, closeModal,
    handlePageChange, handleSearch, handleSort,
  } = useCrud(registrationApi)

  const [deletingItem,  setDeletingItem]  = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [saving,        setSaving]        = useState(false)

  const handleSave = async (data) => {
    setSaving(true)
    try {
      if (editingItem) await updateItem(editingItem.id, data)
      else             await createItem(data)
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setDeleteLoading(true)
    try { await deleteItem(deletingItem.id); setDeletingItem(null) }
    finally { setDeleteLoading(false) }
  }

  const sortIcon = (f) => {
    if (params.sort_field !== f) return ' ↕'
    return params.sort_order === 'asc' ? ' ↑' : ' ↓'
  }

  const stats = [
    { label: 'Total',    value: meta?.total ?? '—', icon: Icons.document },
    { label: 'This Page', value: items.length,      icon: Icons.list },
    { label: 'Paid',     value: items.filter(i => i.payment === 'Paid').length,    icon: Icons.checkCircle },
    { label: 'Pending',  value: items.filter(i => i.payment === 'Pending').length, icon: Icons.clock },
  ]

  return (
    <div className="reg-page">
      <div className="reg-header">
        <div>
          <h2>Registrations</h2>
          <p className="text-muted">Manage training and workshop participant registrations.</p>
        </div>
        <button className="btn-primary" onClick={openCreateModal}>＋ New Registration</button>
      </div>

      <div className="stats-row">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div>
              <p className="stat-label">{s.label}</p>
              <p className="stat-value" style={{ textAlign: 'center' }}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <div className="search-wrap">
          <span className="search-icon">{Icons.search}</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, email or organization…"
            defaultValue={params.search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <button className="btn-ghost" onClick={() => fetchData()}>
          {Icons.refresh} Refresh
        </button>
      </div>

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
                    <th>Organization</th>
                    <th>Mobile</th>
                    <th>Email</th>
                    <th>Experience</th>
                    <th>Payment</th>
                    <th onClick={() => handleSort('created_at', params.sort_order === 'asc' ? 'desc' : 'asc')}>Date{sortIcon('created_at')}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr><td colSpan={8} className="empty-state">📭 No registrations found</td></tr>
                  ) : (
                    items.map(item => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                        <td>{item.organization}</td>
                        <td className="td-muted">{item.mobile}</td>
                        <td className="td-muted" style={{ fontSize: '0.8rem' }}>{item.email}</td>
                        <td><span className="badge badge-exp">{item.experience_level ?? '—'}</span></td>
                        <td><PaymentBadge status={item.payment} /></td>
                        <td className="td-muted">{fmtDate(item.created_at)}</td>
                        <td>
                          <div className="td-actions">
                            <button className="btn-icon" title="View"   onClick={() => openViewModal(item)}>👁️</button>
                            <button className="btn-icon" title="Edit"   onClick={() => openEditModal(item)}>✏️</button>
                            <button className="btn-icon danger" title="Delete" onClick={() => setDeletingItem(item)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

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

      {modalOpen && <RegistrationForm editing={editingItem} onSave={handleSave} onClose={closeModal} loading={saving} />}
      {viewingItem && !modalOpen && <ViewModal item={viewingItem} onClose={closeModal} />}
      {deletingItem && <DeleteConfirm item={deletingItem} onConfirm={handleDelete} onClose={() => setDeletingItem(null)} loading={deleteLoading} />}
    </div>
  )
}