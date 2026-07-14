// src/pages/project/Years.jsx
import { useState, useEffect } from 'react';
import { yearApi } from '../../api/yearApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import { toast } from 'react-toastify';
import './Project.css'; // reuse project styles

const EMPTY_FORM = { year: '' };

export default function Years() {
  const {
    items: years,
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
  } = useCrud(yearApi, {
    defaultParams: {
      page: 1,
      per_page: 15,
      search: '',
      sort_field: 'year',
      sort_order: 'desc',
    },
  });

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // ESC key handler for modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (modalOpen) closeModal();
        if (confirmDelete) setConfirmDelete(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalOpen, confirmDelete, closeModal]);

  const handleOpenCreate = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    openCreateModal();
  };

  const handleOpenEdit = (item) => {
    setFormData({ year: item.year || '' });
    setErrors({});
    openEditModal(item);
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    try {
      if (editingItem) {
        await yearApi.update(editingItem.id, formData);
        toast.success('Project year updated successfully');
      } else {
        await yearApi.create(formData);
        toast.success('Project year created successfully');
      }
      closeModal();
      await fetchData();
    } catch (err) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors);
      } else {
        toast.error(err.response?.data?.message || 'Operation failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, yearName) => {
    setConfirmDelete({
      id,
      name: yearName,
      onConfirm: async () => {
        try {
          await deleteItem(id);
          setConfirmDelete(null);
        } catch {
          // error already handled in deleteItem
        }
      },
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="project-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Project Years</h2>
          <p className="text-muted">Manage the years used for project classification.</p>
        </div>
        <button className="btn-primary" onClick={handleOpenCreate}>
          ➕ New Year
        </button>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by year…"
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading years…</p>
        </div>
      )}

      {/* Table */}
      {!loading && (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Year</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {years.length === 0 ? (
                  <tr>
                    <td colSpan={4}>
                      <div className="empty-state">
                        📭 No project years found. Create one using the button above.
                      </div>
                    </td>
                  </tr>
                ) : (
                  years.map((item, idx) => {
                    const serialNumber =
                      ((meta?.current_page || 1) - 1) * (meta?.per_page || 15) + idx + 1;
                    return (
                      <tr key={item.id}>
                        <td style={{ color: 'var(--txt-muted)', fontSize: '0.8125rem' }}>
                          {serialNumber}
                        </td>
                        <td>
                          <span className="badge badge-year">{item.year}</span>
                        </td>
                        <td style={{ fontSize: '0.8125rem', color: 'var(--txt-secondary)' }}>
                          {formatDate(item.created_at)}
                        </td>
                        <td>
                          <div className="action-group">
                            <button
                              className="icon-btn"
                              onClick={() => handleOpenEdit(item)}
                              title="Edit"
                            >
                              ✏️
                            </button>
                            <button
                              className="icon-btn delete-btn"
                              onClick={() => handleDelete(item.id, item.year)}
                              title="Delete"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {years.length > 0 && (
              <div className="table-footer">
                <span>
                  Total: <strong>{meta?.total ?? 0}</strong> years
                </span>
              </div>
            )}
          </div>

          <Pagination meta={meta} onPageChange={handlePageChange} />
        </>
      )}

      {/* Create/Edit Modal – no backdrop close */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? 'Edit Project Year' : 'New Project Year'}</h3>
              <button className="modal-close" onClick={closeModal}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>
                  Year <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  placeholder="e.g. 2025"
                  required
                />
                {errors.year && <span className="error">{errors.year[0]}</span>}
                <small className="help-text">
                  Enter a unique year (e.g. 2025, 2024–2025).
                </small>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal – inline, no backdrop close */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Project Year</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>
                ×
              </button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: '0 0 1rem 0', color: 'var(--txt-primary)' }}>
                Are you sure you want to delete the year "{confirmDelete.name}"?
                Any projects linked to this year will lose their year association.
              </p>
              <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setConfirmDelete(null)}
                >
                  Cancel
                </button>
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
        </div>
      )}
    </div>
  );
}