import { useState, useCallback, useEffect } from 'react';
import { newsApi } from '../../api/newsApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import ImageUploader from '../../components/common/ImageUploader';
import { toast } from 'react-toastify';
import './News.css';

const EMPTY_FORM = { title: '', description: '', image: null, remove_image: false, created_at: '' };
const VIEW_KEY = 'news_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

// Extract YYYY-MM-DD for the date input (handles ISO datetime strings too)
const toInputDate = (dateStr) => (dateStr ? String(dateStr).substring(0, 10) : '');

export default function News() {
  const {
    items: newsList,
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
  } = useCrud(newsApi, {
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
      title: item.title,
      description: item.description || '',
      image: null,
      remove_image: false,
      created_at: toInputDate(item.created_at),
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
      title: formData.title,
      description: formData.description,
      created_at: formData.created_at,
    };
    if (formData.image instanceof File) payload.image = formData.image;
    if (formData.remove_image) payload.remove_image = true;

    try {
      if (editingItem) {
        await newsApi.update(editingItem.id, payload);
        toast.success('News updated');
      } else {
        await newsApi.create(payload);
        toast.success('News created');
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
    <div className="news-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>News</h2>
          <p className="text-muted">Manage news articles and announcements.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Article</button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by title or description…"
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
            <div className="news-grid">
              {newsList.map(item => (
                <NewsCard key={item.id} item={item} onEdit={handleOpenEdit} onDelete={handleDelete} />
              ))}
              {newsList.length === 0 && (
                <div className="empty-state">📭 No news articles found. Add your first one!</div>
              )}
            </div>
          ) : (
            <NewsTable
              newsList={newsList}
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
        <NewsModal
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

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete News Article</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this article? The image will also be permanently removed.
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
function NewsCard({ item, onEdit, onDelete }) {
  const imageSrc = item.image_url;
  return (
    <article className="news-card">
      <div className="news-card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={item.title} loading="lazy" />
        ) : (
          <div className="image-placeholder">📰</div>
        )}
      </div>
      <div className="news-card-body">
        <p className="news-card-date">📅 {formatDate(item.created_at)}</p>
        <h3 title={item.title}>{item.title}</h3>
        <div className="news-card-desc" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
        <div className="card-actions">
          <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
          <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
        </div>
      </div>
    </article>
  );
}

// ---------- Table Component ----------
function NewsTable({ newsList, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (newsList.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No news articles found. Add your first one!</div>;
  }
  return (
    <div className="news-table-wrap">
      <table className="news-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-title sortable" onClick={() => onSort('title')}>
              Title <span className="sort-icon">{sortIcon('title')}</span>
            </th>
            <th className="col-desc">Description</th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Date <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {newsList.map(item => {
            const imageSrc = item.image_url;
            return (
              <tr key={item.id}>
                <td className="col-thumb">
                  {imageSrc ? (
                    <img src={imageSrc} alt={item.title} className="table-thumb" />
                  ) : (
                    <span className="table-thumb-placeholder">📰</span>
                  )}
                </td>
                <td className="col-title"><span className="table-title">{item.title}</span></td>
                <td className="col-desc">
                  <div className="table-desc" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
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
function NewsModal({ editingItem, formData, errors, submitting, onChange, onImageChange, onRemoveExisting, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Article' : 'New Article'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Title <span className="required-star">*</span></label>
            <input type="text" value={formData.title} onChange={onChange('title')} required />
            {errors.title && <span className="error">{errors.title[0]}</span>}
          </div>

          <div className="form-group">
            <label>Date <span className="required-star">*</span></label>
            <input
              type="date"
              value={formData.created_at}
              onChange={onChange('created_at')}
              required
            />
            {errors.created_at && <span className="error">{errors.created_at[0]}</span>}
          </div>

          <div className="form-group">
            <label>Description</label>
            <RichTextEditor
              value={formData.description}
              onChange={onChange('description')}
              placeholder="Write the full news content here…"
              error={errors.description?.[0]}
              minHeight="200px"
            />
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
  <div className="news-grid">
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