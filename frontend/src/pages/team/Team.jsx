import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { teamApi } from '../../api/teamApi';
import { categoryApi } from '../../api/teamCategoryApi';
import { usePermission } from '../../hooks/usePermission';
import Pagination from '../../components/common/Pagination';
import ImageUploader from '../../components/common/ImageUploader';
import './Team.css';

// Default avatar fallback
const DEFAULT_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23e2e8f0'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23a0aec0'/%3E%3Cellipse cx='50' cy='82' rx='28' ry='18' fill='%23a0aec0'/%3E%3C/svg%3E";

function getMemberImage(imageUrl) {
  return imageUrl || DEFAULT_AVATAR;
}

const EMPTY_FORM = {
  category_id: '',
  name: '',
  designation: '',
  experience: '',
  image: null,
  remove_image: false,
  order: 0,
};

const GRAD_CYCLE = ['gradient-1', 'gradient-2', 'gradient-3', 'gradient-4', 'gradient-5', 'gradient-6', 'gradient-7', 'gradient-8'];

function getGradient(id) {
  return GRAD_CYCLE[(id - 1) % GRAD_CYCLE.length];
}

const VIEW_KEY = 'team-view-mode';

export default function Team() {
  const { can } = usePermission();

  const [members, setMembers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [page, setPage] = useState(1);

  const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_KEY) || 'grid');

  const [modal, setModal] = useState(null); // 'create' | 'edit' | 'view'
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [confirm, setConfirm] = useState(null);

  // ─── ESC key handler: close any open modal ────────────────────────────────
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (modal) closeModal();
        if (confirm) setConfirm(null);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [modal, confirm]);

  // ─── Data loading ─────────────────────────────────────────────────────────
  const loadMembers = useCallback(async (p = page, s = search, c = catFilter) => {
    setLoading(true);
    try {
      const params = {
        page: p,
        per_page: 12,
        search: s || undefined,
        category_id: c || undefined,
      };
      const res = await teamApi.getAll(params);
      setMembers(res.data?.data ?? []);
      setMeta({
        current_page: res.data?.current_page,
        last_page: res.data?.last_page,
        per_page: res.data?.per_page,
        total: res.data?.total,
      });
    } catch {
      toast.error('Failed to load team members');
    } finally {
      setLoading(false);
    }
  }, [page, search, catFilter]);

  const loadCategories = async () => {
    try {
      const res = await categoryApi.getAll({ per_page: 100 });
      setCategories(res.data?.data ?? []);
    } catch {}
  };

  useEffect(() => {
    loadMembers();
    loadCategories();
  }, []);

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, viewMode);
  }, [viewMode]);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    loadMembers(1, val, catFilter);
  };

  const handleCatFilter = (e) => {
    const val = e.target.value;
    setCatFilter(val);
    setPage(1);
    loadMembers(1, search, val);
  };

  const clearFilters = () => {
    setSearch('');
    setCatFilter('');
    setPage(1);
    loadMembers(1, '', '');
  };

  const handlePageChange = (p) => {
    setPage(p);
    loadMembers(p);
  };

  // ─── Modal handlers ───────────────────────────────────────────────────────
  const openCreate = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    setEditing(null);
    setModal('create');
  };

  const openEdit = (member) => {
    setFormData({
      category_id: member.category_id ?? member.category?.id ?? '',
      name: member.name,
      designation: member.designation,
      experience: member.experience ?? '',
      image: null,
      remove_image: false,
      order: member.order ?? 0,
      _existingUrl: member.image_url,
    });
    setErrors({});
    setEditing(member);
    setModal('edit');
  };

  const openView = (member) => {
    setEditing(member);
    setModal('view');
  };

  const closeModal = () => {
    setModal(null);
    setEditing(null);
    setFormData(EMPTY_FORM);
    setErrors({});
  };

  const setField = (field) => (valueOrEvent) => {
    const value = valueOrEvent?.target ? valueOrEvent.target.value : valueOrEvent;
    setFormData((p) => ({ ...p, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrors({});

    try {
      if (editing) {
        await teamApi.update(editing.id, {
          category_id:  formData.category_id,
          name:         formData.name,
          designation:  formData.designation,
          experience:   formData.experience,
          order:        formData.order !== '' ? Number(formData.order) : 0,
          remove_image: formData.remove_image ? true : undefined,
        });
        if (formData.image instanceof File) {
          await teamApi.uploadImage(editing.id, formData.image);
        }
        toast.success(`${formData.name} has been updated`);
      } else {
        const payload = {
          category_id:  formData.category_id,
          name:         formData.name,
          designation:  formData.designation,
          experience:   formData.experience,
          order:        formData.order !== '' ? Number(formData.order) : 0,
        };
        if (formData.image instanceof File) payload.image = formData.image;
        await teamApi.create(payload);
        toast.success(`${formData.name} has been added to the team`);
      }
      closeModal();
      loadMembers();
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

  const askDelete = (member) => {
    setConfirm({
      title: 'Remove Team Member',
      message: `Are you sure you want to remove "${member.name}" from the team? This action cannot be undone.`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          await teamApi.delete(member.id);
          toast.success(`${member.name} has been removed`);
          setConfirm(null);
          loadMembers();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Failed to remove member');
        }
      },
    });
  };

  const totalMembers = meta?.total ?? members.length;
  const totalCategories = categories.length;

  // ─── Skeleton components ──────────────────────────────────────────────────
  const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

  const CardSkeleton = () => (
    <div className="team-card skel-card">
      <div className="skel-card-top-bar" style={{ height: '6px' }} />
      <div className="avatar-wrapper">
        <Shimmer className="skel-avatar" style={{ width: '60px', height: '60px', borderRadius: '50%' }} />
      </div>
      <div className="card-content">
        <Shimmer className="skel-line" style={{ width: '70%', marginBottom: '8px' }} />
        <Shimmer className="skel-line" style={{ width: '50%', marginBottom: '8px' }} />
        <Shimmer className="skel-line" style={{ width: '40%' }} />
        <div className="contact-actions" style={{ marginTop: '12px' }}>
          <Shimmer className="skel-btn" />
          <Shimmer className="skel-btn" />
        </div>
      </div>
    </div>
  );

  const TableSkeleton = ({ rows = 6 }) => (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th>#</th><th>Member</th><th>Category</th><th>Order</th><th>Experience</th><th>Actions</th></tr></thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td><Shimmer className="skel-line" style={{ width: '30px' }} /></td>
              <td><div className="user-cell"><Shimmer className="skel-avatar" style={{ width: '36px', height: '36px', borderRadius: '50%' }} /><Shimmer className="skel-line" style={{ width: '100px' }} /></div></td>
              <td><Shimmer className="skel-line" style={{ width: '80px' }} /></td>
              <td><Shimmer className="skel-line" style={{ width: '40px' }} /></td>
              <td><Shimmer className="skel-line" style={{ width: '60px' }} /></td>
              <td><div className="action-buttons"><Shimmer className="skel-btn" /><Shimmer className="skel-btn" /></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // ─── Render card ──────────────────────────────────────────────────────────
  const renderCard = (member) => {
    const imgSrc = getMemberImage(member.image_url);
    const isReal = !!member.image_url;

    return (
      <div key={member.id} className="team-card">
        <div className={`card-top-bar ${getGradient(member.id)}`} />
        <div className="avatar-wrapper">
          <img
            src={imgSrc}
            alt={member.name}
            className="avatar"
            style={{ objectFit: isReal ? 'cover' : 'contain', cursor: 'pointer' }}
            onClick={() => openView(member)}
            onError={(e) => { e.currentTarget.src = DEFAULT_AVATAR; e.currentTarget.style.objectFit = 'contain'; }}
          />
        </div>
        <div className="card-content">
          <h3 className="member-name">{member.name}</h3>
          <div className="member-role-row">
            <span className="badge badge-role">{member.designation}</span>
          </div>
          {member.category && <p className="member-email">{member.category.name}</p>}
          {member.experience && (
            <div className="card-experience">
              <div className="card-experience-inner" dangerouslySetInnerHTML={{ __html: member.experience }} />
            </div>
          )}
          <div className="contact-actions">
            {can('team.edit') && (
              <button className="icon-btn" title="Edit member" onClick={() => openEdit(member)}>✏️</button>
            )}
            {can('team.delete') && (
              <button className="icon-btn icon-btn--danger" title="Remove member" onClick={() => askDelete(member)}>🗑️</button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ─── Render table row ─────────────────────────────────────────────────────
  const renderRow = (member, idx) => {
    const imgSrc = getMemberImage(member.image_url);
    const isReal = !!member.image_url;

    return (
      <tr key={member.id}>
        <td className="serial">{(meta?.current_page - 1) * 12 + idx + 1}</td>
        <td>
          <div className="user-cell">
            <img
              src={imgSrc}
              alt={member.name}
              className="avatar avatar--sm"
              style={{ objectFit: isReal ? 'cover' : 'contain' }}
              onError={(e) => { e.currentTarget.src = DEFAULT_AVATAR; e.currentTarget.style.objectFit = 'contain'; }}
            />
            <div>
              <div className="user-name">{member.name}</div>
              <div className="user-email-sub">{member.designation}</div>
            </div>
          </div>
        </td>
        <td>{member.category?.name ?? '—'}</td>
        <td className="order-cell">{member.order ?? 0}</td>
        <td>
          <div
            className="table-experience"
            dangerouslySetInnerHTML={{
              __html: member.experience
                ? member.experience.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
                : '—'
            }}
          />
        </td>
        <td className="actions-cell">
          <div className="action-buttons">
            <button className="btn btn-ghost btn-sm" onClick={() => openView(member)}>👁</button>
            {can('team.edit') && <button className="btn btn-outline btn-sm" onClick={() => openEdit(member)}>Edit</button>}
            {can('team.delete') && <button className="btn btn-danger btn-sm" onClick={() => askDelete(member)}>Remove</button>}
          </div>
        </td>
      </tr>
    );
  };

  // ─── Form modal (create/edit) – no overlay onClick ─────────────────
  const renderFormModal = () => (
    <div className="modal-overlay">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-head-icon">{editing ? '✏️' : '➕'}</div>
          <div>
            <h3>{editing ? 'Edit Team Member' : 'Add Team Member'}</h3>
            <p>{editing ? 'Update member details' : 'Add a new member to the team'}</p>
          </div>
          <button className="modal-close" onClick={closeModal}>×</button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="modal-form">
          <div className="modal-body">
            {errors.general && <div className="error-banner">{errors.general}</div>}

            <div className="form-row">
              <div className="form-group">
                <label>Full Name <span className="required-star">*</span></label>
                <input type="text" value={formData.name} onChange={setField('name')} required />
                {errors.name && <span className="error">{errors.name[0]}</span>}
              </div>
              <div className="form-group">
                <label>Designation <span className="required-star">*</span></label>
                <input type="text" value={formData.designation} onChange={setField('designation')} required />
                {errors.designation && <span className="error">{errors.designation[0]}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category <span className="required-star">*</span></label>
                <select value={formData.category_id} onChange={setField('category_id')} required>
                  <option value="">— Select Category —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {errors.category_id && <span className="error">{errors.category_id[0]}</span>}
              </div>
              <div className="form-group">
                <label>Order</label>
                <input type="number" min="0" value={formData.order} onChange={setField('order')} placeholder="Enter display order" />
                {errors.order && <span className="error">{errors.order[0]}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Experience / Bio</label>
              <textarea
                value={formData.experience}
                onChange={setField('experience')}
                placeholder="Describe this member's experience, background, or bio…"
                rows={5}
                style={{ resize: 'vertical', minHeight: '140px' }}
              />
              {errors.experience && <span className="error">{errors.experience[0]}</span>}
            </div>

            <div className="form-group">
              <ImageUploader
                label="Profile Image (optional)"
                required={false}
                value={formData.image}
                onChange={(file) => setFormData(p => ({ ...p, image: file }))}
                existingUrl={formData._existingUrl || null}
                onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
                error={errors.image?.[0]}
              />
            </div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn-outline" onClick={closeModal} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? <><span className="btn-spinner" /> Saving…</> : (editing ? 'Save Changes' : 'Add Member')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // ─── View modal – no overlay onClick ───────────────────────────────
  const renderViewModal = () => {
    const imgSrc = getMemberImage(editing?.image_url);
    const isReal = !!editing?.image_url;

    return (
      <div className="modal-overlay">
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <div className="modal-head">
            <div className="modal-head-icon">👤</div>
            <div><h3>Member Details</h3><p>Team member information</p></div>
            <button className="modal-close" onClick={closeModal}>×</button>
          </div>
          <div className="modal-body member-detail">
            <div className="detail-avatar-row">
              <img
                src={imgSrc}
                alt={editing?.name}
                className="avatar avatar--lg"
                style={{ objectFit: isReal ? 'cover' : 'contain' }}
                onError={(e) => { e.currentTarget.src = DEFAULT_AVATAR; e.currentTarget.style.objectFit = 'contain'; }}
              />
              <div>
                <h3 className="detail-name">{editing?.name}</h3>
                <p className="detail-email">{editing?.designation}</p>
                {editing?.category && <span className="badge badge-role">{editing.category.name}</span>}
              </div>
            </div>
            {editing?.experience && (
              <div className="detail-section">
                <h4>Experience / Bio</h4>
                <div className="detail-rich-text" dangerouslySetInnerHTML={{ __html: editing.experience }} />
              </div>
            )}
          </div>
          <div className="modal-foot">
            {can('team.edit') && <button className="btn-outline" onClick={() => { closeModal(); openEdit(editing); }}>Edit Member</button>}
            <button className="btn-primary" onClick={closeModal}>Close</button>
          </div>
        </div>
      </div>
    );
  };

  // ─── Main render with improved layout ─────────────────────────────────────
  return (
    <div className="team-page">
      <div className="page-header">
        <div>
          <h2>Team</h2>
          <p className="text-muted">Manage organizational team members and their profiles.</p>
        </div>
        {can('team.create') && <button className="btn-primary" onClick={openCreate}>➕ Add Member</button>}
      </div>

      {/* Stats cards - 4 in a single row */}
      <div
        className="stats-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div className="stat-card"><p className="stat-label">Total Members</p><p className="stat-value">{totalMembers}</p></div>
        <div className="stat-card"><p className="stat-label">Categories</p><p className="stat-value stat-value--success">{totalCategories}</p></div>
        <div className="stat-card"><p className="stat-label">Current Page</p><p className="stat-value stat-value--muted">{meta?.current_page ?? 1}</p></div>
        <div className="stat-card"><p className="stat-label">Total Pages</p><p className="stat-value">{meta?.last_page ?? 1}</p></div>
      </div>

      <div className="card">
        {/* Filter row: search and dropdown side by side */}
        <div className="filter-toolbar">
          <div className="filter-controls">
            <div className="search-wrapper">
              <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
              </svg>
              <input
                type="text"
                placeholder="Search by name or designation…"
                value={search}
                onChange={handleSearch}
                className="search-input"
              />
            </div>
            <select value={catFilter} onChange={handleCatFilter} className="form-select filter-select">
              <option value="">All categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {(search || catFilter) && (
              <button className="btn-ghost btn-sm" onClick={clearFilters}>✕ Clear</button>
            )}
          </div>
          <div className="view-toggle">
            <button className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}>⊞</button>
            <button className={`view-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>☰</button>
          </div>
        </div>

        {viewMode === 'grid' && (
          loading ? (
            <div className="team-grid">{Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}</div>
          ) : members.length === 0 ? (
            <div className="empty-state"><span className="empty-icon">👥</span><p>No team members found.</p>{can('team.create') && <button className="btn-primary" onClick={openCreate}>Add First Member</button>}</div>
          ) : (
            <div className="team-grid">{members.map(renderCard)}</div>
          )
        )}

        {viewMode === 'list' && (
          loading ? <TableSkeleton rows={6} /> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>#</th><th>Member</th><th>Category</th><th>Order</th><th>Experience</th><th>Actions</th></tr></thead>
                <tbody>{members.map(renderRow)}</tbody>
              </table>
            </div>
          )
        )}

        <Pagination meta={meta} onPageChange={handlePageChange} />
      </div>

      {(modal === 'create' || modal === 'edit') && renderFormModal()}
      {modal === 'view' && editing && renderViewModal()}

      {/* Delete confirmation modal – no overlay onClick */}
      {confirm && (
        <div className="modal-overlay">
          <div className="modal-card confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-icon" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>🗑️</div>
              <div><h3>{confirm.title}</h3></div>
              <button className="modal-close" onClick={() => setConfirm(null)} aria-label="Close">×</button>
            </div>
            <div className="modal-body" style={{ paddingBottom: '0.75rem' }}>
              <p style={{ color: 'var(--color-text-muted, var(--txt-muted))', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>
                {confirm.message}
              </p>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-outline" onClick={() => setConfirm(null)}>Cancel</button>
              <button type="button" className="btn-primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={confirm.onConfirm}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}