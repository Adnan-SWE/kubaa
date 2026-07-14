import { useState, useCallback, useEffect } from 'react';
import { circularsApi } from '../../api/circularsApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import { toast } from 'react-toastify';
import './Circulars.css';

const EMPTY_FORM = {
  position: '',
  vacancy: '',
  salary: '',
  experience: '',
  deadline: '',
  requirement: '',
  additional_requirement: '',
  employee_status: '',
  education: '',
};
const EMPLOYEE_STATUSES = ['Full-time', 'Part-time', 'Contract', 'Internship'];

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d)) return val;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function Circulars() {
  const {
    items: circulars,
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
  } = useCrud(circularsApi, {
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
      position: item.position || '',
      vacancy: item.vacancy || '',
      salary: item.salary || '',
      experience: item.experience || '',
      deadline: item.deadline || '',
      requirement: item.requirement || '',
      additional_requirement: item.additional_requirement || '',
      employee_status: item.employee_status || '',
      education: item.education || '',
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
        await circularsApi.update(editingItem.id, payload);
        toast.success('Circular updated');
      } else {
        await circularsApi.create(payload);
        toast.success('Circular created');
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
    <div className="circulars-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Circulars</h2>
          <p className="text-muted">Manage job circulars and recruitment notices.</p>
        </div>
        <button className="btn-primary" onClick={handleOpenCreate}>➕ New Circular</button>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by position, vacancy, salary, or deadline…"
            onChange={(e) => setParams(prev => ({ ...prev, search: e.target.value, page: 1 }))}
          />
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading && <TableSkeleton rows={6} />}

      {/* Table */}
      {!loading && (
        <>
          <div className="circulars-table-wrap">
            <table className="circulars-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th className="sortable" onClick={() => handleSort('position')}>
                    Position <span className="sort-icon">{sortIcon('position')}</span>
                  </th>
                  <th>Vacancy</th>
                  <th>Salary</th>
                  <th>Employee Status</th>
                  <th className="sortable" onClick={() => handleSort('deadline')}>
                    Deadline <span className="sort-icon">{sortIcon('deadline')}</span>
                  </th>
                  <th className="sortable" onClick={() => handleSort('created_at')}>
                    Created <span className="sort-icon">{sortIcon('created_at')}</span>
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {circulars.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state">📭 No circulars found. Add your first one!</td>
                  </tr>
                ) : (
                  circulars.map((item, idx) => {
                    const rowNo = ((meta?.current_page || 1) - 1) * (meta?.per_page || 12) + idx + 1;
                    return (
                      <tr key={item.id}>
                        <td className="col-sn">{rowNo}</td>
                        <td className="col-title">{item.position}</td>
                        <td>{item.vacancy || '—'}</td>
                        <td>{item.salary || '—'}</td>
                        <td>
                          <span className="badge badge-blue">{item.employee_status || '—'}</span>
                        </td>
                        <td>{formatDate(item.deadline)}</td>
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
        <CircularModal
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
              <h3>Delete Circular</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this circular? This action cannot be undone.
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
function CircularModal({ editingItem, formData, errors, submitting, onChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Circular' : 'New Circular'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-row">
            <div className="form-group">
              <label>Position <span className="required-star">*</span></label>
              <input type="text" value={formData.position} onChange={onChange('position')} required />
              {errors.position && <span className="error">{errors.position[0]}</span>}
            </div>
            <div className="form-group">
              <label>Vacancy <span className="required-star">*</span></label>
              <input type="text" value={formData.vacancy} onChange={onChange('vacancy')} required />
              {errors.vacancy && <span className="error">{errors.vacancy[0]}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Salary <span className="required-star">*</span></label>
              <input type="text" value={formData.salary} onChange={onChange('salary')} required />
              {errors.salary && <span className="error">{errors.salary[0]}</span>}
            </div>
            <div className="form-group">
              <label>Employee Status <span className="required-star">*</span></label>
              <select value={formData.employee_status} onChange={onChange('employee_status')} required>
                <option value="">— Select Status —</option>
                {EMPLOYEE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {errors.employee_status && <span className="error">{errors.employee_status[0]}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Deadline <span className="required-star">*</span></label>
              <input type="text" value={formData.deadline} onChange={onChange('deadline')} required placeholder="e.g., 30 June 2025" />
              {errors.deadline && <span className="error">{errors.deadline[0]}</span>}
            </div>
            <div className="form-group">
              <label>Education <span className="required-star">*</span></label>
              <input type="text" value={formData.education} onChange={onChange('education')} required />
              {errors.education && <span className="error">{errors.education[0]}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Experience <span className="required-star">*</span></label>
            <input type="text" value={formData.experience} onChange={onChange('experience')} required />
            {errors.experience && <span className="error">{errors.experience[0]}</span>}
          </div>

          <div className="form-group">
            <label>Requirements <span className="required-star">*</span></label>
            <RichTextEditor
              value={formData.requirement}
              onChange={onChange('requirement')}
              placeholder="List the main requirements for this position…"
              error={errors.requirement?.[0]}
              minHeight="120px"
            />
          </div>

          <div className="form-group">
            <label>Additional Requirements <span className="required-star">*</span></label>
            <RichTextEditor
              value={formData.additional_requirement}
              onChange={onChange('additional_requirement')}
              placeholder="Any additional or preferred qualifications…"
              error={errors.additional_requirement?.[0]}
              minHeight="120px"
            />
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
      {['sn', 'position', 'vacancy', 'salary', 'status', 'deadline', 'created', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-sn" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-vacancy" />
        <Shimmer className="skel-td-salary" />
        <Shimmer className="skel-td-status" />
        <Shimmer className="skel-td-date" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);