import { useState, useCallback, useEffect } from 'react';
import { trainingApi } from '../../api/trainingApi';
import { trainerApi } from '../../api/trainerApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import { toast } from 'react-toastify';
import './Training.css';

const EMPTY_FORM = {
  batch: '',
  title: '',
  description: '',
  trainer_id: '',
  start_date: '',
};
const VIEW_KEY = 'training_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Training() {
  const {
    items: trainings,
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
  } = useCrud(trainingApi, {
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

  const [trainers, setTrainers] = useState([]);
  const [trainersLoading, setTrainersLoading] = useState(false);

  const fetchTrainers = useCallback(async () => {
    setTrainersLoading(true);
    try {
      const res = await trainerApi.getAll({ per_page: 100 });
      setTrainers(res.data.data || []);
    } catch {
      toast.error('Failed to load trainers');
    } finally {
      setTrainersLoading(false);
    }
  }, []);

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

  const handleOpenCreate = async () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    openCreateModal();
    await fetchTrainers();
  };

  const handleOpenEdit = async (item) => {
    setFormData({
      batch: item.batch || '',
      title: item.title || '',
      description: item.description || '',
      trainer_id: item.trainer_id || '',
      start_date: item.start_date ? item.start_date.slice(0, 10) : '',
    });
    setErrors({});
    openEditModal(item);
    await fetchTrainers();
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
        await trainingApi.update(editingItem.id, payload);
        toast.success('Training updated');
      } else {
        await trainingApi.create(payload);
        toast.success('Training created');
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

  const getTrainerName = (trainerId) => {
    const trainer = trainers.find(t => t.id === trainerId);
    return trainer ? trainer.name : '—';
  };

  return (
    <div className="training-page">
      <div className="page-header">
        <div>
          <h2>Trainings</h2>
          <p className="text-muted">Manage all training programs.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Training</button>
        </div>
      </div>

      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by title or batch…"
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
            <div className="training-grid">
              {trainings.map(item => (
                <TrainingCard
                  key={item.id}
                  item={item}
                  trainerName={getTrainerName(item.trainer_id)}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {trainings.length === 0 && (
                <div className="empty-state">📭 No trainings found. Add your first one!</div>
              )}
            </div>
          ) : (
            <TrainingTable
              trainings={trainings}
              trainerName={getTrainerName}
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

      {/* Create/Edit Modal – no backdrop close */}
      {modalOpen && (
        <TrainingModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          trainers={trainers}
          trainersLoading={trainersLoading}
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
              <h3>Delete Training</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this training? This action cannot be undone.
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

function TrainingCard({ item, trainerName, onEdit, onDelete }) {
  return (
    <article className="training-card">
      <div className="training-card-header">
        <h3 title={item.title}>{item.title}</h3>
        <span className="batch-badge">Batch: {item.batch}</span>
      </div>
      <div className="training-card-body">
        <div className="training-description" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
        <div className="training-meta">
          <span className="meta-item">👨‍🏫 {trainerName}</span>
          <span className="meta-item">📅 {item.start_date || '—'}</span>
        </div>
      </div>
      <div className="card-actions">
        <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
        <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
      </div>
    </article>
  );
}

function TrainingTable({ trainings, trainerName, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (trainings.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No trainings found. Add your first one!</div>;
  }
  return (
    <div className="training-table-wrap">
      <table className="training-table">
        <thead>
          <tr>
            <th className="col-batch sortable" onClick={() => onSort('batch')}>
              Batch <span className="sort-icon">{sortIcon('batch')}</span>
            </th>
            <th className="col-title sortable" onClick={() => onSort('title')}>
              Title <span className="sort-icon">{sortIcon('title')}</span>
            </th>
            <th className="col-desc">Description</th>
            <th className="col-trainer">Trainer</th>
            <th className="col-date sortable" onClick={() => onSort('start_date')}>
              Start Date <span className="sort-icon">{sortIcon('start_date')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {trainings.map(item => (
            <tr key={item.id}>
              <td className="col-batch"><span className="batch-badge">{item.batch}</span></td>
              <td className="col-title"><span className="table-title">{item.title}</span></td>
              <td className="col-desc">
                <div className="table-desc" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
              </td>
              <td className="col-trainer">{trainerName(item.trainer_id)}</td>
              <td className="col-date">{item.start_date || '—'}</td>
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

function TrainingModal({ editingItem, formData, errors, submitting, trainers, trainersLoading, onChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Training' : 'New Training'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Batch <span className="required-star">*</span></label>
            <input type="text" value={formData.batch} onChange={onChange('batch')} required />
            {errors.batch && <span className="error">{errors.batch[0]}</span>}
          </div>
          <div className="form-group">
            <label>Title <span className="required-star">*</span></label>
            <input type="text" value={formData.title} onChange={onChange('title')} required />
            {errors.title && <span className="error">{errors.title[0]}</span>}
          </div>
          <div className="form-group">
            <label>Description</label>
            <RichTextEditor
              value={formData.description}
              onChange={onChange('description')}
              placeholder="Detailed description of the training…"
              error={errors.description?.[0]}
              minHeight="140px"
            />
          </div>
          <div className="form-group">
            <label>Trainer</label>
            <select value={formData.trainer_id} onChange={onChange('trainer_id')} disabled={trainersLoading}>
              <option value="">— Select Trainer —</option>
              {trainers.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.type || 'trainer'})</option>
              ))}
            </select>
            {errors.trainer_id && <span className="error">{errors.trainer_id[0]}</span>}
          </div>
          <div className="form-group">
            <label>Start Date <span className="required-star">*</span></label>
            <input type="date" value={formData.start_date} onChange={onChange('start_date')} required />
            {errors.start_date && <span className="error">{errors.start_date[0]}</span>}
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
      <Shimmer className="skel-line skel-title" style={{ width: '70%' }} />
      <Shimmer className="skel-line" style={{ width: '80px', height: '0.75rem' }} />
    </div>
    <div className="skel-card-body">
      <Shimmer className="skel-line skel-desc" />
      <Shimmer className="skel-line skel-desc skel-desc-short" />
      <div className="skel-meta">
        <Shimmer className="skel-meta-item" style={{ width: '100px' }} />
        <Shimmer className="skel-meta-item" style={{ width: '90px' }} />
      </div>
    </div>
    <div className="skel-card-actions">
      <Shimmer className="skel-btn" />
      <Shimmer className="skel-btn" />
    </div>
  </div>
);

const CardSkeletonGrid = ({ count = 8 }) => (
  <div className="training-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['batch', 'title', 'description', 'trainer', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-batch" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-desc" />
        <Shimmer className="skel-td-trainer" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);