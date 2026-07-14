/**
 * Activities.jsx — Admin dashboard page for Activity management.
 *
 * Place this file at:  src/pages/activities/Activities.jsx
 *
 * Mirrors News.jsx exactly:
 *  - useCrud() hook for all data operations
 *  - Card / Table dual-view with localStorage persistence
 *  - Skeleton loaders, empty state, search bar
 *  - Inline delete confirmation modal
 *  - Create / Edit modal with RichTextEditor + ImageUploader
 *  - on_homepage boolean toggle (activity-specific field)
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { activityApi } from '../../api/activityApi';
import { useCrud }      from '../../hooks/useCrud';
import Pagination       from '../../components/common/Pagination';
import RichTextEditor   from '../../components/editor/RichTextEditor';
import ImageUploader    from '../../components/common/ImageUploader';
import { toast }        from 'react-toastify';
import './Activities.css';

// ── Constants ──────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  activities_title:      '',
  activities_date:       '',
  activities_details:    '',
  activities_onhomepage: false,
  image:                 null,
  remove_image:          false,
  _existingUrl:          null,

  // ── KUBAA Podcast fields ─────────────────────────────────────────────
  youtube_link:          '',
  sub_title:             '',
  tag:                   '',
  sort_order:            0,
};

const VIEW_KEY = 'activities_view_pref';

// ── Helpers ────────────────────────────────────────────────────────────────────

const formatDate = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—';

const toInputDate = (dateStr) => (dateStr ? String(dateStr).substring(0, 10) : '');

// ── Main Component ─────────────────────────────────────────────────────────────

export default function Activities() {
  const {
    items: activitiesList,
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
  } = useCrud(activityApi, {
    defaultParams: {
      page:       1,
      per_page:   12,
      search:     '',
      sort_field: 'activities_date',
      sort_order: 'desc',
    },
  });

  const [view,          setView]          = useState(() => localStorage.getItem(VIEW_KEY) || 'card');
  const [formData,      setFormData]      = useState(EMPTY_FORM);
  const [errors,        setErrors]        = useState({});
  const [submitting,    setSubmitting]    = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const toggleView = (v) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

  // ── Sorting ──────────────────────────────────────────────────────────────────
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

  // ── Modal open handlers ──────────────────────────────────────────────────────
  const handleOpenCreate = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    openCreateModal();
  };

  const handleOpenEdit = (item) => {
    setFormData({
      activities_title:      item.title,
      activities_date:       toInputDate(item.date),
      activities_details:    item.details || '',
      activities_onhomepage: !!item.on_homepage,
      image:                 null,
      remove_image:          false,
      _existingUrl:          item.image_url || null,

      youtube_link:          item.youtube_link || '',
      sub_title:             item.sub_title || '',
      tag:                   item.tag || '',
      sort_order:            item.sort_order ?? 0,
    });
    setErrors({});
    openEditModal(item);
  };

  // Generic field setter — works for both event objects and raw values.
  const setField = (field) => (valueOrEvent) => {
    const value = valueOrEvent?.target
      ? (valueOrEvent.target.type === 'checkbox'
          ? valueOrEvent.target.checked
          : valueOrEvent.target.value)
      : valueOrEvent;
    setFormData((p) => ({ ...p, [field]: value }));
  };

  // ── Form submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    const payload = {
      activities_title:      formData.activities_title,
      activities_date:       formData.activities_date,
      activities_details:    formData.activities_details,
      activities_onhomepage: formData.activities_onhomepage,

      // ── KUBAA Podcast fields ───────────────────────────────────────
      youtube_link: formData.youtube_link,
      sub_title:    formData.sub_title,
      tag:          formData.tag,
      sort_order:   formData.sort_order === '' ? 0 : Number(formData.sort_order),
    };
    if (formData.image instanceof File)      payload.image            = formData.image;
    if (formData.remove_image)               payload.remove_image     = true;
    if (formData.thumbnail instanceof File)  payload.thumbnail        = formData.thumbnail;
    if (formData.remove_thumbnail)           payload.remove_thumbnail = true;

    try {
      if (editingItem) {
        await activityApi.update(editingItem.id, payload);
        toast.success('Activity updated');
      } else {
        await activityApi.create(payload);
        toast.success('Activity created');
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

  // ── Delete ────────────────────────────────────────────────────────────────────
  const handleDelete = (id) => {
    setConfirmDelete({
      id,
      onConfirm: () => deleteItem(id).then(() => setConfirmDelete(null)),
    });
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="activities-page">

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>Activities</h2>
          <p className="text-muted">Manage activities and events for the alumni association.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button
              className={`view-toggle-btn${view === 'card' ? ' active' : ''}`}
              onClick={() => toggleView('card')}
              title="Card view"
            >⊞</button>
            <button
              className={`view-toggle-btn${view === 'table' ? ' active' : ''}`}
              onClick={() => toggleView('table')}
              title="Table view"
            >☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>
            ➕ New Activity
          </button>
        </div>
      </div>

      {/* ── Search ──────────────────────────────────────────────────────────── */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by title…"
            onChange={(e) => setParams(prev => ({ ...prev, search: e.target.value, page: 1 }))}
          />
        </div>
      </div>

      {/* ── Loading Skeletons ────────────────────────────────────────────────── */}
      {loading && (
        view === 'card'
          ? <CardSkeletonGrid count={8} />
          : <TableSkeleton rows={6} />
      )}

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      {!loading && (
        <>
          {view === 'card' ? (
            <div className="activities-grid">
              {activitiesList.map(item => (
                <ActivityCard
                  key={item.id}
                  item={item}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {activitiesList.length === 0 && (
                <div className="empty-state">
                  📭 No activities found. Add your first one!
                </div>
              )}
            </div>
          ) : (
            <ActivitiesTable
              activitiesList={activitiesList}
              sortField={meta?.sort_field || 'activities_date'}
              sortOrder={meta?.sort_order || 'desc'}
              onSort={handleSort}
              sortIcon={sortIcon}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
            />
          )}

          <Pagination
            meta={meta}
            onPageChange={(page) => setParams(prev => ({ ...prev, page }))}
          />
        </>
      )}

      {/* ── Create / Edit Modal ──────────────────────────────────────────────── */}
      {modalOpen && (
        <ActivityModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onImageChange={(file) => setFormData(p => ({ ...p, image: file }))}
          onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
          onThumbnailChange={(file) => setFormData(p => ({ ...p, thumbnail: file, remove_thumbnail: false }))}
          onRemoveThumbnail={() => setFormData(p => ({ ...p, thumbnail: null, remove_thumbnail: true, _existingThumbUrl: null }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* ── Delete Confirmation ──────────────────────────────────────────────── */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Activity</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this activity? The image will also be permanently removed.
              </p>
              <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setConfirmDelete(null)}
                >
                  Cancel
                </button>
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

// ── Action Dropdown ────────────────────────────────────────────────────────────
// Renders the menu via a portal directly on <body>, so it is never clipped by
// an ancestor's `overflow: hidden`/`overflow: auto` (e.g. the table wrapper or
// the activity card) and always stacks above surrounding content.

function ActionDropdown({ item, onEdit, onDelete, menuLabel = 'Actions' }) {
  const [open, setOpen]   = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false });
  const triggerRef = useRef(null);
  const menuRef     = useRef(null);

  const MENU_WIDTH = 168;

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estMenuHeight = 92; // approx height for 2 menu items

    let left = rect.right - MENU_WIDTH;
    left = Math.max(8, Math.min(left, window.innerWidth - MENU_WIDTH - 8));

    let openUp = false;
    let top = rect.bottom + 6;
    if (top + estMenuHeight > window.innerHeight - 8) {
      openUp = true;
      top = rect.top - estMenuHeight - 6;
    }

    setCoords({ top, left, openUp });
  }, []);

  const toggle = () => {
    if (!open) updatePosition();
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const handleKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, updatePosition]);

  return (
    <div className="action-dropdown">
      <button
        ref={triggerRef}
        type="button"
        className="icon-btn action-dropdown-trigger"
        onClick={toggle}
        title={menuLabel}
        aria-haspopup="true"
        aria-expanded={open}
      >
        ⋮
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          className="action-dropdown-menu"
          style={{ top: `${coords.top}px`, left: `${coords.left}px`, width: `${MENU_WIDTH}px` }}
          role="menu"
        >
          <button
            type="button"
            className="action-dropdown-item"
            role="menuitem"
            onClick={() => { setOpen(false); onEdit(item); }}
          >
            <span aria-hidden="true">✏️</span> Edit
          </button>
          <button
            type="button"
            className="action-dropdown-item action-dropdown-item--danger"
            role="menuitem"
            onClick={() => { setOpen(false); onDelete(item.id); }}
          >
            <span aria-hidden="true">🗑️</span> Delete
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}

// ── Card Component ─────────────────────────────────────────────────────────────

function ActivityCard({ item, onEdit, onDelete }) {
  const cardImage = item.thumbnail_url || item.image_url;
  return (
    <article className="activity-card">
      <div className="activity-card-image">
        {cardImage ? (
          <img src={cardImage} alt={item.title} loading="lazy" />
        ) : (
          <div className="image-placeholder">🏃</div>
        )}
        {item.on_homepage && (
          <span className="badge-homepage" title="Shown on homepage">🏠</span>
        )}
      </div>
      <div className="activity-card-body">
        <p className="activity-card-date">
          📅 {formatDate(item.date)}
          {item.tag && <span style={{ marginLeft: 8, opacity: 0.75 }}>· {item.tag}</span>}
        </p>
        <h3 title={item.title}>{item.title}</h3>
        <div
          className="activity-card-desc"
          dangerouslySetInnerHTML={{ __html: item.details || '—' }}
        />
        <div className="card-actions">
          <ActionDropdown item={item} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
    </article>
  );
}

// ── Table Component ────────────────────────────────────────────────────────────

function ActivitiesTable({ activitiesList, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (activitiesList.length === 0) {
    return (
      <div className="empty-state" style={{ borderRadius: '0.75rem' }}>
        📭 No activities found. Add your first one!
      </div>
    );
  }

  return (
    <div className="activities-table-wrap">
      <table className="activities-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-title sortable" onClick={() => onSort('activities_title')}>
              Title <span className="sort-icon">{sortIcon('activities_title')}</span>
            </th>
            <th className="col-desc">Details</th>
            <th className="col-date sortable" onClick={() => onSort('activities_date')}>
              Date <span className="sort-icon">{sortIcon('activities_date')}</span>
            </th>
            <th className="col-homepage">Homepage</th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {activitiesList.map(item => (
            <tr key={item.id}>
              <td className="col-thumb" data-label="Image">
                {(item.thumbnail_url || item.image_url) ? (
                  <img src={item.thumbnail_url || item.image_url} alt={item.title} className="table-thumb" />
                ) : (
                  <span className="table-thumb-placeholder">🏃</span>
                )}
              </td>
              <td className="col-title" data-label="Title">
                <span className="table-title">{item.title}</span>
              </td>
              <td className="col-desc" data-label="Details">
                <div
                  className="table-desc"
                  dangerouslySetInnerHTML={{ __html: item.details || '—' }}
                />
              </td>
              <td className="col-date" data-label="Date">{formatDate(item.date)}</td>
              <td className="col-homepage" data-label="Homepage">
                <span className={`homepage-badge ${item.on_homepage ? 'homepage-badge--yes' : 'homepage-badge--no'}`}>
                  {item.on_homepage ? 'Yes' : 'No'}
                </span>
              </td>
              <td className="col-actions" data-label="Actions">
                <ActionDropdown item={item} onEdit={onEdit} onDelete={onDelete} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Modal Component ────────────────────────────────────────────────────────────

function ActivityModal({
  editingItem,
  formData,
  errors,
  submitting,
  onChange,
  onImageChange,
  onRemoveExisting,
  onThumbnailChange,
  onRemoveThumbnail,
  onSubmit,
  onClose,
}) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Activity' : 'New Activity'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={onSubmit} className="modal-form" noValidate>

          {/* Title */}
          <div className="form-group">
            <label>Title <span className="required-star">*</span></label>
            <input
              type="text"
              value={formData.activities_title}
              onChange={onChange('activities_title')}
              placeholder="Activity title"
              required
            />
            {errors.activities_title && (
              <span className="error">{errors.activities_title[0]}</span>
            )}
          </div>

          {/* Date */}
          <div className="form-group">
            <label>Activity Date <span className="required-star">*</span></label>
            <input
              type="date"
              value={formData.activities_date}
              onChange={onChange('activities_date')}
              required
            />
            {errors.activities_date && (
              <span className="error">{errors.activities_date[0]}</span>
            )}
          </div>

          {/* Details (Rich Text) */}
          <div className="form-group">
            <label>Details</label>
            <RichTextEditor
              value={formData.activities_details}
              onChange={onChange('activities_details')}
              placeholder="Write activity details here…"
              error={errors.activities_details?.[0]}
              minHeight="200px"
            />
          </div>

          {/* Image */}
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

          {/* Show on Homepage toggle */}
          <div className="form-group form-group--inline">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.activities_onhomepage}
                onChange={onChange('activities_onhomepage')}
              />
              <span>Show on Homepage</span>
            </label>
            {errors.activities_onhomepage && (
              <span className="error">{errors.activities_onhomepage[0]}</span>
            )}
          </div>

          {/* ── KUBAA Podcast fields ────────────────────────────────── */}
          <div className="form-group">
            <label>YouTube Link</label>
            <input
              type="text"
              value={formData.youtube_link}
              onChange={onChange('youtube_link')}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            {errors.youtube_link && (
              <span className="error">{errors.youtube_link[0]}</span>
            )}
          </div>

          <div className="form-group">
            <label>Subtitle</label>
            <input
              type="text"
              value={formData.sub_title}
              onChange={onChange('sub_title')}
              placeholder="Short subtitle shown under the title"
            />
            {errors.sub_title && (
              <span className="error">{errors.sub_title[0]}</span>
            )}
          </div>

          <div className="form-group" style={{ display: 'flex', gap: '1rem' }}>
            <div style={{ flex: 1 }}>
              <label>Tag</label>
              <input
                type="text"
                value={formData.tag}
                onChange={onChange('tag')}
                placeholder="e.g. Interview"
              />
              {errors.tag && <span className="error">{errors.tag[0]}</span>}
            </div>
            <div style={{ flex: 1 }}>
              <label>Sort Order</label>
              <input
                type="number"
                min="0"
                value={formData.sort_order}
                onChange={onChange('sort_order')}
              />
              {errors.sort_order && <span className="error">{errors.sort_order[0]}</span>}
            </div>
          </div>
          {/* Actions */}
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? <><span className="btn-spinner" /> Saving…</>
                : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Skeleton Loaders ───────────────────────────────────────────────────────────

const Shimmer = ({ className }) => (
  <div className={`shimmer ${className}`} aria-hidden="true" />
);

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
  <div className="activities-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['thumb', 'title', 'details', 'date', 'homepage', 'actions'].map(col => (
        <Shimmer key={col} className="skel-th" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-thumb" />
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-desc" />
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