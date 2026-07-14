import { useState, useCallback, useEffect } from 'react';
import { trainerApi } from '../../api/trainerApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import { toast } from 'react-toastify';
import './Trainer.css';

const EMPTY_FORM = {
  name: '',
  qualification: '',
  experience: '',
  type: '',
};
const VIEW_KEY = 'trainer_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Trainer() {
  const {
    items: trainers,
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
  } = useCrud(trainerApi, {
    defaultParams: {
      page: 1,
      per_page: 12,
      search: '',
      sort_field: 'created_at',
      sort_order: 'desc',
    },
  });

  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) || 'card');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const toggleView = (v) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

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
      name: item.name || '',
      qualification: item.qualification || '',
      experience: item.experience || '',
      type: item.type || '',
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
        await trainerApi.update(editingItem.id, payload);
        toast.success('Trainer updated');
      } else {
        await trainerApi.create(payload);
        toast.success('Trainer created');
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
    <div className="trainer-page">
      <div className="page-header">
        <div>
          <h2>Trainers</h2>
          <p className="text-muted">Manage trainers and resource persons.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Trainer</button>
        </div>
      </div>

      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name…"
            onChange={(e) => setParams(prev => ({ ...prev, search: e.target.value, page: 1 }))}
          />
        </div>
      </div>

      {loading && (
        view === 'card' ? <CardSkeletonGrid count={8} /> : <TableSkeleton rows={6} />
      )}

      {!loading && (
        <>
          {view === 'card' ? (
            <div className="trainer-grid">
              {trainers.map(item => (
                <TrainerCard
                  key={item.id}
                  item={item}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {trainers.length === 0 && (
                <div className="empty-state">📭 No trainers found. Add your first one!</div>
              )}
            </div>
          ) : (
            <TrainerTable
              trainers={trainers}
              sortField={meta?.sort_field || 'created_at'}
              sortOrder={meta?.sort_order || 'desc'}
              onSort={handleSort}
              sortIcon={sortIcon}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
            />
          )}
          <Pagination meta={meta} onPageChange={(page) => setParams(prev => ({ ...prev, page }))} />
        </>
      )}

      {modalOpen && (
        <TrainerModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Trainer</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this trainer? This action cannot be undone.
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

function TrainerCard({ item, onEdit, onDelete }) {
  return (
    <article className="trainer-card">
      <div className="trainer-card-header">
        <h3 title={item.name}>{item.name}</h3>
        <span className="type-badge">{item.type || 'Trainer'}</span>
      </div>
      <div className="trainer-card-body">
        <div className="trainer-qualification" dangerouslySetInnerHTML={{ __html: item.qualification || '—' }} />
        <div className="trainer-experience" dangerouslySetInnerHTML={{ __html: item.experience || '—' }} />
      </div>
      <div className="card-actions">
        <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
        <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
      </div>
    </article>
  );
}

function TrainerTable({ trainers, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (trainers.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No trainers found. Add your first one!</div>;
  }
  return (
    <div className="trainer-table-wrap">
      <table className="trainer-table">
        <thead>
          <tr>
            <th className="col-name sortable" onClick={() => onSort('name')}>
              Name <span className="sort-icon">{sortIcon('name')}</span>
            </th>
            <th className="col-type">Type</th>
            <th className="col-qualification">Qualification</th>
            <th className="col-experience">Experience</th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Created <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {trainers.map(item => (
            <tr key={item.id}>
              <td className="col-name"><span className="table-title">{item.name}</span></td>
              <td className="col-type"><span className="type-badge">{item.type || 'Trainer'}</span></td>
              <td className="col-qualification">
                <div className="table-qualification" dangerouslySetInnerHTML={{ __html: item.qualification || '—' }} />
              </td>
              <td className="col-experience">
                <div className="table-experience" dangerouslySetInnerHTML={{ __html: item.experience || '—' }} />
              </td>
              <td className="col-date">{formatDate(item.created_at)}</td>
              <td className="col-actions">
                <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
                <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrainerModal({ editingItem, formData, errors, submitting, onChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Trainer' : 'New Trainer'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Name <span className="required-star">*</span></label>
            <input type="text" value={formData.name} onChange={onChange('name')} required />
            {errors.name && <span className="error">{errors.name[0]}</span>}
          </div>
          <div className="form-group">
            <label>Type <span className="required-star">*</span></label>
            <select value={formData.type} onChange={onChange('type')} required>
              <option value="">— Select Type —</option>
              <option value="Trainer">Trainer</option>
              <option value="Resource Person">Resource Person</option>
              <option value="Consultant">Consultant</option>
              <option value="Guest Speaker">Guest Speaker</option>
            </select>
            {errors.type && <span className="error">{errors.type[0]}</span>}
          </div>
          <div className="form-group">
            <label>Qualification</label>
            <RichTextEditor
              value={formData.qualification}
              onChange={onChange('qualification')}
              placeholder="Academic and professional qualifications…"
              error={errors.qualification?.[0]}
              minHeight="100px"
            />
          </div>
          <div className="form-group">
            <label>Experience</label>
            <RichTextEditor
              value={formData.experience}
              onChange={onChange('experience')}
              placeholder="Years of experience, notable projects…"
              error={errors.experience?.[0]}
              minHeight="100px"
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

const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

const CardSkeleton = () => (
  <div className="skel-card">
    <div className="skel-card-header">
      <Shimmer className="skel-line skel-title" style={{ width: '60%' }} />
      <Shimmer className="skel-line" style={{ width: '80px', height: '1.25rem' }} />
    </div>
    <div className="skel-card-body">
      <Shimmer className="skel-line skel-desc" />
      <Shimmer className="skel-line skel-desc skel-desc-short" />
      <Shimmer className="skel-line" style={{ width: '80%', marginTop: '0.5rem' }} />
    </div>
    <div className="skel-card-actions">
      <Shimmer className="skel-btn" />
      <Shimmer className="skel-btn" />
    </div>
  </div>
);

const CardSkeletonGrid = ({ count = 8 }) => (
  <div className="trainer-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['name', 'type', 'qualification', 'experience', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-name" />
        <Shimmer className="skel-td-type" />
        <Shimmer className="skel-td-qualification" />
        <Shimmer className="skel-td-experience" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);