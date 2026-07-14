import { useState, useCallback, useEffect } from 'react';
import { courseApi } from '../../api/courseApi';
import { useCrud } from '../../hooks/useCrud';
import Pagination from '../../components/common/Pagination';
import RichTextEditor from '../../components/editor/RichTextEditor';
import { toast } from 'react-toastify';
import './Course.css';

const EMPTY_FORM = {
  title: '',
  description: '',
};
const VIEW_KEY = 'course_view_pref';

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Course() {
  const {
    items: courses,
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
  } = useCrud(courseApi, {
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
      title: item.title || '',
      description: item.description || '',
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
        await courseApi.update(editingItem.id, payload);
        toast.success('Course updated');
      } else {
        await courseApi.create(payload);
        toast.success('Course created');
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
    <div className="course-page">
      <div className="page-header">
        <div>
          <h2>Courses</h2>
          <p className="text-muted">Manage training courses and their descriptions.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Course</button>
        </div>
      </div>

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

      {loading && (
        view === 'card' ? <CardSkeletonGrid count={8} /> : <TableSkeleton rows={6} />
      )}

      {!loading && (
        <>
          {view === 'card' ? (
            <div className="course-grid">
              {courses.map(item => (
                <CourseCard
                  key={item.id}
                  item={item}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
              {courses.length === 0 && (
                <div className="empty-state">📭 No courses found. Add your first one!</div>
              )}
            </div>
          ) : (
            <CourseTable
              courses={courses}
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
        <CourseModal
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
              <h3>Delete Course</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this course? This action cannot be undone.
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

function CourseCard({ item, onEdit, onDelete }) {
  return (
    <article className="course-card">
      <div className="course-card-header">
        <h3 title={item.title}>{item.title}</h3>
      </div>
      <div className="course-card-body">
        <div className="course-description" dangerouslySetInnerHTML={{ __html: item.description || '—' }} />
      </div>
      <div className="card-actions">
        <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>
        <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>
      </div>
    </article>
  );
}

function CourseTable({ courses, sortField, sortOrder, onSort, sortIcon, onEdit, onDelete }) {
  if (courses.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No courses found. Add your first one!</div>;
  }
  return (
    <div className="course-table-wrap">
      <table className="course-table">
        <thead>
          <tr>
            <th className="col-title sortable" onClick={() => onSort('title')}>
              Title <span className="sort-icon">{sortIcon('title')}</span>
            </th>
            <th className="col-desc">Description</th>
            <th className="col-date sortable" onClick={() => onSort('created_at')}>
              Created <span className="sort-icon">{sortIcon('created_at')}</span>
            </th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {courses.map(item => (
            <tr key={item.id}>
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
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CourseModal({ editingItem, formData, errors, submitting, onChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Course' : 'New Course'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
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
              placeholder="Course description, syllabus, etc…"
              error={errors.description?.[0]}
              minHeight="160px"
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
      <Shimmer className="skel-line skel-title" style={{ width: '70%' }} />
    </div>
    <div className="skel-card-body">
      <Shimmer className="skel-line skel-desc" />
      <Shimmer className="skel-line skel-desc skel-desc-short" />
    </div>
    <div className="skel-card-actions">
      <Shimmer className="skel-btn" />
      <Shimmer className="skel-btn" />
    </div>
  </div>
);

const CardSkeletonGrid = ({ count = 8 }) => (
  <div className="course-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['title', 'description', 'date', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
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