/**
 * Newsletters.jsx — Admin CRUD page for the Newsletter module.
 *
 * Uses local state + explicit fetch (replaces useCrud hook).
 * After any create/update/delete, we reset to page 1 and let useEffect refetch.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { newsletterApi } from '../../api/newsletterApi';
import Pagination from '../../components/common/Pagination';
import { toast } from 'react-toastify';
import { usePermission } from '../../hooks/usePermission';
import SendNewsletterModal from './SendNewsletterModal';
import NewsletterHistoryModal from './NewsletterHistoryModal';
import ActionsMenu from './ActionsMenu';
import './Newsletters.css';

const TERMINAL_SEND_STATUSES = ['completed', 'completed_with_errors', 'failed'];

// ─── Empty form shape ────────────────────────────────────────────────────────
const EMPTY_FORM = {
  name: '',
  file: null,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

// ─── Main Component ──────────────────────────────────────────────────────────
export default function Newsletters() {
  const { can } = usePermission();
  const canSend = can('newsletters.send');

  // ── State ──────────────────────────────────────────────────────────────
  const [newsletters, setNewsletters] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);

  const [sendModalItem, setSendModalItem] = useState(null);
  const [historyItem, setHistoryItem] = useState(null);
  const pollTimers = useRef({});

  const [page, setPage] = useState(1);
  const [perPage] = useState(15);
  const [search, setSearch] = useState('');
  const [sortField] = useState('created_at');
  const [sortOrder] = useState('desc');

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);

  // Form states
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // ── Fetch data ────────────────────────────────────────────────────────
  const fetchNewsletters = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, per_page: perPage, search, sort_field: sortField, sort_order: sortOrder };
      const response = await newsletterApi.getAll(params);

      // ✅ FIX: response is already the parsed JSON: { data: [...], meta: {...} }
      setNewsletters(response.data || []);
      setMeta(response.meta || {});
    } catch (error) {
      console.error('Failed to fetch newsletters:', error);
      toast.error('Could not load newsletters.');
      setNewsletters([]);
      setMeta({});
    } finally {
      setLoading(false);
    }
  }, [page, perPage, search, sortField, sortOrder]);

  // ── Auto‑fetch when page or search changes ──────────────────────────
  useEffect(() => {
    fetchNewsletters();
  }, [fetchNewsletters]);

  // ── Modal helpers ─────────────────────────────────────────────────────
  const openCreateModal = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setFormData({
      name: item.name,
      file: null,
      _existingFileUrl: item.file_url,
      _existingFileName: item.file,
    });
    setErrors({});
    setEditingItem(item);
    setModalOpen(true);
  };

  const openViewModal = (item) => setViewingItem(item);
  const closeModal = () => {
    setModalOpen(false);
    setViewingItem(null);
    setEditingItem(null);
    setFormData(EMPTY_FORM);
    setErrors({});
  };

  const setField = (field) => (valueOrEvent) => {
    const value = valueOrEvent?.target ? valueOrEvent.target.value : valueOrEvent;
    setFormData((p) => ({ ...p, [field]: value }));
  };

  // ── Submit (create / update) ─────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    const payload = { name: formData.name };
    if (formData.file instanceof File) payload.file = formData.file;

    try {
      if (editingItem) {
        await newsletterApi.update(editingItem.id, payload);
        toast.success('Newsletter updated');
      } else {
        await newsletterApi.create(payload);
        toast.success('Newsletter created');
      }
      closeModal();
      setPage(1); // triggers refetch via useEffect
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

  // ── Delete ─────────────────────────────────────────────────────────────
  const handleDelete = (id) => {
    setConfirmDelete({
      id,
      onConfirm: async () => {
        try {
          await newsletterApi.delete(id);
          toast.success('Newsletter deleted');
          setConfirmDelete(null);
          setPage(1);
        } catch (error) {
          toast.error('Failed to delete newsletter.');
        }
      },
    });
  };

  // ── Send Email (opens SendNewsletterModal, which owns its own request) ──
  const handleSendClick = (item) => {
    if (item.send_status === 'sending') return;
    setSendModalItem(item);
  };

  const closeSendModal = () => setSendModalItem(null);

  const patchNewsletter = (id, patch) => {
    setNewsletters((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  // Polls the newsletter until its send finishes, then reports the outcome.
  const pollSendStatus = useCallback((id) => {
    clearInterval(pollTimers.current[id]);
    pollTimers.current[id] = setInterval(async () => {
      try {
        const res = await newsletterApi.getById(id);
        const updated = res.data;
        if (!updated) return;
        patchNewsletter(id, updated);

        if (TERMINAL_SEND_STATUSES.includes(updated.send_status)) {
          clearInterval(pollTimers.current[id]);
          delete pollTimers.current[id];

          if (updated.send_status === 'completed') {
            toast.success(`Sending completed — ${updated.total_sent} email(s) delivered.`);
          } else if (updated.send_status === 'completed_with_errors') {
            toast.warn(`Sending completed with some failures (${updated.total_sent} delivered). Check Send History for details.`);
          } else {
            toast.error('Sending failed. Check Send History for details.');
          }
        }
      } catch {
        // Transient poll failure — try again on the next tick rather than
        // surfacing an error for something that isn't user-actionable.
      }
    }, 3000);
  }, []);

  useEffect(() => {
    // Stop all polling on unmount.
    return () => Object.values(pollTimers.current).forEach(clearInterval);
  }, []);

  // Called by SendNewsletterModal after it successfully queues a send —
  // the modal owns the actual API call now, this just updates the table row
  // and starts polling for completion.
  const handleNewsletterSent = (item) => {
    patchNewsletter(item.id, { send_status: 'sending' });
    pollSendStatus(item.id);
  };
  // ──────────────────────────────────────────────────────────────────────
  return (
    <div className="newsletters-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Newsletters</h2>
          <p className="text-muted">Upload and manage PDF newsletters.</p>
        </div>
        <button className="btn-primary" onClick={openCreateModal}>
          ➕ New Newsletter
        </button>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Loading */}
      {loading && <TableSkeleton rows={6} />}

      {/* Table */}
      {!loading && (
        <>
          <NewsletterTable
            newsletters={newsletters}
            onView={openViewModal}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onSend={canSend ? handleSendClick : null}
            onHistory={setHistoryItem}
          />
          <Pagination meta={meta} onPageChange={(newPage) => setPage(newPage)} />
        </>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <NewsletterModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onFileChange={(file) => setFormData((p) => ({ ...p, file }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* View Modal */}
      {viewingItem && (
        <NewsletterViewModal
          item={viewingItem}
          onClose={closeModal}
          onEdit={() => {
            closeModal();
            openEditModal(viewingItem);
          }}
        />
      )}

      {/* Send Email modal */}
      {sendModalItem && (
        <SendNewsletterModal
          newsletter={sendModalItem}
          onClose={closeSendModal}
          onSent={() => handleNewsletterSent(sendModalItem)}
        />
      )}

      {/* Send History Modal */}
      {historyItem && (
        <NewsletterHistoryModal newsletter={historyItem} onClose={() => setHistoryItem(null)} />
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <h3>Delete Newsletter</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>
                ×
              </button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this newsletter? The PDF file will also be permanently removed.
              </p>
              <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
                <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>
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

// ─── Table ───────────────────────────────────────────────────────────────────
function NewsletterTable({ newsletters, onView, onEdit, onDelete, onSend, onHistory }) {
  if (!newsletters || newsletters.length === 0) {
    return <div className="empty-state">📭 No newsletters found. Upload your first one!</div>;
  }

  const buildActions = (item) => {
    const isSending = item.send_status === 'sending';

    return [
      {
        key: 'view',
        label: 'View',
        icon: '👁️',
        onClick: () => onView(item),
      },
      item.file_url && {
        key: 'download',
        label: 'Download PDF',
        icon: '⬇️',
        href: item.file_url,
        download: item.file,
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: '✏️',
        onClick: () => onEdit(item),
      },
      onSend && {
        key: 'send',
        label: isSending ? 'Sending…' : 'Send Email',
        icon: isSending ? '⏳' : '📧',
        onClick: () => onSend(item),
        disabled: isSending,
      },
      {
        key: 'history',
        label: 'Send History',
        icon: '🕒',
        onClick: () => onHistory(item),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: '🗑️',
        onClick: () => onDelete(item.id),
        destructive: true,
      },
    ].filter(Boolean);
  };

  return (
    <>
      {/* Desktop / tablet: table layout */}
      <div className="newsletters-table-wrap">
        <table className="newsletters-table">
          <thead>
            <tr>
              <th>PDF</th>
              <th>Name</th>
              <th>File</th>
              <th>Date</th>
              <th className="col-actions-head">Actions</th>
            </tr>
          </thead>
          <tbody>
            {newsletters.map((item) => (
              <tr key={item.id}>
                <td className="col-thumb">
                  <div className="nl-pdf-icon" title="PDF Document">
                    <PdfIcon />
                  </div>
                </td>
                <td className="col-name">
                  <span className="table-title">{item.name}</span>
                  {item.send_status === 'sending' && (
                    <span className="nl-badge nl-badge-sending">Sending…</span>
                  )}
                </td>
                <td className="col-file">
                  <span className="nl-filename" title={item.file}>
                    {item.file}
                  </span>
                </td>
                <td className="col-date">{formatDate(item.created_at)}</td>
                <td className="col-actions">
                  <ActionsMenu label={`Actions for ${item.name}`} actions={buildActions(item)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked cards */}
      <div className="newsletters-card-list">
        {newsletters.map((item) => (
          <div className="nl-card" key={item.id}>
            <div className="nl-card-top">
              <div className="nl-pdf-icon" title="PDF Document">
                <PdfIcon />
              </div>
              <div className="nl-card-info">
                <span className="table-title">{item.name}</span>
                <span className="nl-filename" title={item.file}>{item.file}</span>
              </div>
              <ActionsMenu label={`Actions for ${item.name}`} actions={buildActions(item)} />
            </div>
            <div className="nl-card-meta">
              <span>{formatDate(item.created_at)}</span>
              {item.send_status === 'sending' && (
                <span className="nl-badge nl-badge-sending">Sending…</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Create / Edit Modal ─────────────────────────────────────────────────────
function NewsletterModal({ editingItem, formData, errors, submitting, onChange, onFileChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Newsletter' : 'New Newsletter'}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label>
              Name <span className="required-star">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={onChange('name')}
              placeholder="e.g. KUBAA Newsletter – Issue 01"
              required
            />
            {errors.name && <span className="error">{errors.name[0]}</span>}
          </div>

          <div className="form-group">
            <label>
              PDF File {!editingItem && <span className="required-star">*</span>}
            </label>

            {editingItem && formData._existingFileName && !formData.file && (
              <div className="nl-existing-file">
                <PdfIcon />
                <span>{formData._existingFileName}</span>
                {formData._existingFileUrl && (
                  <a href={formData._existingFileUrl} target="_blank" rel="noopener noreferrer" className="nl-view-link">
                    View ↗
                  </a>
                )}
              </div>
            )}

            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => onFileChange(e.target.files?.[0] || null)}
              required={!editingItem}
              style={{ marginTop: editingItem ? '8px' : 0 }}
            />
            {editingItem && <p className="nl-file-hint">Leave blank to keep the existing PDF.</p>}
            {errors.file && <span className="error">{errors.file[0]}</span>}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="btn-spinner" /> Saving…
                </>
              ) : (
                'Save'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── View Modal ──────────────────────────────────────────────────────────────
function NewsletterViewModal({ item, onClose, onEdit }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3>Newsletter Details</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-form">
          <div className="nl-view-pdf-card">
            <div className="nl-view-pdf-icon">
              <PdfIcon size={48} />
            </div>
            <div className="nl-view-pdf-info">
              <p className="nl-view-pdf-name">{item.name}</p>
              <p className="nl-view-pdf-file">{item.file}</p>
              <p className="nl-view-pdf-date">Uploaded: {formatDate(item.created_at)}</p>
            </div>
          </div>

          {item.file_url && (
            <div className="nl-view-actions">
              <a href={item.file_url} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ textDecoration: 'none' }}>
                👁️ View PDF
              </a>
              <a href={item.file_url} download={item.file} className="btn-outline" style={{ textDecoration: 'none' }}>
                ⬇️ Download
              </a>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-primary" onClick={onEdit}>
              Edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PDF Icon SVG ─────────────────────────────────────────────────────────────
function PdfIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="3" y="1" width="16" height="22" rx="2" fill="#fee2e2" stroke="#ef4444" strokeWidth="1.4" />
      <rect x="7" y="15" width="12" height="7" rx="1.5" fill="#ef4444" />
      <text x="13" y="20.5" textAnchor="middle" fill="#fff" fontSize="5" fontWeight="bold" fontFamily="sans-serif">
        PDF
      </text>
      <path d="M19 1l6 6h-6V1z" fill="#fca5a5" />
      <path d="M19 1l6 6" stroke="#ef4444" strokeWidth="1.2" />
      <path d="M7 7h8M7 10h6M7 13h8" stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

function TableSkeleton({ rows = 6 }) {
  return (
    <div className="skel-table-wrap">
      <div className="skel-table-head">
        {['icon', 'name', 'file', 'date', 'actions'].map((col) => (
          <Shimmer key={col} className="skel-th" />
        ))}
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
}