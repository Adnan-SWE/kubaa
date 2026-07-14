import { useState, useCallback, useEffect } from 'react';
import { serviceApi } from '../../api/serviceApi';
import { sectorApi } from '../../api/sectorApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import ImageUploader from '../../components/common/ImageUploader';
import { toast } from 'react-toastify';
import './Services.css';

const EMPTY_FORM = { title: '', description: '', image: null, remove_image: false };
const VIEW_KEY = 'service_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Services() {
  const {
    items: services,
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
  } = useCrud(serviceApi, {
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
  const [sectors, setSectors] = useState([]);
  const [sectorsLoading, setSectorsLoading] = useState(false);

  // Load sectors for dropdown
  useEffect(() => {
    setSectorsLoading(true);
    sectorApi.getAll({ per_page: 100, page: 1, sort_field: 'name', sort_order: 'asc' })
      .then((res) => setSectors(res.data.data ?? []))
      .catch(() => toast.error('Failed to load sectors'))
      .finally(() => setSectorsLoading(false));
  }, []);

  const getSectorName = (id) => {
    const found = sectors.find((s) => String(s.id) === String(id));
    return found ? found.name : `Sector #${id}`;
  };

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
      title: String(item.title),
      description: item.description || '',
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
      title: formData.title,
      description: formData.description,
    };
    if (formData.image instanceof File) payload.image = formData.image;
    if (formData.remove_image) payload.remove_image = true;

    try {
      if (editingItem) {
        await serviceApi.update(editingItem.id, payload);
        toast.success('Service updated');
      } else {
        await serviceApi.create(payload);
        toast.success('Service created');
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
    <div className="services-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Services</h2>
          <p className="text-muted">Manage service offerings associated with working-area sectors.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Service</button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by description…"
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
            <div className="services-grid">
              {services.map(item => (
                <ServiceCard
                  key={item.id}
                  item={item}
                  sectorName={getSectorName(item.title)}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {services.length === 0 && (
                <div className="empty-state">📭 No services found. Add your first one!</div>
              )}
            </div>
          ) : (
            <ServiceTable
              services={services}
              sectorName={getSectorName}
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

      {/* ✅ Modal (create/edit) - fixed: removed onClick from overlay */}
      {modalOpen && (
        <ServiceModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          sectors={sectors}
          sectorsLoading={sectorsLoading}
          onChange={setField}
          onImageChange={(file) => setFormData(p => ({ ...p, image: file }))}
          onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* ✅ Delete confirmation - fixed: removed onClick from overlay */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Service</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this service? The image will also be permanently removed.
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

// ---------- Card Component ----------
function ServiceCard({ item, sectorName, onEdit, onDelete }) {
  const imageSrc = item.image_url;
  return (
    <article className="service-card">
      <div className="service-card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={sectorName} loading="lazy" />
        ) : (
          <div className="image-placeholder">⚙️</div>
        )}
      </div>
      <div className="service-card-body">
        <span className="service-sector-badge">🏢 {sectorName}</span>
        <h3>Service #{item.id}</h3>
        <div className="service-card-desc" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
        <div className="card-actions">
          <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
          <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
        </div>
      </div>
    </article>
  );
}

// ---------- Table Component ----------
function ServiceTable({ services, sectorName, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (services.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No services found. Add your first one!</div>;
  }
  return (
    <div className="service-table-wrap">
      <table className="service-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-title">Sector</th>
            <th className="col-desc sortable" onClick={() => onSort('description')}>
              Description <span className="sort-icon">{sortIcon('description')}</span>
            </th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Created <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {services.map(item => {
            const imageSrc = item.image_url;
            return (
              <tr key={item.id}>
                <td className="col-thumb">
                  {imageSrc ? (
                    <img src={imageSrc} alt={sectorName(item.title)} className="table-thumb" />
                  ) : (
                    <span className="table-thumb-placeholder">⚙️</span>
                  )}
                </td>
                <td className="col-title"><span className="table-title">{sectorName(item.title)}</span></td>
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

// ---------- Modal Component (FIXED) ----------
function ServiceModal({ editingItem, formData, errors, submitting, sectors, sectorsLoading, onChange, onImageChange, onRemoveExisting, onSubmit, onClose }) {
  // ✅ Fixed: use useEffect instead of useState for ESC key handler
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    // ✅ Removed onClick={onClose} from overlay → backdrop click does nothing
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Service' : 'New Service'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Sector <span className="required-star">*</span></label>
            <select
              value={formData.title}
              onChange={onChange('title')}
              required
              disabled={sectorsLoading}
            >
              <option value="">
                {sectorsLoading ? 'Loading sectors…' : '— Select a sector —'}
              </option>
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {errors.title && <span className="error">{errors.title[0]}</span>}
          </div>

          <div className="form-group">
            <label>Description</label>
            <RichTextEditor
              value={formData.description}
              onChange={onChange('description')}
              placeholder="Describe what this service offers…"
              error={errors.description?.[0]}
              minHeight="140px"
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
            <button type="submit" className="btn-primary" disabled={submitting || sectorsLoading}>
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
      <Shimmer className="skel-line" style={{ width: '40%', height: '0.75rem' }} />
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
  <div className="services-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['thumb', 'sector', 'description', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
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