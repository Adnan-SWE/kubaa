/**
 * Gallery.jsx — Admin: Album Management
 *
 * Full CRUD for albums:
 *  • Grid / table view toggle          • Search + sort
 *  • Create album (cover + multi-image upload with preview)
 *  • Edit album info + cover replacement
 *  • Manage gallery images per album (add / delete individual)
 *  • View album images in a lightbox-style modal
 *  • Skeleton loaders, toast notifications, delete confirmation
 *
 * Album Types management:
 *  • Dedicated Album Types modal (list / create / edit / delete)
 *  • Dynamic type selector in create/edit form (loaded from API)
 *  • "Add Type +" quick-create inline from the form
 *
 * Imports Gallery.css (already present in the project).
 * Uses the same token/class system as the existing admin styles.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { toast } from 'react-toastify'
import './Gallery.css'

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
  if (!res.ok) throw new Error(body.message || `HTTP ${res.status}`)
  return body
}

// ── Skeleton loaders ──────────────────────────────────────────────────────────
function SkeletonGrid() {
  return (
    <div className="gallery-grid">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="skel-card">
          <div className="skel-card-img shimmer" />
          <div className="skel-card-body">
            <div className="skel-line skel-title shimmer" />
            <div className="skel-line skel-desc shimmer" />
            <div className="skel-line skel-desc-short shimmer" />
            <div className="skel-card-actions">
              <div className="skel-btn shimmer" />
              <div className="skel-btn shimmer" />
              <div className="skel-btn shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function SkeletonTable() {
  return (
    <div className="skel-table-wrap">
      <div className="skel-table-head">
        {['72px', '1fr', '2fr', '100px', '88px'].map((w, i) => (
          <div key={i} className="skel-th shimmer" style={{ width: w }} />
        ))}
      </div>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="skel-table-row">
          <div className="skel-td-thumb shimmer" />
          <div className="skel-td-title shimmer" />
          <div className="skel-td-desc shimmer" />
          <div className="skel-td-date shimmer" />
          <div className="skel-td-actions">
            <div className="skel-btn shimmer" />
            <div className="skel-btn shimmer" />
            <div className="skel-btn shimmer" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Cover image preview cell ──────────────────────────────────────────────────
function CoverThumb({ src, className = 'table-thumb', placeholderClass = 'table-thumb-placeholder' }) {
  if (src) return <img src={src} alt="" className={className} />
  return <div className={placeholderClass}>🖼️</div>
}

// ══════════════════════════════════════════════════════════════════════════════
//  NEW-IMAGE UPLOADER — shared between Create and Edit modals
// ══════════════════════════════════════════════════════════════════════════════
function ImageUploadZone({ previews, onAdd, onRemove }) {
  const inputRef = useRef(null)

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || [])
    onAdd(files)
    e.target.value = ''
  }

  return (
    <div>
      <div
        style={{
          border: '2px dashed var(--border-input)',
          borderRadius: '0.5rem',
          padding: '1.25rem',
          textAlign: 'center',
          cursor: 'pointer',
          background: 'var(--bg-input)',
          transition: 'border-color 0.15s',
        }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          onAdd(Array.from(e.dataTransfer.files))
        }}
      >
        <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>📁</div>
        <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--txt-secondary)' }}>
          Click or drag images here
        </p>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--txt-muted)' }}>
          JPG, PNG, WebP — max 5 MB each
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        style={{ display: 'none' }}
        onChange={handleFiles}
      />
      {previews.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
            gap: '0.5rem',
            marginTop: '0.75rem',
          }}
        >
          {previews.map((p, i) => (
            <div key={i} style={{ position: 'relative', aspectRatio: '1' }}>
              <img
                src={p.url}
                alt=""
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: '0.375rem',
                  border: '1px solid var(--border)',
                }}
              />
              <button
                type="button"
                onClick={() => onRemove(i)}
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'rgba(239,68,68,0.9)',
                  border: 'none',
                  color: '#fff',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}


// ══════════════════════════════════════════════════════════════════════════════
//  ALBUM TYPE MANAGEMENT MODAL
// ══════════════════════════════════════════════════════════════════════════════
function AlbumTypesModal({ onClose, onTypesChanged }) {
  const [types, setTypes]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [editingId, setEditingId]   = useState(null)   // id being edited inline
  const [editName, setEditName]     = useState('')
  const [editError, setEditError]   = useState('')
  const [savingId, setSavingId]     = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)  // type obj to confirm

  // New type form
  const [newName, setNewName]   = useState('')
  const [newError, setNewError] = useState('')
  const [creating, setCreating] = useState(false)

  const fetchTypes = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiFetch('/api/album-types')
      setTypes(res.data || [])
    } catch {
      toast.error('Failed to load album types')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTypes() }, [fetchTypes])

  // Filtered list
  const filtered = types.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  /* ── Create ───────────────────────────────────────────────────────────── */
  const handleCreate = async (e) => {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) { setNewError('Name is required.'); return }
    setCreating(true)
    setNewError('')
    try {
      const res = await apiFetch('/api/album-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ albumtype_title: trimmed }),
      })
      setTypes((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)))
      setNewName('')
      toast.success(`Type "${res.data.name}" created`)
      onTypesChanged()
    } catch (err) {
      setNewError(err.message || 'Failed to create')
    } finally {
      setCreating(false)
    }
  }

  /* ── Edit ─────────────────────────────────────────────────────────────── */
  const startEdit = (type) => {
    setEditingId(type.id)
    setEditName(type.name)
    setEditError('')
  }
  const cancelEdit = () => { setEditingId(null); setEditName(''); setEditError('') }

  const handleUpdate = async (id) => {
    const trimmed = editName.trim()
    if (!trimmed) { setEditError('Name is required.'); return }
    setSavingId(id)
    setEditError('')
    try {
      const res = await apiFetch(`/api/album-types/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ albumtype_title: trimmed }),
      })
      setTypes((prev) =>
        prev.map((t) => (t.id === id ? res.data : t))
           .sort((a, b) => a.name.localeCompare(b.name))
      )
      setEditingId(null)
      toast.success('Type updated')
      onTypesChanged()
    } catch (err) {
      setEditError(err.message || 'Failed to update')
    } finally {
      setSavingId(null)
    }
  }

  /* ── Delete ───────────────────────────────────────────────────────────── */
  const handleDelete = async (type) => {
    setDeletingId(type.id)
    try {
      await apiFetch(`/api/album-types/${type.id}`, { method: 'DELETE' })
      setTypes((prev) => prev.filter((t) => t.id !== type.id))
      setConfirmDelete(null)
      toast.success(`"${type.name}" deleted`)
      onTypesChanged()
    } catch (err) {
      toast.error(err.message || 'Failed to delete')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h3>Album Types</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-form" style={{ gap: '1rem' }}>

        {/* ── Create form ─────────────────────────────────────────────── */}
        <form
        onSubmit={handleCreate}
        style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: '0.5rem',
            alignItems: 'start',
        }}
        >
        <div>
            <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New type name…"
            style={{
                width: '100%',
                padding: '0.5625rem 0.75rem',
                border: `1px solid ${newError ? '#ef4444' : 'var(--border-input)'}`,
                borderRadius: '0.5rem',
                background: 'var(--bg-input)',
                color: 'var(--txt-primary)',
                fontSize: '0.875rem',
            }}
            />
            {newError && (
            <span className="error" style={{ display: 'block', marginTop: 2 }}>
                {newError}
            </span>
            )}
        </div>
        <button
            type="submit"
            className="btn-primary"
            disabled={creating}
            style={{
            padding: '0.5625rem 1rem',
            whiteSpace: 'nowrap',
            alignSelf: 'start', // align with input top
            }}
        >
            {creating ? (
            <>
                <span className="btn-spinner" /> Adding…
            </>
            ) : (
            '+ Add Type'
            )}
        </button>
        </form>

          {/* ── Search ──────────────────────────────────────────────────── */}
          {types.length > 5 && (
            <div className="search-wrapper" style={{ marginBottom: 0 }}>
              <span className="search-icon">🔍</span>
              <input
                className="search-input"
                type="text"
                placeholder="Filter types…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {/* ── List ────────────────────────────────────────────────────── */}
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: '0.5rem',
              overflow: 'hidden',
              maxHeight: 360,
              overflowY: 'auto',
            }}
          >
            {loading ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--txt-muted)' }}>
                Loading…
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--txt-muted)' }}>
                {search ? 'No types match your search.' : 'No album types yet. Add one above.'}
              </div>
            ) : (
              filtered.map((type, idx) => (
                <div
                  key={type.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.625rem 0.875rem',
                    borderBottom: idx < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                    background: editingId === type.id ? 'var(--bg-hover)' : 'transparent',
                    transition: 'background 0.12s',
                  }}
                >
                  {editingId === type.id ? (
                    /* ── Inline edit row ──────────────────────────────── */
                    <div style={{ flex: 1, display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <input
                          type="text"
                          value={editName}
                          autoFocus
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') { e.preventDefault(); handleUpdate(type.id) }
                            if (e.key === 'Escape') cancelEdit()
                          }}
                          style={{
                            width: '100%',
                            padding: '0.375rem 0.625rem',
                            border: `1px solid ${editError ? '#ef4444' : 'var(--border-input)'}`,
                            borderRadius: '0.375rem',
                            background: 'var(--bg-input)',
                            color: 'var(--txt-primary)',
                            fontSize: '0.875rem',
                          }}
                        />
                        {editError && (
                          <span style={{ fontSize: '0.72rem', color: '#ef4444', display: 'block', marginTop: 2 }}>
                            {editError}
                          </span>
                        )}
                      </div>
                      <button
                        className="btn-primary"
                        disabled={savingId === type.id}
                        onClick={() => handleUpdate(type.id)}
                        style={{ padding: '0.375rem 0.625rem', fontSize: '0.8125rem', flexShrink: 0 }}
                      >
                        {savingId === type.id ? '…' : '✓'}
                      </button>
                      <button
                        className="btn-outline"
                        onClick={cancelEdit}
                        style={{ padding: '0.375rem 0.625rem', fontSize: '0.8125rem', flexShrink: 0 }}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    /* ── Display row ──────────────────────────────────── */
                    <>
                      <span style={{ flex: 1, fontSize: '0.875rem', color: 'var(--txt-primary)' }}>
                        {type.name}
                      </span>
                      {type.albums_count != null && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--txt-muted)',
                            background: 'var(--bg-hover)',
                            padding: '1px 6px',
                            borderRadius: 20,
                            marginRight: 4,
                          }}
                        >
                          {type.albums_count} album{type.albums_count !== 1 ? 's' : ''}
                        </span>
                      )}
                      <button
                        className="icon-btn"
                        title="Edit"
                        onClick={() => startEdit(type)}
                      >✏️</button>
                      <button
                        className="icon-btn delete-btn"
                        title="Delete"
                        onClick={() => setConfirmDelete(type)}
                        disabled={deletingId === type.id}
                      >🗑</button>
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="modal-actions" style={{ marginTop: 0 }}>
            <button className="btn-outline" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>

      {/* ── Delete confirm ──────────────────────────────────────────────── */}
      {confirmDelete && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3>Delete Type</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form">
              <p style={{ margin: 0, fontSize: '0.9375rem' }}>
                Delete <strong>"{confirmDelete.name}"</strong>?
                {confirmDelete.albums_count > 0 && (
                  <span style={{ color: '#ef4444', display: 'block', marginTop: 6, fontSize: '0.875rem' }}>
                    ⚠ This type has {confirmDelete.albums_count} album(s). Remove or reassign them first.
                  </span>
                )}
              </p>
              <div className="modal-actions">
                <button
                  className="btn-outline"
                  onClick={() => setConfirmDelete(null)}
                  disabled={deletingId === confirmDelete.id}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={() => handleDelete(confirmDelete)}
                  disabled={deletingId === confirmDelete.id}
                  style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                >
                  {deletingId === confirmDelete.id
                    ? <><span className="btn-spinner" /> Deleting…</>
                    : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  CREATE / EDIT MODAL
// ══════════════════════════════════════════════════════════════════════════════
function AlbumModal({ mode, album, types, onClose, onSaved, onNeedRefreshTypes }) {
  const isEdit = mode === 'edit'

  /* ── Form state ─────────────────────────────────────────────────── */
  const [form, setForm] = useState({
    album_title:  album?.title  || '',
    albumtype_id: album?.type_id ?? '',
    album_date:   album?.date   || '',
    album_details: album?.description || '',
  })
  const [errors, setErrors] = useState({})

  // Cover
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState(album?.cover_url || null)
  const [removeCover, setRemoveCover] = useState(false)

  // New gallery images to upload (both create & edit)
  const [newPreviews, setNewPreviews] = useState([])   // { file, url }

  // Existing gallery images (edit only)
  const [existingImages, setExistingImages] = useState([])
  const [deletingImgId, setDeletingImgId] = useState(null)

  const [saving, setSaving] = useState(false)
  const [loadingImages, setLoadingImages] = useState(isEdit)

  // Local types list (can be extended by quick-create)
  const [localTypes, setLocalTypes] = useState(types)

  // Keep localTypes in sync when parent refreshes types
  useEffect(() => { setLocalTypes(types) }, [types])

  /* ── Load existing images on edit ──────────────────────────────── */
  useEffect(() => {
    if (!isEdit || !album) return
    ;(async () => {
      try {
        const data = await apiFetch(`/api/albums/${album.id}`)
        setExistingImages(data.data?.images || [])
      } catch {
        /* silent — images section just stays empty */
      } finally {
        setLoadingImages(false)
      }
    })()
  }, [isEdit, album])

  /* ── Cover file pick ────────────────────────────────────────────── */
  const handleCoverPick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setCoverFile(f)
    setCoverPreview(URL.createObjectURL(f))
    setRemoveCover(false)
  }
  const handleRemoveCover = () => {
    setCoverFile(null)
    setCoverPreview(null)
    setRemoveCover(true)
  }

  /* ── New gallery images ─────────────────────────────────────────── */
  const addNewFiles = (files) => {
    const valid = files.filter((f) => f.type.startsWith('image/'))
    const previews = valid.map((f) => ({ file: f, url: URL.createObjectURL(f) }))
    setNewPreviews((prev) => [...prev, ...previews])
  }
  const removeNewPreview = (i) => {
    setNewPreviews((prev) => {
      URL.revokeObjectURL(prev[i].url)
      return prev.filter((_, idx) => idx !== i)
    })
  }

  /* ── Delete existing image immediately ──────────────────────────── */
  const handleDeleteExisting = async (imageId) => {
    setDeletingImgId(imageId)
    try {
      await apiFetch(`/api/album-images/${imageId}`, { method: 'DELETE' })
      setExistingImages((prev) => prev.filter((img) => img.id !== imageId))
      toast.success('Image removed')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeletingImgId(null)
    }
  }

  /* ── Quick-create type callback ─────────────────────────────────── */
  const handleQuickTypeCreated = (newType) => {
    setLocalTypes((prev) =>
      [...prev, newType].sort((a, b) => a.name.localeCompare(b.name))
    )
    setForm((f) => ({ ...f, albumtype_id: String(newType.id) }))
    onNeedRefreshTypes()   // tell parent to re-fetch so main dropdown stays fresh
  }

  /* ── Validate ───────────────────────────────────────────────────── */
  const validate = () => {
    const errs = {}
    if (!form.album_title.trim()) errs.album_title = 'Title is required.'
    if (!form.albumtype_id)       errs.albumtype_id = 'Please select an album type.'
    return errs
  }

  /* ── Submit ─────────────────────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setSaving(true)

    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => v !== '' && fd.append(k, v))
      if (coverFile)    fd.append('album_image', coverFile)
      if (removeCover)  fd.append('remove_cover', '1')

      let saved
      if (isEdit) {
        // Metadata + optional cover
        fd.append('_is_update', '1')
        saved = await apiFetch(`/api/albums/${album.id}/update`, { method: 'POST', body: fd })
      } else {
        // Create with optional gallery images
        newPreviews.forEach((p) => fd.append('images[]', p.file))
        saved = await apiFetch('/api/albums', { method: 'POST', body: fd })
      }

      // Upload new gallery images on edit
      if (isEdit && newPreviews.length > 0) {
        const imgFd = new FormData()
        newPreviews.forEach((p) => imgFd.append('images[]', p.file))
        await apiFetch(`/api/albums/${album.id}/images`, { method: 'POST', body: imgFd })
      }

      toast.success(isEdit ? 'Album updated!' : 'Album created!')
      newPreviews.forEach((p) => URL.revokeObjectURL(p.url))
      onSaved(saved.data)
    } catch (err) {
      toast.error(err.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  /* ── Render ─────────────────────────────────────────────────────── */
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>{isEdit ? 'Edit Album' : 'New Album'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>

          {/* ── Album Type ─────────────────────────────────────────── */}
          <div className="form-group">
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Album Type <span className="required-star">*</span></span>

            </label>
            <select
              value={form.albumtype_id}
              onChange={(e) => setForm({ ...form, albumtype_id: e.target.value })}
              style={{
                padding: '0.5625rem 0.75rem',
                border: '1px solid var(--border-input)',
                borderRadius: '0.5rem',
                background: 'var(--bg-input)',
                color: 'var(--txt-primary)',
                fontSize: '0.875rem',
              }}
            >
              <option value="">Select type…</option>
              {localTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {errors.albumtype_id && <span className="error">{errors.albumtype_id}</span>}
          </div>

          {/* ── Title ────────────────────────────────────────────────── */}
          <div className="form-group">
            <label>Title <span className="required-star">*</span></label>
            <input
              type="text"
              value={form.album_title}
              onChange={(e) => setForm({ ...form, album_title: e.target.value })}
              placeholder="e.g. Annual Reunion 2025"
            />
            {errors.album_title && <span className="error">{errors.album_title}</span>}
          </div>

          {/* ── Date ─────────────────────────────────────────────────── */}
          <div className="form-group">
            <label>Album Date</label>
            <input
              type="date"
              value={form.album_date}
              onChange={(e) => setForm({ ...form, album_date: e.target.value })}
            />
          </div>

          {/* ── Description ──────────────────────────────────────────── */}
          <div className="form-group">
            <label>Description</label>
            <textarea
              rows={3}
              value={form.album_details}
              onChange={(e) => setForm({ ...form, album_details: e.target.value })}
              placeholder="Describe this album…"
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* ── Cover Image ──────────────────────────────────────────── */}
          <div className="form-group">
            <label>Cover Image <span className="required-star">*</span></label>
            {coverPreview && !removeCover ? (
              <div style={{ position: 'relative', maxWidth: 200 }}>
                <img
                  src={coverPreview}
                  alt="cover preview"
                  style={{
                    width: '100%',
                    aspectRatio: '16/9',
                    objectFit: 'cover',
                    borderRadius: '0.5rem',
                    border: '1px solid var(--border)',
                  }}
                />
                <button
                  type="button"
                  onClick={handleRemoveCover}
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    background: 'rgba(239,68,68,0.9)',
                    border: 'none',
                    borderRadius: '50%',
                    width: 22,
                    height: 22,
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                  }}
                >
                  ×
                </button>
              </div>
            ) : (
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverPick}
                style={{ fontSize: '0.875rem' }}
              />
            )}
          </div>

          {/* ── Gallery Images ────────────────────────────────────────── */}
          <div className="form-group">
            <label>Gallery Images</label>

            {/* Existing images (edit only) */}
            {isEdit && (
              <div>
                {loadingImages ? (
                  <p style={{ fontSize: '0.8125rem', color: 'var(--txt-muted)' }}>
                    Loading images…
                  </p>
                ) : existingImages.length > 0 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                      gap: '0.5rem',
                      marginBottom: '0.75rem',
                    }}
                  >
                    {existingImages.map((img) => (
                      <div key={img.id} style={{ position: 'relative', aspectRatio: '1' }}>
                        <img
                          src={img.url}
                          alt={img.title || ''}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            borderRadius: '0.375rem',
                            border: '1px solid var(--border)',
                          }}
                        />
                        <button
                          type="button"
                          disabled={deletingImgId === img.id}
                          onClick={() => handleDeleteExisting(img.id)}
                          style={{
                            position: 'absolute',
                            top: 2,
                            right: 2,
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            background: deletingImgId === img.id
                              ? 'rgba(107,114,128,0.8)'
                              : 'rgba(239,68,68,0.9)',
                            border: 'none',
                            color: '#fff',
                            fontSize: '0.7rem',
                            cursor: deletingImgId === img.id ? 'wait' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {deletingImgId === img.id ? '…' : '×'}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.8125rem', color: 'var(--txt-muted)', marginBottom: '0.5rem' }}>
                    No images yet.
                  </p>
                )}
                <p style={{
                  fontSize: '0.75rem',
                  color: 'var(--txt-secondary)',
                  marginBottom: '0.5rem',
                  fontWeight: 600,
                }}>
                  Add more images:
                </p>
              </div>
            )}

            <ImageUploadZone
              previews={newPreviews}
              onAdd={addNewFiles}
              onRemove={removeNewPreview}
            />
          </div>

          {/* ── Actions ──────────────────────────────────────────────── */}
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <><span className="btn-spinner" /> Saving…</> : isEdit ? 'Update Album' : 'Create Album'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  VIEW IMAGES MODAL
// ══════════════════════════════════════════════════════════════════════════════
function AlbumViewModal({ album, onClose }) {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [lightbox, setLightbox] = useState(null)   // index

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch(`/api/albums/${album.id}`)
        setImages(data.data?.images || [])
      } catch {
        toast.error('Could not load images')
      } finally {
        setLoading(false)
      }
    })()
  }, [album.id])

  const prev = () => setLightbox((l) => (l > 0 ? l - 1 : images.length - 1))
  const next = () => setLightbox((l) => (l < images.length - 1 ? l + 1 : 0))

  return (
    <div className="modal-overlay">
      <div
        className="modal"
        style={{ maxWidth: 780, maxHeight: '92dvh' }}
      >
        <div className="modal-header">
          <h3>{album.title} <span style={{ fontWeight: 400, color: 'var(--txt-secondary)', fontSize: '0.875rem' }}>({album.image_count} images)</span></h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: '0.625rem',
              }}
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="shimmer"
                  style={{ aspectRatio: '1', borderRadius: '0.375rem' }}
                />
              ))}
            </div>
          ) : images.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--txt-muted)' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🖼️</div>
              <p>No images in this album yet.</p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: '0.625rem',
              }}
            >
              {images.map((img, i) => (
                <div
                  key={img.id}
                  onClick={() => setLightbox(i)}
                  style={{
                    aspectRatio: '1',
                    borderRadius: '0.5rem',
                    overflow: 'hidden',
                    cursor: 'zoom-in',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-hover)',
                  }}
                >
                  <img
                    src={img.url}
                    alt={img.title || ''}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.92)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <button
            onClick={() => setLightbox(null)}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: '#fff',
              fontSize: '1.5rem',
              width: 40,
              height: 40,
              borderRadius: '50%',
              cursor: 'pointer',
            }}
          >×</button>

          <button
            onClick={(e) => { e.stopPropagation(); prev() }}
            style={{
              position: 'absolute',
              left: '1rem',
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: '#fff',
              fontSize: '1.25rem',
              width: 44,
              height: 44,
              borderRadius: '50%',
              cursor: 'pointer',
            }}
          >‹</button>

          <img
            src={images[lightbox]?.url}
            alt={images[lightbox]?.title || ''}
            style={{
              maxWidth: '90vw',
              maxHeight: '85vh',
              objectFit: 'contain',
              borderRadius: '0.5rem',
            }}
          />

          <button
            onClick={(e) => { e.stopPropagation(); next() }}
            style={{
              position: 'absolute',
              right: '1rem',
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: '#fff',
              fontSize: '1.25rem',
              width: 44,
              height: 44,
              borderRadius: '50%',
              cursor: 'pointer',
            }}
          >›</button>

          <div
            style={{
              position: 'absolute',
              bottom: '1.25rem',
              color: 'rgba(255,255,255,0.7)',
              fontSize: '0.8125rem',
            }}
          >
            {lightbox + 1} / {images.length}
            {images[lightbox]?.title && ` — ${images[lightbox].title}`}
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  ALBUM CARD (grid view)
// ══════════════════════════════════════════════════════════════════════════════
function AlbumCard({ album, onEdit, onView, onDelete }) {
  return (
    <div className="gallery-card">
      <div className="gallery-card-image">
        {album.cover_url ? (
          <img src={album.cover_url} alt={album.title} />
        ) : (
          <span className="image-placeholder">🖼️</span>
        )}
      </div>
      <div className="gallery-card-body">
        <h3 title={album.title}>{album.title}</h3>
        <p className="gallery-card-desc">
          {album.type?.name && (
            <span
              style={{
                display: 'inline-block',
                padding: '1px 8px',
                borderRadius: '20px',
                background: 'rgba(99,102,241,0.1)',
                color: 'var(--accent)',
                fontSize: '0.75rem',
                fontWeight: 600,
                marginBottom: 4,
                marginRight: 6,
              }}
            >
              {album.type.name}
            </span>
          )}
          {album.image_count} {album.image_count === 1 ? 'photo' : 'photos'}
          {album.date && ` · ${album.date}`}
        </p>
        {album.description && (
          <p className="gallery-card-desc" style={{ marginTop: 4 }}>{album.description}</p>
        )}
        <div className="card-actions">
          <button className="icon-btn" title="View images" onClick={() => onView(album)}>👁</button>
          <button className="icon-btn" title="Edit album"  onClick={() => onEdit(album)}>✏️</button>
          <button className="icon-btn delete-btn" title="Delete" onClick={() => onDelete(album)}>🗑</button>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN GALLERY PAGE
// ══════════════════════════════════════════════════════════════════════════════
export default function Gallery() {
  const [albums, setAlbums]     = useState([])
  const [types, setTypes]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [meta, setMeta]         = useState({ current_page: 1, last_page: 1, total: 0 })
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [sortField, setSortField] = useState('add_date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [view, setView]         = useState('grid')

  // Modal state
  const [modal, setModal]           = useState(null)     // { mode, album } | null
  const [viewModal, setViewModal]   = useState(null)     // album | null
  const [deleteTarget, setDeleteTarget] = useState(null) // album | null
  const [deleting, setDeleting]     = useState(false)
  const [typesModal, setTypesModal] = useState(false)    // ← Album Types CRUD modal

  /* ── Fetch album types (for dropdowns + type modal) ─────────────── */
  const fetchTypes = useCallback(async () => {
    try {
      const d = await apiFetch('/api/album-types')
      setTypes(d.data || [])
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchTypes() }, [fetchTypes])

  /* ── Fetch albums ────────────────────────────────────────────────── */
  const fetchAlbums = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page,
        per_page: 12,
        search,
        sort_field: sortField,
        sort_order: sortOrder,
      })
      const data = await apiFetch(`/api/albums?${params}`)
      setAlbums(data.data || [])
      setMeta({
        current_page: data.meta?.current_page || 1,
        last_page:    data.meta?.last_page    || 1,
        total:        data.meta?.total        || 0,
      })
    } catch (err) {
      toast.error('Failed to load albums')
    } finally {
      setLoading(false)
    }
  }, [page, search, sortField, sortOrder])

  useEffect(() => { fetchAlbums() }, [fetchAlbums])

  /* ── Search debounce ─────────────────────────────────────────────── */
  const searchTimeout = useRef(null)
  const handleSearch = (val) => {
    clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => {
      setSearch(val)
      setPage(1)
    }, 350)
  }

  /* ── Sort toggle ─────────────────────────────────────────────────── */
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
    setPage(1)
  }
  const sortIcon = (field) => {
    if (sortField !== field) return <span className="sort-icon">↕</span>
    return <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>
  }

  /* ── Delete ──────────────────────────────────────────────────────── */
  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiFetch(`/api/albums/${deleteTarget.id}`, { method: 'DELETE' })
      toast.success('Album deleted')
      setDeleteTarget(null)
      fetchAlbums()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  /* ── After save ──────────────────────────────────────────────────── */
  const handleSaved = () => {
    setModal(null)
    fetchAlbums()
  }

  /* ── Render ──────────────────────────────────────────────────────── */
  return (
    <div className="gallery-page">

      {/* ── Page header ────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>Album Gallery</h2>
          <p className="text-muted">{meta.total} album{meta.total !== 1 ? 's' : ''} total</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${view === 'grid' ? 'active' : ''}`}
              onClick={() => setView('grid')}
            >⊞</button>
            <button
              className={`view-toggle-btn ${view === 'table' ? 'active' : ''}`}
              onClick={() => setView('table')}
            >≡</button>
          </div>
          {/* ── Album Types button ─────────────────────────────────── */}
          <button
            className="btn-outline"
            onClick={() => setTypesModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}
          >
            🏷 Album Types
          </button>
          <button
            className="btn-primary"
            onClick={() => setModal({ mode: 'create', album: null })}
          >
            + New Album
          </button>
        </div>
      </div>

      {/* ── Search ─────────────────────────────────────────────────── */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            type="text"
            placeholder="Search albums…"
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ── Main content ───────────────────────────────────────────── */}
      {loading ? (
        view === 'grid' ? <SkeletonGrid /> : <SkeletonTable />
      ) : albums.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            color: 'var(--txt-muted)',
            background: 'var(--bg-card)',
            borderRadius: '0.75rem',
            border: '1.5px solid var(--border)',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📁</div>
          <p style={{ fontWeight: 600 }}>No albums found</p>
          <p style={{ fontSize: '0.875rem' }}>Create your first album to get started.</p>
        </div>
      ) : view === 'grid' ? (
        <div className="gallery-grid">
          {albums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onView={(a) => setViewModal(a)}
              onEdit={(a) => setModal({ mode: 'edit', album: a })}
              onDelete={(a) => setDeleteTarget(a)}
            />
          ))}
        </div>
      ) : (
        <div className="gallery-table-wrap">
          <table className="gallery-table">
            <thead>
              <tr>
                <th className="col-thumb">Cover</th>
                <th
                  className="col-title sortable"
                  onClick={() => handleSort('album_title')}
                >
                  Title {sortIcon('album_title')}
                </th>
                <th className="col-desc">Type · Description</th>
                <th
                  className="col-date sortable"
                  onClick={() => handleSort('album_date')}
                >
                  Date {sortIcon('album_date')}
                </th>
                <th style={{ width: 55, textAlign: 'center' }}>Photos</th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {albums.map((album) => (
                <tr key={album.id}>
                  <td className="col-thumb">
                    <CoverThumb src={album.cover_url} />
                  </td>
                  <td className="col-title">
                    <span className="table-title">{album.title}</span>
                  </td>
                  <td className="col-desc">
                    {album.type?.name && (
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '1px 7px',
                          borderRadius: '20px',
                          background: 'rgba(99,102,241,0.1)',
                          color: 'var(--accent)',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          marginBottom: 3,
                        }}
                      >
                        {album.type.name}
                      </span>
                    )}
                    {album.description && (
                      <p className="table-desc">{album.description}</p>
                    )}
                  </td>
                  <td className="col-date">
                    {album.date || <span style={{ color: 'var(--txt-muted)' }}>—</span>}
                  </td>
                  <td style={{ textAlign: 'center', fontSize: '0.8125rem' }}>
                    {album.image_count}
                  </td>
                  <td className="col-actions">
                    <div style={{ display: 'flex', gap: '0.375rem' }}>
                      <button
                        className="icon-btn"
                        title="View images"
                        onClick={() => setViewModal(album)}
                      >👁</button>
                      <button
                        className="icon-btn"
                        title="Edit"
                        onClick={() => setModal({ mode: 'edit', album })}
                      >✏️</button>
                      <button
                        className="icon-btn delete-btn"
                        title="Delete"
                        onClick={() => setDeleteTarget(album)}
                      >🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Pagination ─────────────────────────────────────────────── */}
      {meta.last_page > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.5rem',
            marginTop: '1.25rem',
          }}
        >
          <button
            className="btn-outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            style={{ padding: '0.375rem 0.75rem' }}
          >‹</button>
          <span style={{ fontSize: '0.875rem', color: 'var(--txt-secondary)' }}>
            Page {meta.current_page} of {meta.last_page}
          </span>
          <button
            className="btn-outline"
            disabled={page >= meta.last_page}
            onClick={() => setPage((p) => p + 1)}
            style={{ padding: '0.375rem 0.75rem' }}
          >›</button>
        </div>
      )}

      {/* ── Album Types management modal ────────────────────────────── */}
      {typesModal && (
        <AlbumTypesModal
          onClose={() => setTypesModal(false)}
          onTypesChanged={fetchTypes}
        />
      )}

      {/* ── Create / Edit modal ─────────────────────────────────────── */}
      {modal && (
        <AlbumModal
          mode={modal.mode}
          album={modal.album}
          types={types}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
          onNeedRefreshTypes={fetchTypes}
        />
      )}

      {/* ── View images modal ───────────────────────────────────────── */}
      {viewModal && (
        <AlbumViewModal album={viewModal} onClose={() => setViewModal(null)} />
      )}

      {/* ── Delete confirmation ─────────────────────────────────────── */}
      {deleteTarget && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3>Delete Album</h3>
              <button className="modal-close" onClick={() => setDeleteTarget(null)}>×</button>
            </div>
            <div className="modal-form">
              <p style={{ margin: 0, fontSize: '0.9375rem' }}>
                Are you sure you want to delete{' '}
                <strong>"{deleteTarget.title}"</strong>?
                This will permanently remove the album and all{' '}
                <strong>{deleteTarget.image_count} image{deleteTarget.image_count !== 1 ? 's' : ''}</strong>.
              </p>
              <div className="modal-actions">
                <button
                  className="btn-outline"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={handleDelete}
                  disabled={deleting}
                  style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                >
                  {deleting ? <><span className="btn-spinner" /> Deleting…</> : 'Delete Album'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}