// src/pages/project/ProjectSectors.jsx
import { useState, useEffect } from 'react';
import { projectSectorApi } from '../../api/projectSectorApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import { toast } from 'react-toastify';
import './ProjectSectors.css';

const EMPTY_FORM = { name: '' };

export default function ProjectSectors() {
  const {
    items: sectors,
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
  } = useCrud(projectSectorApi, {
    defaultParams: {
      page: 1,
      per_page: 15,
      search: '',
      sort_field: 'name',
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
    setFormData({ name: item.name });
    setErrors({});
    openEditModal(item);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    try {
      if (editingItem) {
        await projectSectorApi.update(editingItem.id, formData);
        toast.success('Project sector updated successfully');
      } else {
        await projectSectorApi.create(formData);
        toast.success('Project sector created successfully');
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

  const handleDelete = (id, sectorName) => {
    setConfirmDelete({
      id,
      name: sectorName,
      onConfirm: () => deleteItem(id).then(() => setConfirmDelete(null)),
    });
  };

  return (
    <div className="project-sectors-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Project Sectors</h2>
          <p className="text-muted">Manage sector classifications for projects.</p>
        </div>
        <button className="btn-primary" onClick={handleOpenCreate}>
          ➕ New Sector
        </button>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by sector name…"
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading project sectors…</p>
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
                  <th>Sector Name</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sectors.length === 0 ? (
                  <tr>
                    <td colSpan={4}>
                      <div className="empty-state">
                        📭 No project sectors found. Add your first one!
                      </div>
                    </td>
                  </tr>
                ) : (
                  sectors.map((item, idx) => {
                    const serialNumber =
                      ((meta?.current_page || 1) - 1) * (meta?.per_page || 15) + idx + 1;
                    return (
                      <tr key={item.id}>
                        <td style={{ color: 'var(--txt-muted)', fontSize: '0.8125rem' }}>
                          {serialNumber}
                        </td>
                        <td>
                          <span className="cell-title">{item.name}</span>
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
                              onClick={() => handleDelete(item.id, item.name)}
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

            {sectors.length > 0 && (
              <div className="table-footer">
                <span>
                  Total: <strong>{meta?.total ?? 0}</strong> sectors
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
              <h3>{editingItem ? 'Edit Project Sector' : 'New Project Sector'}</h3>
              <button className="modal-close" onClick={closeModal}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>
                  Sector Name <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ name: e.target.value })}
                  placeholder="e.g. Agriculture"
                  required
                />
                {errors.name && <span className="error">{errors.name[0]}</span>}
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
              <h3>Delete Project Sector</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>
                ×
              </button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: '0 0 1rem 0', color: 'var(--txt-primary)' }}>
                Are you sure you want to delete the sector "{confirmDelete.name}"?
                Projects linked to this sector may be affected.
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