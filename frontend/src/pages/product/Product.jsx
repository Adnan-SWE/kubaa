import { useState, useCallback, useEffect } from 'react';
import { productApi } from '../../api/productApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import ImageUploader from '../../components/common/ImageUploader';
import { toast } from 'react-toastify';
import './Product.css';

const EMPTY_FORM = { name: '', description: '', image: null, remove_image: false };
const VIEW_KEY = 'product_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Product() {
  const {
    items: products,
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
  } = useCrud(productApi, {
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
      description: item.description,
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
      description: formData.description,
    };
    if (formData.image instanceof File) payload.image = formData.image;
    if (formData.remove_image) payload.remove_image = true;

    try {
      if (editingItem) {
        await productApi.update(editingItem.id, payload);
        toast.success('Product updated');
      } else {
        await productApi.create(payload);
        toast.success('Product created');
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
    <div className="product-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Products</h2>
          <p className="text-muted">Manage your product catalog.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ Add Product</button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name or description…"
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
            <div className="products-grid">
              {products.map(item => (
                <ProductCard
                  key={item.id}
                  item={item}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {products.length === 0 && (
                <div className="empty-state">📭 No products found. Add your first one!</div>
              )}
            </div>
          ) : (
            <ProductTable
              products={products}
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

      {/* Create/Edit Modal – fixed: no backdrop close */}
      {modalOpen && (
        <ProductModal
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

      {/* Delete confirmation – fixed: no backdrop close */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: '450px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-icon">🗑️</div>
              <div>
                <h3>Delete Product</h3>
                <p>This action cannot be undone.</p>
              </div>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{products.find(p => p.id === confirmDelete.id)?.name}</strong>? The image will also be permanently removed.</p>
            </div>
            <div className="modal-foot">
              <button className="btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn-danger" onClick={confirmDelete.onConfirm}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Card Component ----------
function ProductCard({ item, onEdit, onDelete }) {
  const imageSrc = item.image_url;
  return (
    <div className="product-card">
      <div className="product-image">
        {imageSrc ? (
          <img src={imageSrc} alt={item.name} loading="lazy" />
        ) : (
          <div className="product-image-placeholder">📦</div>
        )}
      </div>
      <div className="product-content">
        <h3 className="product-name" title={item.name}>{item.name}</h3>
        <div className="product-desc" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
      </div>
      <div className="product-card-footer">
        <span className="product-date">{formatDate(item.created_at)}</span>
        <div className="product-actions">
          <button className="btn-icon" onClick={() => onEdit(item)} title="Edit">✏️</button>
          <button className="btn-icon danger" onClick={() => onDelete(item.id)} title="Delete">🗑️</button>
        </div>
      </div>
    </div>
  );
}

// ---------- Table Component ----------
function ProductTable({ products, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (products.length === 0) {
    return <div className="empty-state">📭 No products found. Add your first one!</div>;
  }
  return (
    <div className="table-card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Image</th>
              <th className="sortable" onClick={() => onSort('name')}>Name <span className="sort-icon">{sortIcon('name')}</span></th>
              <th>Description</th>
              <th className="sortable" onClick={() => onSort('created_at')}>Created <span className="sort-icon">{sortIcon('created_at')}</span></th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(item => {
              const imageSrc = item.image_url;
              return (
                <tr key={item.id}>
                  <td>
                    <div className="td-img">
                      {imageSrc ? <img src={imageSrc} alt={item.name} /> : <span>📦</span>}
                    </div>
                  </td>
                  <td className="td-bold">{item.name}</td>
                  <td className="td-muted" dangerouslySetInnerHTML={{ __html: item.description?.substring(0, 100) || '—' }} />
                  <td className="td-muted">{formatDate(item.created_at)}</td>
                  <td className="td-actions">
                    <button className="btn-icon" onClick={() => onEdit(item)}>✏️</button>
                    <button className="btn-icon danger" onClick={() => onDelete(item.id)}>🗑️</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Modal Component (fixed: no backdrop close) ----------
function ProductModal({ editingItem, formData, errors, submitting, onChange, onImageChange, onRemoveExisting, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-head-icon">{editingItem ? '✏️' : '➕'}</div>
          <div>
            <h3>{editingItem ? 'Edit Product' : 'New Product'}</h3>
            <p>{editingItem ? 'Update product details' : 'Add a new product to the catalog'}</p>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={onSubmit} className="modal-form">
          <div className="modal-body">
            {errors.general && <div className="error-banner">{errors.general}</div>}

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  value={formData.name}
                  onChange={onChange('name')}
                  required
                />
                {errors.name && <p className="field-error">{errors.name[0]}</p>}
              </div>

              <div className="form-field">
                <label className="form-label">Description</label>
                <RichTextEditor
                  value={formData.description}
                  onChange={onChange('description')}
                  placeholder="Product description, features, etc…"
                  error={errors.description?.[0]}
                  minHeight="160px"
                />
              </div>

              <div className="form-field">
                <label className="form-label">Image *</label>
                <ImageUploader
                  required={!editingItem}
                  value={formData.image}
                  onChange={onImageChange}
                  existingUrl={formData._existingUrl || null}
                  onRemoveExisting={onRemoveExisting}
                  error={errors.image?.[0]}
                />
              </div>
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>Cancel</button>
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
  <div className="product-card">
    <div className="product-image"><Shimmer className="skel-card-img" /></div>
    <div className="product-content">
      <Shimmer className="skel-line skel-title" style={{ width: '70%' }} />
      <Shimmer className="skel-line" style={{ width: '90%' }} />
      <Shimmer className="skel-line" style={{ width: '50%' }} />
    </div>
    <div className="product-card-footer">
      <Shimmer style={{ width: '60px', height: '0.7rem' }} />
      <div className="product-actions">
        <Shimmer className="skel-btn" />
        <Shimmer className="skel-btn" />
      </div>
    </div>
  </div>
);

const CardSkeletonGrid = ({ count = 8 }) => (
  <div className="products-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="table-card">
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th colSpan="5"><Shimmer className="skel-th" /></th></tr></thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td><Shimmer className="skel-td-thumb" /></td>
              <td><Shimmer className="skel-td-title" /></td>
              <td><Shimmer className="skel-td-desc" /></td>
              <td><Shimmer className="skel-td-date" /></td>
              <td><div className="td-actions"><Shimmer className="skel-btn" /><Shimmer className="skel-btn" /></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);