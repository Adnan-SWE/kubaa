import { useState, useCallback, useEffect } from 'react';
import { messageApi } from '../../api/messageApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import ImageUploader from '../../components/common/ImageUploader';
import { toast } from 'react-toastify';
import './Messages.css';

const EMPTY_FORM = { name: '', faculty: '', institute: '', message: '', image: null, remove_image: false, is_featured: false };
const VIEW_KEY = 'messages_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Messages() {
  const {
    items: messageList,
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
  } = useCrud(messageApi, {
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
      name: item.name,
      faculty: item.faculty || '',
      institute: item.institute || '',
      message: item.message || '',
      image: null,
      remove_image: false,
      is_featured: !!item.is_featured,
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
      faculty: formData.faculty,
      institute: formData.institute,
      message: formData.message,
      is_featured: !!formData.is_featured,
    };
    if (formData.image instanceof File) payload.image = formData.image;
    if (formData.remove_image) payload.remove_image = true;

    try {
      if (editingItem) {
        await messageApi.update(editingItem.id, payload);
        toast.success('Message updated');
      } else {
        await messageApi.create(payload);
        toast.success('Message created');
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
    <div className="message-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Messages</h2>
          <p className="text-muted">Manage leadership and alumni messages.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Message</button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, faculty, or institute…"
            onChange={(e) => setParams(prev => ({ ...prev, search: e.target.value, page: 1 }))}
          />
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading && (
        view === 'card' ? <CardSkeletonGrid count={8} /> : <TableSkeleton rows={6} />
      )}

      {/* Content */}
      {!loading && (
        <>
          {view === 'card' ? (
            <div className="message-grid">
              {messageList.map(item => (
                <MessageCard key={item.id} item={item} onEdit={handleOpenEdit} onDelete={handleDelete} />
              ))}
              {messageList.length === 0 && (
                <div className="empty-state">📭 No messages found. Add your first one!</div>
              )}
            </div>
          ) : (
            <MessageTable
              messageList={messageList}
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

      {/* Modal (create/edit) */}
      {modalOpen && (
        <MessageModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onImageChange={(file) => setFormData(p => ({ ...p, image: file }))}
          onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
          onFeaturedChange={(checked) => setFormData(p => ({ ...p, is_featured: checked }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Message</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this message? The image will also be permanently removed.
              </p>
              <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
                <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
                <button
                  type="button"
                  className="btn-primary delete-confirm-btn"
                  onClick={confirmDelete.onConfirm}
                  style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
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

// ---------- Card Component ----------
function MessageCard({ item, onEdit, onDelete }) {
  const imageSrc = item.image_url;
  return (
    <article className={`message-card${item.is_featured ? ' is-featured' : ''}`}>
      <div className="message-card-image">
        {item.is_featured && <span className="featured-badge">★ Featured</span>}
        {imageSrc ? (
          <img src={imageSrc} alt={item.name} loading="lazy" />
        ) : (
          <div className="image-placeholder">🗨️</div>
        )}
      </div>
      <div className="message-card-body">
        <p className="message-card-meta"><strong>{item.faculty}</strong></p>
        <h3 title={item.name}>{item.name}</h3>
        <p className="message-card-meta">{item.institute}</p>
        <div className="message-card-desc">{item.message || '—'}</div>
        <div className="card-actions">
          <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
          <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
        </div>
      </div>
    </article>
  );
}

// ---------- Table Component ----------
function MessageTable({ messageList, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (messageList.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No messages found. Add your first one!</div>;
  }
  return (
    <div className="message-table-wrap">
      <table className="message-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-title sortable" onClick={() => onSort('name')}>
              Name <span className="sort-icon">{sortIcon('name')}</span>
            </th>
            <th className="col-desc">Faculty / Institute</th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Date <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {messageList.map(item => {
            const imageSrc = item.image_url;
            return (
              <tr key={item.id}>
                <td className="col-thumb">
                  {imageSrc ? (
                    <img src={imageSrc} alt={item.name} className="table-thumb" />
                  ) : (
                    <span className="table-thumb-placeholder">🗨️</span>
                  )}
                </td>
                <td className="col-title">
                  <span className="table-title">{item.name}</span>
                  {item.is_featured && <span className="table-featured-badge">★ Featured</span>}
                </td>
                <td className="col-desc">
                  <span className="table-title">{item.faculty}</span>
                  <span className="table-meta-sub">{item.institute}</span>
                </td>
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

// ---------- Modal Component ----------
function MessageModal({ editingItem, formData, errors, submitting, onChange, onImageChange, onRemoveExisting, onFeaturedChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Message' : 'New Message'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Name <span className="required-star">*</span></label>
            <input type="text" value={formData.name} onChange={onChange('name')} required />
            {errors.name && <span className="error">{errors.name[0]}</span>}
          </div>

          <div className="form-group">
            <label>Faculty / Designation <span className="required-star">*</span></label>
            <input type="text" value={formData.faculty} onChange={onChange('faculty')} required />
            {errors.faculty && <span className="error">{errors.faculty[0]}</span>}
          </div>

          <div className="form-group">
            <label>Institute <span className="required-star">*</span></label>
            <input type="text" value={formData.institute} onChange={onChange('institute')} required />
            {errors.institute && <span className="error">{errors.institute[0]}</span>}
          </div>

          <div className="form-group">
            <label>Message <span className="required-star">*</span></label>
            <textarea
              rows={6}
              value={formData.message}
              onChange={onChange('message')}
              placeholder="Write the full message here…"
              required
            />
            {errors.message && <span className="error">{errors.message[0]}</span>}
          </div>

          <div className="form-group">
            <ImageUploader
              label="Image"
              required={!editingItem}
              value={formData.image}
              onChange={onImageChange}
              existingUrl={formData._existingUrl || null}
              onRemoveExisting={onRemoveExisting}
              error={errors.image?.[0]}
            />
          </div>

          <div className="featured-toggle-group">
            <label className="featured-toggle-switch">
              <input
                type="checkbox"
                checked={!!formData.is_featured}
                onChange={(e) => onFeaturedChange(e.target.checked)}
              />
              <span className="featured-toggle-slider" />
            </label>
            <div className="featured-toggle-text">
              <strong>Featured Message</strong>
              <span>
                Only one message can be featured at a time. Turning this on will
                automatically remove the featured status from the current message.
              </span>
            </div>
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

// ---------- Skeletons ----------
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

const CardSkeleton = () => (
  <div className="skel-card">
    <Shimmer className="skel-card-img" />
    <div className="skel-card-body">
      <Shimmer className="skel-line skel-title" />
      <Shimmer className="skel-line skel-desc" />
      <Shimmer className="skel-line skel-desc skel-desc-short" />
      <div className="skel-card-actions">
        <Shimmer className="skel-btn" />
        <Shimmer className="skel-btn" />
      </div>
    </div>
  </div>
);

const CardSkeletonGrid = ({ count = 8 }) => (
  <div className="message-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['thumb', 'title', 'description', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-thumb" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-desc" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);