import { useState, useCallback, useEffect, useRef } from 'react';
import { projectApi } from '../../api/projectApi';
import { yearApi } from '../../api/yearApi';
import { projectSectorApi } from '../../api/projectSectorApi';
import { projectStatusApi } from '../../api/projectStatusApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import ImageUploader from '../../components/common/ImageUploader';
import { toast } from 'react-toastify';
import './Project.css';

const EMPTY_FORM = {
  name: '',
  projectyear_id: '',
  projectstatus_id: '',
  projectsector_id: [],
  description: '',
  funded_by: '',
  client: '',
  client_type: '',
  image: null,
  remove_image: false,
};
const VIEW_KEY = 'project_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function getStatusBadgeClass(status = '') {
  const s = status.toLowerCase();
  if (s.includes('ongoing')) return 'badge badge-ongoing';
  if (s.includes('complete')) return 'badge badge-complete';
  if (s.includes('pending')) return 'badge badge-pending';
  if (s.includes('cancel')) return 'badge badge-cancel';
  return 'badge badge-default';
}

export default function Project() {
  const {
    items: projects,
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
  } = useCrud(projectApi, {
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

  // Relationship data
  const [years, setYears] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loadingRefs, setLoadingRefs] = useState(false);

  const fetchReferenceData = useCallback(async () => {
    setLoadingRefs(true);
    try {
      const [yRes, sRes, stRes] = await Promise.all([
        yearApi.getAll({ per_page: 100, sort_field: 'year', sort_order: 'desc' }),
        projectSectorApi.getAll({ per_page: 100, sort_field: 'name', sort_order: 'asc' }),
        projectStatusApi.getAll({ per_page: 100, sort_field: 'status', sort_order: 'asc' }),
      ]);
      setYears(yRes.data.data ?? []);
      setSectors(sRes.data.data ?? []);
      setStatuses(stRes.data.data ?? []);
    } catch {
      toast.error('Failed to load reference data');
    } finally {
      setLoadingRefs(false);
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
    await fetchReferenceData();
  };

  const handleOpenEdit = async (item) => {
    setFormData({
      name: item.name || '',
      projectyear_id: item.projectyear_id || '',
      projectstatus_id: item.projectstatus_id || '',
      projectsector_id: Array.isArray(item.projectsector_id) ? item.projectsector_id : [],
      description: item.description || '',
      funded_by: item.funded_by || '',
      client: item.client || '',
      client_type: item.client_type || '',
      image: null,
      remove_image: false,
      _existingUrl: item.image_url,
    });
    setErrors({});
    openEditModal(item);
    await fetchReferenceData();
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
      projectyear_id: formData.projectyear_id,
      projectstatus_id: formData.projectstatus_id,
      projectsector_id: formData.projectsector_id,
      description: formData.description,
      funded_by: formData.funded_by,
      client: formData.client,
      client_type: formData.client_type,
    };
    if (formData.image instanceof File) payload.image = formData.image;
    if (formData.remove_image) payload.remove_image = true;

    try {
      if (editingItem) {
        await projectApi.update(editingItem.id, payload);
        toast.success('Project updated');
      } else {
        await projectApi.create(payload);
        toast.success('Project created');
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

  const getSectorNames = (sectorIds) => {
    if (!Array.isArray(sectorIds)) return [];
    return sectorIds.map(id => {
      const found = sectors.find(s => String(s.id) === String(id));
      return found ? found.name : id;
    });
  };

  return (
    <div className="project-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Projects</h2>
          <p className="text-muted">Manage all projects with year, sector, and status classification.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Project</button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, client, or funder…"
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
            <div className="project-grid">
              {projects.map(item => (
                <ProjectCard
                  key={item.id}
                  item={item}
                  years={years}
                  statuses={statuses}
                  sectors={sectors}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {projects.length === 0 && (
                <div className="empty-state">📭 No projects found. Add your first one!</div>
              )}
            </div>
          ) : (
            <ProjectTable
              projects={projects}
              years={years}
              statuses={statuses}
              sectors={sectors}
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

      {/* Modal - FIXED: no onClick on overlay */}
      {modalOpen && (
        <ProjectModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          years={years}
          sectors={sectors}
          statuses={statuses}
          loadingRefs={loadingRefs}
          onChange={setField}
          onImageChange={(file) => setFormData(p => ({ ...p, image: file }))}
          onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* Delete confirmation - FIXED: no onClick on overlay */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Project</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this project? The image will also be permanently removed.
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
function ProjectCard({ item, years, statuses, sectors, onEdit, onDelete }) {
  const imageSrc = item.image_url;
  const yearLabel = years.find(y => y.id === item.projectyear_id)?.year || '—';
  const statusObj = statuses.find(s => s.id === item.projectstatus_id);
  const statusLabel = statusObj?.status || '—';
  const sectorNames = Array.isArray(item.projectsector_id)
    ? item.projectsector_id.map(id => sectors.find(s => String(s.id) === String(id))?.name || id)
    : [];

  return (
    <article className="project-card">
      <div className="project-card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={item.name} loading="lazy" />
        ) : (
          <div className="image-placeholder">📁</div>
        )}
      </div>
      <div className="project-card-body">
        <h3 title={item.name}>{item.name}</h3>
        <div className="project-meta">
          <span className="badge badge-year">{yearLabel}</span>
          <span className={getStatusBadgeClass(statusLabel)}>{statusLabel}</span>
        </div>
        {sectorNames.length > 0 && (
          <div className="project-sectors">
            {sectorNames.slice(0, 2).map((s, i) => (
              <span key={i} className="tag">{s}</span>
            ))}
            {sectorNames.length > 2 && <span className="tag">+{sectorNames.length - 2}</span>}
          </div>
        )}
        <div className="project-card-desc" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
        <div className="card-actions">
          <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
          <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
        </div>
      </div>
    </article>
  );
}

// ---------- Table Component ----------
function ProjectTable({ projects, years, statuses, sectors, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (projects.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No projects found. Add your first one!</div>;
  }
  return (
    <div className="project-table-wrap">
      <table className="project-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-title sortable" onClick={() => onSort('name')}>
              Name <span className="sort-icon">{sortIcon('name')}</span>
            </th>
            <th className="col-year">Year</th>
            <th className="col-sectors">Sectors</th>
            <th className="col-status">Status</th>
            <th className="col-client">Client</th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Created <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {projects.map(item => {
            const imageSrc = item.image_url;
            const yearLabel = years.find(y => y.id === item.projectyear_id)?.year || '—';
            const statusObj = statuses.find(s => s.id === item.projectstatus_id);
            const statusLabel = statusObj?.status || '—';
            const sectorNames = Array.isArray(item.projectsector_id)
              ? item.projectsector_id.map(id => sectors.find(s => String(s.id) === String(id))?.name || id)
              : [];

            return (
              <tr key={item.id}>
                <td className="col-thumb">
                  {imageSrc ? (
                    <img src={imageSrc} alt={item.name} className="table-thumb" />
                  ) : (
                    <span className="table-thumb-placeholder">📁</span>
                  )}
                </td>
                <td className="col-title"><span className="table-title">{item.name}</span></td>
                <td className="col-year"><span className="badge badge-year">{yearLabel}</span></td>
                <td className="col-sectors">
                  <div className="tags">
                    {sectorNames.slice(0, 2).map((s, i) => (
                      <span key={i} className="tag">{s}</span>
                    ))}
                    {sectorNames.length > 2 && <span className="tag">+{sectorNames.length - 2}</span>}
                  </div>
                </td>
                <td className="col-status">
                  <span className={getStatusBadgeClass(statusLabel)}>{statusLabel}</span>
                </td>
                <td className="col-client">{item.client || '—'}</td>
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

// ---------- Modal Component (FIXED: removed overlay onClick, kept ESC) ----------
function ProjectModal({ editingItem, formData, errors, submitting, years, sectors, statuses, loadingRefs, onChange, onImageChange, onRemoveExisting, onSubmit, onClose }) {
  // ESC key handler
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Multi-select state
  const [isSectorDropdownOpen, setIsSectorDropdownOpen] = useState(false);
  const [sectorSearch, setSectorSearch] = useState('');
  const sectorDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sectorDropdownRef.current && !sectorDropdownRef.current.contains(e.target)) {
        setIsSectorDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    // ✅ Removed onClick={onClose} from overlay
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Project' : 'New Project'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>Project Name <span className="required-star">*</span></label>
            <input type="text" value={formData.name} onChange={onChange('name')} required />
            {errors.name && <span className="error">{errors.name[0]}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Year <span className="required-star">*</span></label>
              <select value={formData.projectyear_id} onChange={onChange('projectyear_id')} required disabled={loadingRefs}>
                <option value="">— Select Year —</option>
                {years.map(y => <option key={y.id} value={y.id}>{y.year}</option>)}
              </select>
              {errors.projectyear_id && <span className="error">{errors.projectyear_id[0]}</span>}
            </div>

            <div className="form-group">
              <label>Status <span className="required-star">*</span></label>
              <select value={formData.projectstatus_id} onChange={onChange('projectstatus_id')} required disabled={loadingRefs}>
                <option value="">— Select Status —</option>
                {statuses.map(s => <option key={s.id} value={s.id}>{s.status}</option>)}
              </select>
              {errors.projectstatus_id && <span className="error">{errors.projectstatus_id[0]}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Sectors</label>
            <div className="multi-select-inline" ref={sectorDropdownRef}>
              <div 
                className="multi-select-input-inline" 
                onClick={() => setIsSectorDropdownOpen(!isSectorDropdownOpen)}
              >
                <div className="multi-select-tags-inline">
                  {formData.projectsector_id.length === 0 && (
                    <span className="multi-select-placeholder-inline">Select sectors...</span>
                  )}
                  {formData.projectsector_id.map(id => {
                    const sector = sectors.find(s => String(s.id) === String(id));
                    return sector ? (
                      <span key={id} className="multi-select-tag-inline">
                        {sector.name}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const newValue = formData.projectsector_id.filter(i => i !== id);
                            onChange('projectsector_id')(newValue);
                          }}
                        >×</button>
                      </span>
                    ) : null;
                  })}
                </div>
                <span className="multi-select-arrow-inline">▼</span>
              </div>

              {isSectorDropdownOpen && !loadingRefs && (
                <div className="multi-select-dropdown-inline">
                  <div className="multi-select-search-inline">
                    <input
                      type="text"
                      placeholder="Search..."
                      value={sectorSearch}
                      onChange={(e) => setSectorSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="multi-select-options-inline">
                    {sectors
                      .filter(s => s.name.toLowerCase().includes(sectorSearch.toLowerCase()))
                      .map(s => {
                        const idStr = String(s.id);
                        const isSelected = formData.projectsector_id.includes(idStr);
                        return (
                          <div
                            key={s.id}
                            className={`multi-select-option-inline ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              const newValue = isSelected
                                ? formData.projectsector_id.filter(i => i !== idStr)
                                : [...formData.projectsector_id, idStr];
                              onChange('projectsector_id')(newValue);
                            }}
                          >
                            <span className="multi-select-checkbox-inline">
                              {isSelected ? '✓' : '□'}
                            </span>
                            <span>{s.name}</span>
                          </div>
                        );
                      })}
                    {sectors.filter(s => s.name.toLowerCase().includes(sectorSearch.toLowerCase())).length === 0 && (
                      <div className="multi-select-no-options-inline">No sectors found</div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {errors.projectsector_id && <span className="error">{errors.projectsector_id[0]}</span>}
          </div>

          <div className="form-group">
            <label>Description</label>
            <RichTextEditor
              value={formData.description}
              onChange={onChange('description')}
              placeholder="Brief overview of this project…"
              error={errors.description?.[0]}
              minHeight="140px"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Funded By <span className="required-star">*</span></label>
              <input type="text" value={formData.funded_by} onChange={onChange('funded_by')} required />
              {errors.funded_by && <span className="error">{errors.funded_by[0]}</span>}
            </div>

            <div className="form-group">
              <label>Client <span className="required-star">*</span></label>
              <input type="text" value={formData.client} onChange={onChange('client')} required />
              {errors.client && <span className="error">{errors.client[0]}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Client Type</label>
            <input type="text" value={formData.client_type} onChange={onChange('client_type')} />
            {errors.client_type && <span className="error">{errors.client_type[0]}</span>}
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
            <button type="submit" className="btn-primary" disabled={submitting || loadingRefs}>
              {submitting ? <><span className="btn-spinner" /> Saving…</> : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------- Skeletons (unchanged) ----------
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

const CardSkeleton = () => (
  <div className="skel-card">
    <Shimmer className="skel-card-img" />
    <div className="skel-card-body">
      <Shimmer className="skel-line skel-title" />
      <div className="skel-line" style={{ width: '60%', height: '0.75rem' }} />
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
  <div className="project-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['thumb', 'name', 'year', 'sectors', 'status', 'client', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-thumb" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-year" />
        <Shimmer className="skel-td-sectors" />
        <Shimmer className="skel-td-status" />
        <Shimmer className="skel-td-client" />
        <Shimmer className="skel-td-date" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);