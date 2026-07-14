import { useState, useEffect } from 'react'
import { categoryApi } from '../../api/teamCategoryApi'
import { useCrud }     from '../../hooks/useCrud'
import { usePermission } from '../../hooks/usePermission'
import Pagination      from '../../components/common/Pagination'
import { toast }       from 'react-toastify'
import './TeamCategory.css'

const EMPTY_FORM = { name: '', order: 0 }

export default function TeamCategory() {
  const { can } = usePermission()

  const {
    items: categories,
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
  } = useCrud(categoryApi, {
    defaultParams: {
      page:       1,
      per_page:   15,
      search:     '',
      sort_field: 'order',
      sort_order: 'asc',
    },
  })

  const [formData,       setFormData]       = useState(EMPTY_FORM)
  const [errors,         setErrors]         = useState({})
  const [submitting,     setSubmitting]     = useState(false)
  const [confirmDelete,  setConfirmDelete]  = useState(null)

  // ─── ESC key handler: close any open modal ────────────────────────────────
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (modalOpen) closeModal()
        if (confirmDelete) setConfirmDelete(null)
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [modalOpen, confirmDelete, closeModal])

  const handleOpenCreate = () => {
    setFormData(EMPTY_FORM)
    setErrors({})
    openCreateModal()
  }

  const handleOpenEdit = (cat) => {
    setFormData({ name: cat.name, order: cat.order ?? 0 })
    setErrors({})
    openEditModal(cat)
  }

  const validate = () => {
    const errs = {}
    if (!formData.name.trim()) errs.name = 'Category name is required'
    if (formData.order !== '' && (isNaN(Number(formData.order)) || Number(formData.order) < 0)) {
      errs.order = 'Order must be a non-negative number'
    }
    return errs
  }

  const handleSubmit = async () => {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSubmitting(true)
    setErrors({})
    try {
      const payload = {
        name:  formData.name,
        order: formData.order !== '' ? Number(formData.order) : 0,
      }
      if (editingItem) {
        await categoryApi.update(editingItem.id, payload)
        toast.success('Category updated successfully')
      } else {
        await categoryApi.create(payload)
        toast.success('Category created successfully')
      }
      closeModal()
      await fetchData()
    } catch (err) {
      if (err.response?.data?.errors) {
        const apiErrors = {}
        Object.entries(err.response.data.errors).forEach(([key, msgs]) => {
          apiErrors[key] = Array.isArray(msgs) ? msgs[0] : msgs
        })
        setErrors(apiErrors)
      } else {
        toast.error(err.response?.data?.message || 'Operation failed')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (cat) => {
    setConfirmDelete({
      cat,
      onConfirm: async () => {
        try {
          await deleteItem(cat.id)
          setConfirmDelete(null)
        } catch {
          setConfirmDelete(null)
        }
      },
    })
  }

  const serial = (i) => (meta?.current_page - 1) * (meta?.per_page ?? 15) + i + 1

  return (
    <div className="tc-page">

      <div className="tc-header">
        <div>
          <h2>Team Categories</h2>
          <p className="tc-subtitle">Organise team members into categories for the public website.</p>
        </div>
        {can('category.create') && (
          <button className="btn-primary" onClick={handleOpenCreate}>
            + New Category
          </button>
        )}
      </div>

      <div className="tc-card">

        <div className="tc-search-bar">
          <div className="tc-search-wrapper">
            <span className="tc-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search categories..."
              onChange={(e) => handleSearch(e.target.value)}
              className="tc-search-input"
            />
          </div>
          <span className="tc-count">
            {meta?.total ?? categories.length} categor{(meta?.total ?? categories.length) === 1 ? 'y' : 'ies'}
          </span>
        </div>

        <div className="tc-table-wrap">
          <table className="tc-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Category Name</th>
                <th>Order</th>
                <th>Members</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="tc-state-cell">
                    <div className="tc-loading">
                      <div className="tc-spinner" />
                      <span>Loading categories...</span>
                    </div>
                   </td>
                 </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="tc-state-cell">
                    <div className="tc-empty">
                      <span className="tc-empty-icon">🗂️</span>
                      <p>No categories found.</p>
                      {can('category.create') && (
                        <button className="tc-btn-primary tc-btn-sm" onClick={handleOpenCreate}>
                          Create First Category
                        </button>
                      )}
                    </div>
                   </td>
                 </tr>
              ) : (
                categories.map((cat, i) => (
                  <tr key={cat.id} className="tc-row">
                    <td className="tc-serial">{serial(i)}</td>
                    <td><span className="tc-name">{cat.name}</span></td>
                    <td className="tc-muted">{cat.order ?? 0}</td>
                    <td>
                      {cat.team_members_count != null ? (
                        <span className="tc-badge">{cat.team_members_count} member{cat.team_members_count !== 1 ? 's' : ''}</span>
                      ) : (
                        <span className="tc-muted">—</span>
                      )}
                    </td>
                    <td className="tc-date">
                      {cat.created_at
                        ? (cat.created_at.split('T')[0] || cat.created_at.split(' ')[0])
                        : '—'}
                    </td>
                    <td>
                      <div className="tc-actions">
                        {can('category.edit') && (
                          <button className="btn btn-outline btn-sm" onClick={() => handleOpenEdit(cat)}>
                            ✏️ Edit
                          </button>
                        )}
                        {can('category.delete') && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat)}>
                            🗑️ Delete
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

      {/* Create/Edit Modal – FIXED: no overlay onClick */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-icon">🗂️</div>
              <div>
                <h3>{editingItem ? `Edit — ${editingItem.name}` : 'New Team Category'}</h3>
                <p>{editingItem ? 'Update category details' : 'Create a new team category'}</p>
              </div>
              <button className="modal-close" onClick={closeModal} aria-label="Close">×</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="tc-name">Category Name <span className="required-star">*</span></label>
                <input
                  id="tc-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => { setFormData({ ...formData, name: e.target.value }); setErrors({ ...errors, name: '' }) }}
                  placeholder="e.g. Management, Technical, Advisory"
                  className={errors.name ? 'tc-input tc-input--error' : 'tc-input'}
                  autoFocus
                />
                {errors.name && <span className="error">{errors.name}</span>}
                <small className="tc-hint">This name will appear in team member profiles on the public website.</small>
              </div>

              <div className="form-group">
                <label htmlFor="tc-order">Order</label>
                <input
                  id="tc-order"
                  type="number"
                  min="0"
                  value={formData.order}
                  onChange={(e) => { setFormData({ ...formData, order: e.target.value }); setErrors({ ...errors, order: '' }) }}
                  placeholder="Enter display order"
                  className={errors.order ? 'tc-input tc-input--error' : 'tc-input'}
                />
                {errors.order && <span className="error">{errors.order}</span>}
                <small className="tc-hint">Lower numbers appear first. Categories with the same order are sorted alphabetically.</small>
              </div>
            </div>

            <div className="modal-foot">
              <button type="button" className="btn-outline" onClick={closeModal} disabled={submitting}>Cancel</button>
              <button type="button" className="btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Saving...' : (editingItem ? 'Save Changes' : 'Create Category')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal – FIXED: no overlay onClick */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal-card confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-icon" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>🗑️</div>
              <div><h3>Delete Category</h3></div>
              <button className="modal-close" onClick={() => setConfirmDelete(null)} aria-label="Close">×</button>
            </div>
            <div className="modal-body" style={{ paddingBottom: '0.75rem' }}>
              <p style={{ color: 'var(--color-text-muted, var(--txt-muted))', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>
                Are you sure you want to delete &ldquo;{confirmDelete.cat.name}&rdquo;? Team members in this category will lose their category assignment.
              </p>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button type="button" className="btn-primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={confirmDelete.onConfirm}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}