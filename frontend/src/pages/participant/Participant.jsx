import { useState, useCallback, useEffect } from 'react';
import { participantApi } from '../../api/participantApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import ImageUploader from '../../components/common/ImageUploader';
import { toast } from 'react-toastify';
import './Participant.css';

const EMPTY_FORM = {
  name: '',
  batch: '',
  email: '',
  participant_id: '',
  image: null,
  remove_image: false,
};
const VIEW_KEY = 'participant_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Participant() {
  const {
    items: participants,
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
  } = useCrud(participantApi, {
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
      batch: item.batch || '',
      email: item.email || '',
      participant_id: item.participant_id || '',
      image: null,
      remove_image: false,
      _existingUrl: item.image_url,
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

    const payload = {
      name: formData.name,
      batch: formData.batch,
      email: formData.email,
      participant_id: formData.participant_id,
    };
    if (formData.image instanceof File) payload.image = formData.image;
    if (formData.remove_image) payload.remove_image = true;

    try {
      if (editingItem) {
        await participantApi.update(editingItem.id, payload);
        toast.success('Participant updated');
      } else {
        await participantApi.create(payload);
        toast.success('Participant created');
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
    <div className="participant-page">
      <div className="page-header">
        <div>
          <h2>Participants</h2>
          <p className="text-muted">Manage course participants and their details.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Participant</button>
        </div>
      </div>

      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, batch, email, or participant ID…"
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
            <div className="participant-grid">
              {participants.map(item => (
                <ParticipantCard
                  key={item.id}
                  item={item}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {participants.length === 0 && (
                <div className="empty-state">📭 No participants found. Add your first one!</div>
              )}
            </div>
          ) : (
            <ParticipantTable
              participants={participants}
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
        <ParticipantModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onImageChange={(file) => setFormData(p => ({ ...p, image: file }))}
          onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Participant</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this participant? The image will also be permanently removed.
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

function ParticipantCard({ item, onEdit, onDelete }) {
  const imageSrc = item.image_url;
  return (
    <article className="participant-card">
      <div className="participant-card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={item.name} loading="lazy" />
        ) : (
          <div className="image-placeholder">👤</div>
        )}
      </div>
      <div className="participant-card-body">
        <h3 title={item.name}>{item.name}</h3>
        <div className="participant-meta">
          <span className="meta-badge">ID: {item.participant_id}</span>
          <span className="meta-badge">Batch: {item.batch}</span>
        </div>
        {item.email && <div className="participant-email">📧 {item.email}</div>}
        <div className="card-actions">
          <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
          <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
        </div>
      </div>
    </article>
  );
}

function ParticipantTable({ participants, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (participants.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No participants found. Add your first one!</div>;
  }
  return (
    <div className="participant-table-wrap">
      <table className="participant-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-name sortable" onClick={() => onSort('name')}>
              Name <span className="sort-icon">{sortIcon('name')}</span>
            </th>
            <th className="col-participant-id sortable" onClick={() => onSort('participant_id')}>
              Participant ID <span className="sort-icon">{sortIcon('participant_id')}</span>
            </th>
            <th className="col-batch sortable" onClick={() => onSort('batch')}>
              Batch <span className="sort-icon">{sortIcon('batch')}</span>
            </th>
            <th className="col-email">Email</th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Created <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {participants.map(item => {
            const imageSrc = item.image_url;
            return (
              <tr key={item.id}>
                <td className="col-thumb">
                  {imageSrc ? (
                    <img src={imageSrc} alt={item.name} className="table-thumb" />
                  ) : (
                    <span className="table-thumb-placeholder">👤</span>
                  )}
                </td>
                <td className="col-name"><span className="table-title">{item.name}</span></td>
                <td className="col-participant-id"><span className="badge-id">{item.participant_id}</span></td>
                <td className="col-batch"><span className="badge-batch">{item.batch}</span></td>
                <td className="col-email">{item.email || '—'}</td>
                <td className="col-date">{formatDate(item.created_at)}</td>
                <td className="col-actions">
                  <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
                  <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ParticipantModal({ editingItem, formData, errors, submitting, onChange, onImageChange, onRemoveExisting, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Participant' : 'New Participant'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name <span className="required-star">*</span></label>
              <input type="text" value={formData.name} onChange={onChange('name')} required />
              {errors.name && <span className="error">{errors.name[0]}</span>}
            </div>
            <div className="form-group">
              <label>Participant ID <span className="required-star">*</span></label>
              <input type="text" value={formData.participant_id} onChange={onChange('participant_id')} required />
              {errors.participant_id && <span className="error">{errors.participant_id[0]}</span>}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Batch <span className="required-star">*</span></label>
              <input type="text" value={formData.batch} onChange={onChange('batch')} required />
              {errors.batch && <span className="error">{errors.batch[0]}</span>}
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={formData.email} onChange={onChange('email')} />
              {errors.email && <span className="error">{errors.email[0]}</span>}
            </div>
          </div>
          <div className="form-group">
            <ImageUploader
              label="Photo"
              value={formData.image}
              onChange={onImageChange}
              existingUrl={formData._existingUrl || null}
              onRemoveExisting={onRemoveExisting}
              error={errors.image?.[0]}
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
    <Shimmer className="skel-card-img" />
    <div className="skel-card-body">
      <Shimmer className="skel-line skel-title" />
      <div className="skel-line" style={{ width: '60%', height: '0.75rem' }} />
      <Shimmer className="skel-line skel-desc" style={{ width: '50%' }} />
      <div className="skel-card-actions">
        <Shimmer className="skel-btn" />
        <Shimmer className="skel-btn" />
      </div>
    </div>
  </div>
);

const CardSkeletonGrid = ({ count = 8 }) => (
  <div className="participant-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['thumb', 'name', 'id', 'batch', 'email', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-thumb" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-id" />
        <Shimmer className="skel-td-batch" />
        <Shimmer className="skel-td-email" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);