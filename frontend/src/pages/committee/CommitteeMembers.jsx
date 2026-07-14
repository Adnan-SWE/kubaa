/**
 * CommitteeMembers.jsx — Admin: Committee Member Management
 *
 * Manages members within a specific committee session.
 * Accessed via /admin/committee-sessions/:sessionId/members
 *
 * Features:
 *  • Breadcrumb back to sessions list
 *  • Session info banner with status badge
 *  • Member table with publish toggle, display order, photo preview
 *  • Create / Edit member modal (multipart form with photo upload)
 *  • Delete confirmation modal
 *  • All modals: NO backdrop-click close; Cancel/✕ only
 *
 * Designation uniqueness is enforced on the backend; errors are surfaced
 * clearly in the form.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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
    err.status  = res.status
    throw err
  }
  return body
}

// ── Status badge (reused) ─────────────────────────────────────────────────────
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
      fontSize: '0.75rem', fontWeight: 700,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color }} />
      {s.label}
    </span>
  )
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────
function SkeletonRows({ count = 5 }) {
  return Array.from({ length: count }).map((_, i) => (
    <tr key={i}>
      {[44, 140, 120, 60, 80, 70, 100].map((w, j) => (
        <td key={j} style={{ padding: '0.875rem 1rem' }}>
          <div className="cmt-skel shimmer" style={{
            height: j === 0 ? 40 : 14, width: j === 0 ? 40 : w,
            borderRadius: j === 0 ? '50%' : 6,
          }} />
        </td>
      ))}
    </tr>
  ))
}

// ── Avatar ─────────────────────────────────────────────────────────────────────
function MemberAvatar({ src, name, size = 40 }) {
  const [err, setErr] = useState(false)
  const initials = name
    ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '?'

  if (src && !err) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setErr(true)}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover',
          border: '2px solid var(--border)', flexShrink: 0 }}
      />
    )
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: 'rgba(99,102,241,0.12)', border: '2px solid rgba(99,102,241,0.2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.35, fontWeight: 700, color: 'var(--accent)',
    }}>
      {initials}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  MEMBER FORM MODAL (Create / Edit)
// ══════════════════════════════════════════════════════════════════════════════
function MemberModal({ mode, member, sessionId, onClose, onSaved }) {
  const isEdit = mode === 'edit'

  const [form, setForm] = useState({
    member_name:   member?.member_name  || '',
    designation:   member?.designation  || '',
    email:         member?.email        || '',
    phone:         member?.phone        || '',
    display_order: member?.display_order ?? 0,
    bio:           member?.bio          || '',
    is_published:  member?.is_published ?? true,
    social_facebook: member?.social_links?.facebook || '',
    social_linkedin: member?.social_links?.linkedin || '',
    social_twitter:  member?.social_links?.twitter  || '',
  })
  const [errors, setErrors]       = useState({})
  const [saving, setSaving]       = useState(false)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(member?.photo_url || null)
  const [removePhoto, setRemovePhoto]   = useState(false)
  const fileRef = useRef(null)

  const set = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    setErrors(e => ({ ...e, [key]: undefined, designation: undefined }))
  }

  const handlePhotoPick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setPhotoFile(f)
    setPhotoPreview(URL.createObjectURL(f))
    setRemovePhoto(false)
  }

  const handleRemovePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
    setRemovePhoto(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setSaving(true)

    try {
      const fd = new FormData()
      fd.append('member_name',   form.member_name.trim())
      fd.append('designation',   form.designation.trim())
      fd.append('email',         form.email.trim())
      fd.append('phone',         form.phone.trim())
      fd.append('display_order', form.display_order)
      fd.append('bio',           form.bio.trim())
      fd.append('is_published',  form.is_published ? '1' : '0')

      if (form.social_facebook) fd.append('social_links[facebook]', form.social_facebook)
      if (form.social_linkedin) fd.append('social_links[linkedin]', form.social_linkedin)
      if (form.social_twitter)  fd.append('social_links[twitter]',  form.social_twitter)

      if (photoFile) {
        fd.append('photo', photoFile)
      } else if (removePhoto) {
        fd.append('remove_photo', '1')
      }

      let result
      if (isEdit) {
        result = await apiFetch(`/api/committee-members/${member.id}/update`, { method: 'POST', body: fd })
      } else {
        result = await apiFetch(`/api/committee-sessions/${sessionId}/members`, { method: 'POST', body: fd })
      }

      toast.success(isEdit ? 'Member updated!' : 'Member added!')
      if (photoPreview && photoFile) URL.revokeObjectURL(photoPreview)
      onSaved(result.data)
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length) {
        const flat = {}
        for (const [k, v] of Object.entries(err.errors)) {
          flat[k] = Array.isArray(v) ? v[0] : v
        }
        setErrors(flat)
        // Scroll to first error
        const firstKey = Object.keys(flat)[0]
        document.getElementById(`mf-${firstKey}`)?.focus()
      } else {
        toast.error(err.message || 'Save failed')
      }
    } finally {
      setSaving(false)
    }
  }

  const stopProp = e => e.stopPropagation()

  return (
    <div className="cmt-overlay" onClick={stopProp}>
      <div className="cmt-modal cmt-modal-lg" onClick={stopProp}>
        <div className="cmt-modal-header">
          <div className="cmt-modal-title-row">
            <MemberAvatar src={photoPreview} name={form.member_name || 'New'} size={44} />
            <div>
              <h3 className="cmt-modal-title">{isEdit ? 'Edit Member' : 'Add Committee Member'}</h3>
              <p className="cmt-modal-sub">{form.member_name || 'Fill in the details below'}</p>
            </div>
          </div>
          <button className="cmt-close-btn" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form className="cmt-form cmt-form-scroll" onSubmit={handleSubmit} noValidate>

          <div className="cmt-field-row">
            <div className="cmt-field">
              <label className="cmt-label" htmlFor="mf-member_name">
                Full Name <span className="cmt-required">*</span>
              </label>
              <input
                id="mf-member_name"
                className={`cmt-input${errors.member_name ? ' cmt-input-error' : ''}`}
                value={form.member_name}
                onChange={e => set('member_name', e.target.value)}
                placeholder="e.g. Dr. Ahmed Khan"
              />
              {errors.member_name && <p className="cmt-error">{errors.member_name}</p>}
            </div>
            <div className="cmt-field">
              <label className="cmt-label" htmlFor="mf-designation">
                Designation <span className="cmt-required">*</span>
              </label>
              <input
                id="mf-designation"
                className={`cmt-input${errors.designation ? ' cmt-input-error' : ''}`}
                value={form.designation}
                onChange={e => set('designation', e.target.value)}
                placeholder="e.g. President, General Secretary…"
                list="cmt-designation-list"
              />
              <datalist id="cmt-designation-list">
                <option value="President" />
                <option value="Vice President" />
                <option value="General Secretary" />
                <option value="Joint Secretary" />
                <option value="Treasurer" />
                <option value="Organizing Secretary" />
                <option value="Publication & PR Secretary" />
                <option value="Office Secretary" />
                <option value="Executive Member" />
              </datalist>
              {errors.designation && <p className="cmt-error">{errors.designation}</p>}
            </div>
          </div>

          <div className="cmt-field-row">
            <div className="cmt-field">
              <label className="cmt-label" htmlFor="mf-email">Email</label>
              <input
                id="mf-email"
                type="email"
                className={`cmt-input${errors.email ? ' cmt-input-error' : ''}`}
                value={form.email}
                onChange={e => set('email', e.target.value)}
                placeholder="member@email.com"
              />
              {errors.email && <p className="cmt-error">{errors.email}</p>}
            </div>
            <div className="cmt-field">
              <label className="cmt-label" htmlFor="mf-phone">Phone</label>
              <input
                id="mf-phone"
                className={`cmt-input${errors.phone ? ' cmt-input-error' : ''}`}
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
                placeholder="+880 1XX-XXXXXXX"
              />
              {errors.phone && <p className="cmt-error">{errors.phone}</p>}
            </div>
          </div>

          <div className="cmt-field-row">
            <div className="cmt-field">
              <label className="cmt-label" htmlFor="mf-display_order">Display Order</label>
              <input
                id="mf-display_order"
                type="number"
                min="0"
                className={`cmt-input${errors.display_order ? ' cmt-input-error' : ''}`}
                value={form.display_order}
                onChange={e => set('display_order', parseInt(e.target.value, 10) || 0)}
              />
              <p className="cmt-hint">Lower numbers appear first. 0 = default.</p>
              {errors.display_order && <p className="cmt-error">{errors.display_order}</p>}
            </div>
            <div className="cmt-field">
              <label className="cmt-label">Published</label>
              <label className="cmt-checkbox-row" style={{ marginTop: '0.5rem' }}>
                <input
                  type="checkbox"
                  className="cmt-checkbox"
                  checked={form.is_published}
                  onChange={e => set('is_published', e.target.checked)}
                />
                <span>Show on public website</span>
              </label>
            </div>
          </div>

          <div className="cmt-field">
            <label className="cmt-label" htmlFor="mf-bio">Bio / About</label>
            <textarea
              id="mf-bio"
              className="cmt-input cmt-textarea"
              rows={3}
              value={form.bio}
              onChange={e => set('bio', e.target.value)}
              placeholder="A short bio or description…"
            />
          </div>

          {/* Photo */}
          <div className="cmt-field">
            <label className="cmt-label">Photo</label>
            {photoPreview && !removePhoto ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <img
                  src={photoPreview}
                  alt="preview"
                  style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover',
                    border: '2px solid var(--border)' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <button
                    type="button"
                    className="cmt-btn cmt-btn-ghost"
                    style={{ fontSize: '0.8125rem', padding: '0.375rem 0.75rem' }}
                    onClick={() => fileRef.current?.click()}
                  >
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    className="cmt-btn cmt-btn-ghost"
                    style={{ fontSize: '0.8125rem', padding: '0.375rem 0.75rem', color: '#ef4444' }}
                    onClick={handleRemovePhoto}
                  >
                    Remove Photo
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="cmt-photo-drop"
                onClick={() => fileRef.current?.click()}
              >
                <div style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>📷</div>
                <p className="cmt-photo-drop-label">Click to upload photo</p>
                <p className="cmt-photo-drop-hint">JPG, PNG, WebP — max 5 MB</p>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/jpg,image/gif,image/webp"
              style={{ display: 'none' }}
              onChange={handlePhotoPick}
            />
            {errors.photo && <p className="cmt-error">{errors.photo}</p>}
          </div>

          {/* Social Links */}
          <div className="cmt-field">
            <label className="cmt-label">Social Links</label>
            <div className="cmt-social-fields">
              <div className="cmt-social-row">
                <span className="cmt-social-icon">🔵</span>
                <input
                  className="cmt-input"
                  value={form.social_facebook}
                  onChange={e => set('social_facebook', e.target.value)}
                  placeholder="Facebook URL"
                />
              </div>
              <div className="cmt-social-row">
                <span className="cmt-social-icon">🔷</span>
                <input
                  className="cmt-input"
                  value={form.social_linkedin}
                  onChange={e => set('social_linkedin', e.target.value)}
                  placeholder="LinkedIn URL"
                />
              </div>
              <div className="cmt-social-row">
                <span className="cmt-social-icon">🐦</span>
                <input
                  className="cmt-input"
                  value={form.social_twitter}
                  onChange={e => set('social_twitter', e.target.value)}
                  placeholder="Twitter / X URL"
                />
              </div>
            </div>
            {(errors['social_links.facebook'] || errors['social_links.linkedin'] || errors['social_links.twitter']) && (
              <p className="cmt-error">One or more social links are invalid URLs.</p>
            )}
          </div>

          <div className="cmt-modal-actions">
            <button type="button" className="cmt-btn cmt-btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="cmt-btn cmt-btn-primary" disabled={saving}>
              {saving
                ? <><span className="cmt-spinner" /> Saving…</>
                : isEdit ? 'Update Member' : 'Add Member'}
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
function DeleteModal({ member, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)
  const stopProp = e => e.stopPropagation()

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await apiFetch(`/api/committee-members/${member.id}`, { method: 'DELETE' })
      toast.success('Member removed')
      onDeleted(member.id)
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
              <h3 className="cmt-modal-title">Remove Member</h3>
              <p className="cmt-modal-sub">This cannot be undone</p>
            </div>
          </div>
          <button className="cmt-close-btn" onClick={onClose} disabled={deleting}>×</button>
        </div>
        <div className="cmt-form">
          <p className="cmt-delete-msg">
            Remove <strong>{member.member_name}</strong> ({member.designation}) from this committee session?
          </p>
          <div className="cmt-modal-actions">
            <button className="cmt-btn cmt-btn-ghost" onClick={onClose} disabled={deleting}>Cancel</button>
            <button className="cmt-btn cmt-btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? <><span className="cmt-spinner" /> Removing…</> : 'Remove Member'}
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
export default function CommitteeMembers() {
  const { sessionId } = useParams()
  const navigate      = useNavigate()

  const [session, setSession]     = useState(null)
  const [members, setMembers]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [meta, setMeta]           = useState({ current_page: 1, last_page: 1, total: 0 })
  const [page, setPage]           = useState(1)
  const [search, setSearch]       = useState('')
  const [sortField, setSortField] = useState('display_order')
  const [sortOrder, setSortOrder] = useState('asc')
  const [toggling, setToggling]   = useState(null) // member id being toggled

  // Modal state
  const [modal, setModal] = useState(null)
  const searchTimer       = useRef(null)

  // ── Fetch session info ────────────────────────────────────────────────────
  const fetchSession = useCallback(async () => {
    try {
      const data = await apiFetch(`/api/committee-sessions/${sessionId}`)
      setSession(data.data)
    } catch {
      toast.error('Failed to load session info')
    }
  }, [sessionId])

  // ── Fetch members ─────────────────────────────────────────────────────────
  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page, per_page: 20, search,
        sort_field: sortField, sort_order: sortOrder,
      })
      const data = await apiFetch(`/api/committee-sessions/${sessionId}/members?${params}`)
      setMembers(data.data || [])
      setMeta({
        current_page: data.meta?.current_page || 1,
        last_page:    data.meta?.last_page    || 1,
        total:        data.meta?.total        || 0,
      })
    } catch {
      toast.error('Failed to load members')
    } finally {
      setLoading(false)
    }
  }, [sessionId, page, search, sortField, sortOrder])

  useEffect(() => { fetchSession() }, [fetchSession])
  useEffect(() => { fetchMembers() }, [fetchMembers])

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

  // ── Toggle publish ────────────────────────────────────────────────────────
  const handleTogglePublish = async (m) => {
    setToggling(m.id)
    try {
      const result = await apiFetch(`/api/committee-members/${m.id}/toggle-publish`, { method: 'PATCH' })
      setMembers(prev => prev.map(x => x.id === m.id ? { ...x, ...result.data } : x))
      toast.success(result.data?.is_published ? 'Member published' : 'Member unpublished')
    } catch (err) {
      toast.error(err.message || 'Failed to update')
    } finally {
      setToggling(null)
    }
  }

  // ── Modal callbacks ───────────────────────────────────────────────────────
  const handleSaved = () => { setModal(null); fetchMembers() }
  const handleDeleted = (id) => {
    setModal(null)
    setMembers(prev => prev.filter(m => m.id !== id))
    setMeta(m => ({ ...m, total: Math.max(0, m.total - 1) }))
  }

  return (
    <div className="cmt-page">

      {/* ── Breadcrumb ───────────────────────────────────────────────────── */}
      <div className="cmt-breadcrumb">
        <button className="cmt-breadcrumb-link" onClick={() => navigate('/admin/committee-sessions')}>
          ← Committee Sessions
        </button>
        <span className="cmt-breadcrumb-sep">/</span>
        <span className="cmt-breadcrumb-current">
          {session ? session.title : 'Members'}
        </span>
      </div>

      {/* ── Session banner ───────────────────────────────────────────────── */}
      {session && (
        <div className="cmt-session-banner">
          <div className="cmt-session-banner-info">
            <span className="cmt-code-badge cmt-code-badge-lg">{session.session_name}</span>
            <div>
              <div className="cmt-session-title" style={{ fontSize: '1rem', fontWeight: 700 }}>{session.title}</div>
              <div className="cmt-dates" style={{ fontSize: '0.8125rem', marginTop: 2 }}>
                {session.start_date} → {session.end_date}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <StatusBadge status={session.status} />
            <span className="cmt-count-badge">{meta.total} member{meta.total !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="cmt-page-header">
        <div>
          <h2 className="cmt-page-title">Committee Members</h2>
          <p className="cmt-page-sub">{meta.total} member{meta.total !== 1 ? 's' : ''} in this session</p>
        </div>
        <button
          className="cmt-btn cmt-btn-primary"
          onClick={() => setModal({ mode: 'create', member: null })}
        >
          + Add Member
        </button>
      </div>

      {/* ── Filters ──────────────────────────────────────────────────────── */}
      <div className="cmt-filters">
        <div className="cmt-search-wrap">
          <span className="cmt-search-icon">🔍</span>
          <input
            className="cmt-search-input"
            type="text"
            placeholder="Search members…"
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <div className="cmt-table-wrap">
        <div className="cmt-table-scroll">
        <table className="cmt-table">
          <thead>
            <tr>
              <th className="cmt-th" style={{ width: 56 }}>Photo</th>
              <th className="cmt-th sortable" onClick={() => handleSort('member_name')}>
                Name{sortIcon('member_name')}
              </th>
              <th className="cmt-th sortable" onClick={() => handleSort('designation')}>
                Designation{sortIcon('designation')}
              </th>
              <th className="cmt-th sortable" onClick={() => handleSort('display_order')}>
                Order{sortIcon('display_order')}
              </th>
              <th className="cmt-th" style={{ textAlign: 'center' }}>Published</th>
              <th className="cmt-th">Contact</th>
              <th className="cmt-th cmt-th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonRows />
            ) : members.length === 0 ? (
              <tr className="cmt-empty-row">
                <td colSpan={7}>
                  <div className="cmt-empty">
                    <div className="cmt-empty-icon">👥</div>
                    <p className="cmt-empty-title">No members found</p>
                    <p className="cmt-empty-sub">Add the first member to this committee session.</p>
                  </div>
                </td>
              </tr>
            ) : members.map(m => (
              <tr key={m.id} className="cmt-row">
                <td className="cmt-td cmt-td-media">
                  <MemberAvatar src={m.photo_url} name={m.member_name} size={40} />
                </td>
                <td className="cmt-td cmt-td-primary">
                  <div className="cmt-member-name">{m.member_name}</div>
                  {m.bio && <div className="cmt-member-bio">{m.bio.slice(0, 60)}{m.bio.length > 60 ? '…' : ''}</div>}
                </td>
                <td className="cmt-td" data-label="Designation">
                  <span className="cmt-designation-badge">{m.designation}</span>
                </td>
                <td className="cmt-td" data-label="Order" style={{ textAlign: 'center' }}>
                  <span className="cmt-order-badge">{m.display_order}</span>
                </td>
                <td className="cmt-td" data-label="Published" style={{ textAlign: 'center' }}>
                  <button
                    className={`cmt-toggle-btn${m.is_published ? ' cmt-toggle-on' : ' cmt-toggle-off'}`}
                    onClick={() => handleTogglePublish(m)}
                    disabled={toggling === m.id}
                    title={m.is_published ? 'Click to unpublish' : 'Click to publish'}
                  >
                    {toggling === m.id
                      ? '…'
                      : m.is_published ? '✓ Published' : '✗ Hidden'}
                  </button>
                </td>
                <td className="cmt-td" data-label="Contact">
                  <div className="cmt-contact-info">
                    {m.email && <a href={`mailto:${m.email}`} className="cmt-contact-link">{m.email}</a>}
                    {m.phone && <span className="cmt-contact-phone">{m.phone}</span>}
                    {!m.email && !m.phone && <span style={{ color: 'var(--txt-muted)' }}>—</span>}
                  </div>
                </td>
                <td className="cmt-td cmt-td-actions">
                  <div className="cmt-actions">
                    <button
                      className="cmt-icon-btn"
                      title="Edit Member"
                      onClick={() => setModal({ mode: 'edit', member: m })}
                    >✏️</button>
                    <button
                      className="cmt-icon-btn cmt-icon-btn-danger"
                      title="Remove Member"
                      onClick={() => setModal({ mode: 'delete', member: m })}
                    >🗑</button>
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
        <MemberModal
          mode="create"
          member={null}
          sessionId={sessionId}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
      {modal?.mode === 'edit' && (
        <MemberModal
          mode="edit"
          member={modal.member}
          sessionId={sessionId}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
      {modal?.mode === 'delete' && (
        <DeleteModal
          member={modal.member}
          onClose={() => setModal(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  )
}