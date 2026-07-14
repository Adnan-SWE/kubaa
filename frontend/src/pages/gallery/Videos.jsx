import { useState, useRef } from 'react'
import { toast } from 'react-toastify'
import { useCrud } from '../../hooks/useCrud'
import { usePermission } from '../../hooks/usePermission'
import { videoApi } from '../../api/videoApi'

const EMPTY_FORM = {
  title: '',
  sub_title: '',
  link: '',
  tag: '',
  date: '',
  sort_order: 0,
}

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    })
  } catch {
    return value
  }
}

function SortIcon({ active, dir }) {
  return (
    <span style={{ marginLeft: 4, fontSize: 11, opacity: active ? 1 : 0.3 }}>
      {active ? (dir === 'asc' ? '▲' : '▼') : '▲'}
    </span>
  )
}

/* ─── Create / Edit Modal ─────────────────────────────────────────────── */
function VideoModal({ editingItem, onClose, onSave }) {
  const isEdit = !!editingItem

  const [form, setForm] = useState(() =>
    isEdit
      ? {
          title: editingItem.title || '',
          sub_title: editingItem.sub_title || '',
          link: editingItem.link || '',
          tag: editingItem.tag || '',
          date: editingItem.date || '',
          sort_order: editingItem.sort_order ?? 0,
        }
      : EMPTY_FORM
  )
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [removeThumbnail, setRemoveThumbnail] = useState(false)
  const [preview, setPreview] = useState(editingItem?.thumbnail_url || null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef(null)

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setThumbnailFile(file)
    setRemoveThumbnail(false)
    setPreview(URL.createObjectURL(file))
  }

  const handleRemoveThumbnail = () => {
    setThumbnailFile(null)
    setRemoveThumbnail(true)
    setPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setSaving(true)

    const payload = {
      ...form,
      sort_order: form.sort_order === '' ? 0 : Number(form.sort_order),
      thumbnail: thumbnailFile || undefined,
      remove_thumbnail: removeThumbnail,
    }

    try {
      await onSave(payload)
    } catch (err) {
      if (err && typeof err === 'object' && !err.response) {
        // useCrud rethrows the `errors` object from Laravel's 422 response
        const flat = {}
        Object.entries(err).forEach(([k, v]) => { flat[k] = Array.isArray(v) ? v[0] : v })
        setErrors(flat)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="vid-modal-overlay">
      <div className="vid-modal">
        <div className="vid-modal-header">
          <h3>{isEdit ? 'Edit Video' : 'Add Video'}</h3>
          <button type="button" className="vid-modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="vid-modal-body">
          <div className="vid-field">
            <label>Title *</label>
            <input value={form.title} onChange={handleChange('title')} required />
            {errors.title && <span className="vid-error">{errors.title}</span>}
          </div>

          <div className="vid-field">
            <label>Sub Title</label>
            <input value={form.sub_title} onChange={handleChange('sub_title')} />
          </div>

          <div className="vid-field">
            <label>Video Link (YouTube) *</label>
            <input
              value={form.link}
              onChange={handleChange('link')}
              placeholder="https://www.youtube.com/watch?v=..."
              required
            />
            {errors.link && <span className="vid-error">{errors.link}</span>}
          </div>

          <div className="vid-field">
            <label>Tag</label>
            <input value={form.tag} onChange={handleChange('tag')} placeholder="e.g. Training" />
          </div>

          <div className="vid-field-row">
            <div className="vid-field">
              <label>Date</label>
              <input type="date" value={form.date || ''} onChange={handleChange('date')} />
            </div>
            <div className="vid-field">
              <label>Sort Order</label>
              <input type="number" value={form.sort_order} onChange={handleChange('sort_order')} min="0" />
            </div>
          </div>

          <div className="vid-field">
            <label>Thumbnail</label>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} />
            {preview && (
              <div className="vid-thumb-preview">
                <img src={preview} alt="Thumbnail preview" />
                <button type="button" onClick={handleRemoveThumbnail}>Remove</button>
              </div>
            )}
            {errors.thumbnail && <span className="vid-error">{errors.thumbnail}</span>}
          </div>

          <div className="vid-modal-footer">
            <button type="button" className="vid-btn vid-btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="vid-btn vid-btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Update Video' : 'Create Video'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ─── Main Page ────────────────────────────────────────────────────────── */
export default function Videos() {
  const { can } = usePermission()
  const canManage = can('galleries.view')

  const {
    items,
    meta,
    loading,
    params,
    modalOpen,
    editingItem,
    createItem,
    updateItem,
    deleteItem,
    openCreateModal,
    openEditModal,
    closeModal,
    handlePageChange,
    handleSearch,
    handleSort,
  } = useCrud(videoApi)

  const [searchInput, setSearchInput] = useState('')

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    handleSearch(searchInput)
  }

  const toggleSort = (field) => {
    const nextDir = params.sort_field === field && params.sort_order === 'asc' ? 'desc' : 'asc'
    handleSort(field, nextDir)
  }

  const handleSave = async (payload) => {
    if (editingItem) {
      await updateItem(editingItem.video_id, payload)
    } else {
      await createItem(payload)
    }
  }

  const handleDelete = async (video) => {
    if (!window.confirm(`Delete "${video.title}"? This cannot be undone.`)) return
    try {
      await deleteItem(video.video_id)
    } catch {
      // toast already handled inside useCrud
    }
  }

  return (
    <div className="vid-page" style={{ color: 'var(--txt-primary)' }}>
      <style>{`
        .vid-page { padding: 4px; }
        .vid-toolbar { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:16px; flex-wrap:wrap; }
        .vid-search { display:flex; gap:8px; }
        .vid-search input {
          background:var(--bg-input); border:1px solid var(--border-input); color:var(--txt-primary);
          border-radius:8px; padding:8px 12px; font-size:14px; min-width:220px;
        }
        .vid-btn { border-radius:8px; padding:8px 16px; font-size:14px; font-weight:600; cursor:pointer; border:1px solid transparent; }
        .vid-btn-primary { background:var(--accent); color:#fff; }
        .vid-btn-primary:hover { background:var(--accent-hover); }
        .vid-btn-ghost { background:transparent; color:var(--txt-secondary); border-color:var(--border); }
        .vid-table-wrap { background:var(--bg-card); border:1px solid var(--border); border-radius:12px; overflow:hidden; box-shadow:var(--shadow-card); }
        table.vid-table { width:100%; border-collapse:collapse; font-size:14px; }
        table.vid-table thead { background:var(--bg-table-head); }
        table.vid-table th { text-align:left; padding:12px 16px; color:var(--txt-secondary); font-weight:600; cursor:pointer; user-select:none; white-space:nowrap; }
        table.vid-table td { padding:10px 16px; border-top:1px solid var(--border); vertical-align:middle; }
        table.vid-table tbody tr:hover { background:var(--bg-hover); }
        .vid-thumb { width:64px; height:40px; object-fit:cover; border-radius:6px; background:var(--bg-table-head); }
        .vid-thumb-placeholder { width:64px; height:40px; border-radius:6px; background:var(--bg-table-head); display:flex; align-items:center; justify-content:center; color:var(--txt-muted); font-size:11px; }
        .vid-badge { display:inline-block; padding:2px 10px; border-radius:999px; background:var(--badge-blue-bg); color:var(--badge-blue-c); font-size:12px; font-weight:600; }
        .vid-actions { display:flex; gap:8px; }
        .vid-icon-btn { border:1px solid var(--border); background:var(--bg-card); color:var(--txt-secondary); border-radius:6px; padding:6px 10px; cursor:pointer; font-size:13px; }
        .vid-icon-btn.danger { color:var(--danger); border-color:var(--danger); }
        .vid-empty { padding:48px; text-align:center; color:var(--txt-muted); }
        .vid-pagination { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; border-top:1px solid var(--border); font-size:13px; color:var(--txt-secondary); }
        .vid-pagination .vid-btn { padding:6px 12px; }

        .vid-modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.5); display:flex; align-items:center; justify-content:center; z-index:1000; padding:16px; }
        .vid-modal { background:var(--bg-card); color:var(--txt-primary); border-radius:14px; width:100%; max-width:520px; max-height:90vh; overflow-y:auto; box-shadow:var(--shadow-card); }
        .vid-modal-header { display:flex; justify-content:space-between; align-items:center; padding:18px 20px; border-bottom:1px solid var(--border); }
        .vid-modal-header h3 { margin:0; font-size:18px; }
        .vid-modal-close { background:none; border:none; font-size:16px; cursor:pointer; color:var(--txt-secondary); }
        .vid-modal-body { padding:20px; display:flex; flex-direction:column; gap:14px; }
        .vid-field { display:flex; flex-direction:column; gap:6px; flex:1; }
        .vid-field label { font-size:13px; font-weight:600; color:var(--txt-secondary); }
        .vid-field input { background:var(--bg-input); border:1px solid var(--border-input); color:var(--txt-primary); border-radius:8px; padding:9px 12px; font-size:14px; }
        .vid-field-row { display:flex; gap:14px; }
        .vid-error { color:var(--danger); font-size:12px; }
        .vid-thumb-preview { margin-top:8px; display:flex; align-items:center; gap:10px; }
        .vid-thumb-preview img { width:96px; height:60px; object-fit:cover; border-radius:8px; border:1px solid var(--border); }
        .vid-thumb-preview button { background:none; border:1px solid var(--danger); color:var(--danger); border-radius:6px; padding:4px 10px; font-size:12px; cursor:pointer; }
        .vid-modal-footer { display:flex; justify-content:flex-end; gap:10px; margin-top:6px; }
      `}</style>

      <div className="vid-toolbar">
        <form className="vid-search" onSubmit={handleSearchSubmit}>
          <input
            placeholder="Search by title or tag…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="vid-btn vid-btn-ghost">Search</button>
        </form>

        {canManage && (
          <button className="vid-btn vid-btn-primary" onClick={openCreateModal}>
            + Add Video
          </button>
        )}
      </div>

      <div className="vid-table-wrap">
        <table className="vid-table">
          <thead>
            <tr>
              <th>Thumbnail</th>
              <th onClick={() => toggleSort('title')}>
                Title <SortIcon active={params.sort_field === 'title'} dir={params.sort_order} />
              </th>
              <th>Tag</th>
              <th onClick={() => toggleSort('date')}>
                Date <SortIcon active={params.sort_field === 'date'} dir={params.sort_order} />
              </th>
              <th onClick={() => toggleSort('sort_order')}>
                Order <SortIcon active={params.sort_field === 'sort_order'} dir={params.sort_order} />
              </th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} className="vid-empty">Loading…</td></tr>
            )}

            {!loading && items.length === 0 && (
              <tr><td colSpan={6} className="vid-empty">No videos found.</td></tr>
            )}

            {!loading && items.map((video) => (
              <tr key={video.video_id}>
                <td>
                  {video.thumbnail_url
                    ? <img className="vid-thumb" src={video.thumbnail_url} alt={video.title} />
                    : <div className="vid-thumb-placeholder">No image</div>}
                </td>
                <td>{video.title}</td>
                <td>{video.tag ? <span className="vid-badge">{video.tag}</span> : '—'}</td>
                <td>{formatDate(video.date)}</td>
                <td>{video.sort_order}</td>
                <td>
                  <div className="vid-actions">
                    {canManage && (
                      <>
                        <button className="vid-icon-btn" onClick={() => openEditModal(video)}>Edit</button>
                        <button className="vid-icon-btn danger" onClick={() => handleDelete(video)}>Delete</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {meta && meta.last_page > 1 && (
          <div className="vid-pagination">
            <span>
              Page {meta.current_page} of {meta.last_page} ({meta.total} total)
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="vid-btn vid-btn-ghost"
                disabled={meta.current_page <= 1}
                onClick={() => handlePageChange(meta.current_page - 1)}
              >
                Previous
              </button>
              <button
                className="vid-btn vid-btn-ghost"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => handlePageChange(meta.current_page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <VideoModal
          editingItem={editingItem}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
    </div>
  )
}