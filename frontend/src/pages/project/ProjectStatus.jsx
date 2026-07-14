// src/pages/project/ProjectStatus.jsx
import { useState, useEffect } from 'react';
import { projectStatusApi } from '../../api/projectStatusApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import { toast } from 'react-toastify';
import './ProjectStatus.css';

const EMPTY_FORM = { status: '' };

// Map well-known statuses to badge styles
function getBadgeClass(status = '') {
  const s = status.toLowerCase();
  if (s.includes('ongoing')) return 'status-ongoing';
  if (s.includes('complete')) return 'status-completed';
  if (s.includes('pending')) return 'status-pending';
  if (s.includes('cancel')) return 'status-cancelled';
  return 'status-default';
}

export default function ProjectStatus() {
  const {
    items: statuses,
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
  } = useCrud(projectStatusApi, {
    defaultParams: {
      page: 1,
      per_page: 15,
      search: '',
      sort_field: 'status',
      sort_order: 'asc',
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
    setFormData({ status: item.status });
    setErrors({});
    openEditModal(item);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    try {
      if (editingItem) {
        await projectStatusApi.update(editingItem.id, formData);
        toast.success('Project status updated successfully');
      } else {
        await projectStatusApi.create(formData);
        toast.success('Project status created successfully');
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

  const handleDelete = (id, statusName) => {
    setConfirmDelete({
      id,
      name: statusName,
      onConfirm: () => deleteItem(id).then(() => setConfirmDelete(null)),
    });
  };

  return (
    <div className="project-status-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Project Statuses</h2>
          <p className="text-muted">
            Manage status labels assigned to projects (e.g. Ongoing, Completed).
          </p>
        </div>
        <button className="btn-primary" onClick={handleOpenCreate}>
          ➕ New Status
        </button>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by status name…"
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading statuses…</p>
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
                  <th>Status</th>
                  <th>Preview</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {statuses.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state">
                        📭 No statuses found. Add your first one!
                      </div>
                    </td>
                  </tr>
                ) : (
                  statuses.map((item, idx) => {
                    const serialNumber =
                      ((meta?.current_page || 1) - 1) * (meta?.per_page || 15) + idx + 1;
                    return (
                      <tr key={item.id}>
                        <td style={{ color: 'var(--txt-muted)', fontSize: '0.8125rem' }}>
                          {serialNumber}
                        </td>
                        <td>
                          <span className="cell-title">{item.status}</span>
                        </td>
                        <td>
                          <span className={`status-badge ${getBadgeClass(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                        <td style={{ color: 'var(--txt-secondary)', fontSize: '0.8125rem' }}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString()
                            : '—'}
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
                              onClick={() => handleDelete(item.id, item.status)}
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

            {statuses.length > 0 && (
              <div className="table-footer">
                <span>
                  Total: <strong>{meta?.total ?? 0}</strong> statuses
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
              <h3>{editingItem ? 'Edit Project Status' : 'New Project Status'}</h3>
              <button className="modal-close" onClick={closeModal}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>
                  Status Name <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  value={formData.status}
                  onChange={(e) => setFormData({ status: e.target.value })}
                  placeholder="e.g. Ongoing"
                  required
                />
                {errors.status && <span className="error">{errors.status[0]}</span>}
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
              <h3>Delete Project Status</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>
                ×
              </button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: '0 0 1rem 0', color: 'var(--txt-primary)' }}>
                Are you sure you want to delete the status "{confirmDelete.name}"?
                Projects using it may be affected.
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