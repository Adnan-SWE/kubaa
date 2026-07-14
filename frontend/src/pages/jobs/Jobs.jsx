import { useState, useCallback, useEffect } from 'react';
import { jobsApi } from '../../api/jobsApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import { toast } from 'react-toastify';
import './Jobs.css';

const EMPTY_FORM = {
  title: '',
  start_date: '',
  end_date: '',
  status: '',
};
const JOB_STATUSES = ['Active', 'Inactive', 'Closed'];

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d)) return val;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

function statusBadgeClass(status) {
  const map = {
    Active: 'badge-green',
    Inactive: 'badge-orange',
    Closed: 'badge-gray',
  };
  return map[status] ?? 'badge-gray';
}

export default function Jobs() {
  const {
    items: jobs,
    meta,
    loading,
    modalOpen,
    editingItem,
    openCreateModal,
    openEditModal,
    deleteItem,
    closeModal,
    setParams,
    fetchData,
  } = useCrud(jobsApi, {
    defaultParams: {
      page: 1,
      per_page: 12,
      search: '',
      sort_field: 'created_at',
      sort_order: 'desc',
    },
  });

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const handleSort = useCallback((field) => {
    setParams(prev => ({
      ...prev,
      sort_field: field,
      sort_order: prev.sort_field === field && prev.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  }, [setParams]);

  const sortIcon = (field) => {
    if (meta?.sort_field !== field) return '↕';
    return meta?.sort_order === 'asc' ? '↑' : '↓';
  };

  const handleOpenCreate = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    openCreateModal();
  };

  const handleOpenEdit = (item) => {
    setFormData({
      title: item.title || '',
      start_date: item.start_date || '',
      end_date: item.end_date || '',
      status: item.status || '',
    });
    setErrors({});
    openEditModal(item);
  };

  const setField = (field) => (valueOrEvent) => {
    const value = valueOrEvent?.target ? valueOrEvent.target.value : valueOrEvent;
    setFormData((p) => ({ ...p, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    const payload = { ...formData };

    try {
      if (editingItem) {
        await jobsApi.update(editingItem.id, payload);
        toast.success('Job updated');
      } else {
        await jobsApi.create(payload);
        toast.success('Job created');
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

  const handleDelete = (id) => {
    setConfirmDelete({
      id,
      onConfirm: () => deleteItem(id).then(() => setConfirmDelete(null)),
    });
  };

  return (
    <div className="jobs-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Jobs</h2>
          <p className="text-muted">Manage job postings and career opportunities.</p>
        </div>
        <button className="btn-primary" onClick={handleOpenCreate}>➕ New Job</button>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by title…"
            onChange={(e) => setParams(prev => ({ ...prev, search: e.target.value, page: 1 }))}
          />
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading && <TableSkeleton rows={6} />}

      {/* Table */}
      {!loading && (
        <>
          <div className="jobs-table-wrap">
            <table className="jobs-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th className="sortable" onClick={() => handleSort('title')}>
                    Title <span className="sort-icon">{sortIcon('title')}</span>
                  </th>
                  <th className="sortable" onClick={() => handleSort('start_date')}>
                    Start Date <span className="sort-icon">{sortIcon('start_date')}</span>
                  </th>
                  <th className="sortable" onClick={() => handleSort('end_date')}>
                    End Date <span className="sort-icon">{sortIcon('end_date')}</span>
                  </th>
                  <th>Status</th>
                  <th className="sortable" onClick={() => handleSort('created_at')}>
                    Created <span className="sort-icon">{sortIcon('created_at')}</span>
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">📭 No jobs found. Add your first one!</td>
                  </tr>
                ) : (
                  jobs.map((item, idx) => {
                    const rowNo = ((meta?.current_page || 1) - 1) * (meta?.per_page || 12) + idx + 1;
                    return (
                      <tr key={item.id}>
                        <td className="col-sn">{rowNo}</td>
                        <td className="col-title">{item.title}</td>
                        <td>{formatDate(item.start_date)}</td>
                        <td>{formatDate(item.end_date)}</td>
                        <td>
                          <span className={`badge ${statusBadgeClass(item.status)}`}>
                            {item.status || '—'}
                          </span>
                        </td>
                        <td>{formatDate(item.created_at)}</td>
                        <td className="col-actions">
                          <button className="icon-btn" onClick={() => handleOpenEdit(item)}>✏️</button>
                          <button className="icon-btn delete-btn" onClick={() => handleDelete(item.id)}>🗑️</button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={(page) => setParams(prev => ({ ...prev, page }))} />
        </>
      )}

      {/* Create/Edit Modal – no backdrop close */}
      {modalOpen && (
        <JobModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* Delete confirmation – no backdrop close */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Job</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this job posting? This action cannot be undone.
              </p>
              <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
                <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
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

// ---------- Modal Component ----------
function JobModal({ editingItem, formData, errors, submitting, onChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Job' : 'New Job'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Title <span className="required-star">*</span></label>
            <input type="text" value={formData.title} onChange={onChange('title')} required />
            {errors.title && <span className="error">{errors.title[0]}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Start Date <span className="required-star">*</span></label>
              <input type="date" value={formData.start_date} onChange={onChange('start_date')} required />
              {errors.start_date && <span className="error">{errors.start_date[0]}</span>}
            </div>
            <div className="form-group">
              <label>End Date <span className="required-star">*</span></label>
              <input type="date" value={formData.end_date} onChange={onChange('end_date')} required />
              {errors.end_date && <span className="error">{errors.end_date[0]}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Status <span className="required-star">*</span></label>
            <select value={formData.status} onChange={onChange('status')} required>
              <option value="">— Select Status —</option>
              {JOB_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {errors.status && <span className="error">{errors.status[0]}</span>}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? <><span className="btn-spinner" /> Saving…</> : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------- Skeleton ----------
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['sn', 'title', 'start', 'end', 'status', 'created', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-sn" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-date" />
        <Shimmer className="skel-td-date" />
        <Shimmer className="skel-td-status" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);