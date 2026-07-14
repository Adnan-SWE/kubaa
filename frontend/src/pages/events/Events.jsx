import { useState, useCallback, useEffect, useRef } from 'react';
import { eventsApi } from '../../api/eventsApi';
import { useCrud } from '../../hooks/useCrud';
import { usePermission } from '../../hooks/usePermission';
import Pagination from '../../components/common/Pagination';
import ActionsMenu from '../../components/common/ActionsMenu';
import { toast } from 'react-toastify';
import EventForm, { blankScheduleRow } from './EventForm';
import SendEventModal from './SendEventModal';
import EventHistoryModal from './EventHistoryModal';
import './Events.css';

const EMPTY_FORM = {
  event_title: '',
  event_date: '',
  event_location: '',
  event_detail: '',
  event_image: null,
  remove_image: false,
  event_onhomepage: false,
  schedules: [],
};
const VIEW_KEY = 'events_view_pref';
const TERMINAL_SEND_STATUSES = ['completed', 'completed_with_errors', 'failed'];

const formatDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const toInputDate = (dateStr) => (dateStr ? String(dateStr).substring(0, 10) : '');

// Helper to get full image URL — the backend now appends a ready-to-use
// public URL (asset('uploads/events/...')) on every Event as `image_url`,
// so the client no longer needs to guess a storage-symlink path.
const getImageUrl = (item) => item.image_url || null;

export default function Events() {
  const { can } = usePermission();
  const canSend = can('events.send');

  const {
    items: eventsList,
    meta,
    loading,
    modalOpen,
    editingItem,
    viewingItem,
    openCreateModal,
    openEditModal,
    openViewModal,
    deleteItem,
    closeModal,
    setParams,
    fetchData,
  } = useCrud(eventsApi, {
    defaultParams: {
      page: 1,
      per_page: 12,
      search: '',
      sort_field: 'event_date',
      sort_order: 'desc',
    },
  });

  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) || 'card');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // ── Send Email / Send History modal state ─────────────────────────────
  const [sendModalItem, setSendModalItem] = useState(null);
  const [historyItem, setHistoryItem] = useState(null);
  const pollTimers = useRef({});
  // Optimistic "sending" flag per event_id, shown immediately after a send is
  // queued — before the first poll tick confirms it from the server. Kept as
  // local state (rather than mutating useCrud's `items`) since useCrud doesn't
  // expose a setter for its list.
  const [sendingOverride, setSendingOverride] = useState({});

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
      event_title: item.event_title,
      event_date: toInputDate(item.event_date),
      event_location: item.event_location || '',
      event_detail: item.event_detail || '',
      event_image: null,
      remove_image: false,
      event_onhomepage: !!item.event_onhomepage,
      _existingUrl: getImageUrl(item),
      schedules: (item.schedules || []).map((s) => ({
        ...blankScheduleRow(),
        schedule_id: s.schedule_id,
        schedule_title: s.schedule_title || '',
        // start_time/end_time are appended by the Schedule model (decoded
        // from the schedule_time JSON column) — populate the time pickers
        // directly from them, never from raw schedule_time.
        start_time: s.start_time || '',
        end_time: s.end_time || '',
        schedule_details: s.schedule_details || '',
      })),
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
      event_title: formData.event_title,
      event_date: formData.event_date,
      event_location: formData.event_location,
      event_detail: formData.event_detail,
      event_onhomepage: formData.event_onhomepage,
      // Strip the local-only _uid and drop rows the user added but left
      // blank, so an empty title doesn't trip the backend's "required" rule.
      schedules: formData.schedules
        .filter((row) => row.schedule_title.trim() !== '')
        .map(({ schedule_id, schedule_title, start_time, end_time, schedule_details }) => ({
          schedule_id,
          schedule_title,
          start_time,
          end_time,
          schedule_details,
        })),
    };
    if (formData.event_image instanceof File) payload.event_image = formData.event_image;
    if (formData.remove_image) payload.remove_image = true;
    // PHP only populates $_FILES for POST requests, not PUT.  Adding _method
    // here lets Laravel's method-spoofing middleware treat the POST as a PUT
    // so UpdateEventRequest validation continues to work unchanged.
    if (editingItem) payload._method = 'PUT';

    try {
      if (editingItem) {
        await eventsApi.update(editingItem.event_id, payload);
        toast.success('Event updated');
      } else {
        await eventsApi.create(payload);
        toast.success('Event created');
      }
      closeModal();
      // Reset to page 1 so the new event appears immediately
      setParams(prev => ({ ...prev, page: 1 }));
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

  // ── Send Email (opens SendEventModal, which owns its own request) ──────
  const handleSendClick = (item) => {
    if (item.send_status === 'sending' || sendingOverride[item.event_id]) return;
    setSendModalItem(item);
  };

  const closeSendModal = () => setSendModalItem(null);

  // Polls the event until its send finishes, then reports the outcome and
  // refreshes the list so send_status/total_sent come from the server.
  //
  // NEW: also carries a wall-clock cap (POLL_MAX_MS). This is a UI-side
  // safety net only — the real fix is the backend `events:reconcile-stale-
  // sends` watchdog, which actively closes out stalled batches so
  // send_status eventually becomes terminal on its own. This cap just makes
  // sure that even before that watchdog tick runs, the admin isn't staring
  // at a spinner with no information: after the cap we stop polling and
  // point them at Send History instead of spinning indefinitely.
  const POLL_MAX_MS = 20 * 60 * 1000; // 20 minutes

  const pollSendStatus = useCallback((id) => {
    clearInterval(pollTimers.current[id]);
    const startedAt = Date.now();

    pollTimers.current[id] = setInterval(async () => {
      try {
        const res = await eventsApi.getOne(id);
        const updated = res.data?.data;
        if (!updated) return;

        if (TERMINAL_SEND_STATUSES.includes(updated.send_status)) {
          clearInterval(pollTimers.current[id]);
          delete pollTimers.current[id];
          setSendingOverride((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });

          if (updated.send_status === 'completed') {
            toast.success(`Sending completed — ${updated.total_sent} email(s) delivered.`);
          } else if (updated.send_status === 'completed_with_errors') {
            toast.warn(`Sending completed with some failures (${updated.total_sent} delivered). Check Send History for details.`);
          } else {
            toast.error('Sending failed. Check Send History for details.');
          }

          fetchData();
          return;
        }

        if (Date.now() - startedAt > POLL_MAX_MS) {
          clearInterval(pollTimers.current[id]);
          delete pollTimers.current[id];
          setSendingOverride((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
          toast.warn('This send is taking longer than expected. Check Send History for live progress.');
          fetchData();
        }
      } catch {
        // Transient poll failure — try again on the next tick rather than
        // surfacing an error for something that isn't user-actionable.
      }
    }, 3000);
  }, [fetchData]);

  useEffect(() => {
    // Stop all polling on unmount.
    return () => Object.values(pollTimers.current).forEach(clearInterval);
  }, []);

  // Resume polling for any event that's already mid-send on load (e.g. the
  // admin refreshed the page while a batch was still running).
  useEffect(() => {
    (eventsList || []).forEach((item) => {
      if (item.send_status === 'sending' && !pollTimers.current[item.event_id]) {
        pollSendStatus(item.event_id);
      }
    });
  }, [eventsList, pollSendStatus]);

  // Called by SendEventModal after it successfully queues a send — the
  // modal owns the actual API call, this just flips the optimistic badge
  // and starts polling for completion.
  const handleEventSent = (item) => {
    setSendingOverride((prev) => ({ ...prev, [item.event_id]: true }));
    pollSendStatus(item.event_id);
  };

  const isSending = (item) => item.send_status === 'sending' || !!sendingOverride[item.event_id];

  // ──────────────────────────────────────────────────────────────────────
  return (
    <div className="events-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Events</h2>
          <p className="text-muted">Manage upcoming and past events.</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle" role="group">
            <button className={`view-toggle-btn${view === 'card' ? ' active' : ''}`} onClick={() => toggleView('card')}>⊞</button>
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => toggleView('table')}>☰</button>
          </div>
          <button className="btn-primary" onClick={handleOpenCreate}>➕ New Event</button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by title or location…"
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
            <div className="events-grid">
              {eventsList.map(item => (
                <EventCard
                  key={item.event_id}
                  item={item}
                  isSending={isSending(item)}
                  onView={openViewModal}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                  onSend={canSend ? handleSendClick : null}
                  onHistory={setHistoryItem}
                />
              ))}
              {eventsList.length === 0 && (
                <div className="empty-state">📭 No events found. Add your first one!</div>
              )}
            </div>
          ) : (
            <EventTable
              eventsList={eventsList}
              sortField={meta?.sort_field || 'event_date'}
              sortOrder={meta?.sort_order || 'desc'}
              onSort={handleSort}
              sortIcon={sortIcon}
              isSending={isSending}
              onView={openViewModal}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
              onSend={canSend ? handleSendClick : null}
              onHistory={setHistoryItem}
            />
          )}
          <Pagination meta={meta} onPageChange={(page) => setParams(prev => ({ ...prev, page }))} />
        </>
      )}

      {/* Modal (create/edit) */}
      {modalOpen && (
        <EventModal
          editingItem={editingItem}
          formData={formData}
          errors={errors}
          submitting={submitting}
          onChange={setField}
          onImageChange={(file) => setFormData(p => ({ ...p, event_image: file }))}
          onRemoveExisting={() => setFormData(p => ({ ...p, remove_image: true, _existingUrl: null }))}
          schedules={formData.schedules}
          onSchedulesChange={(schedules) => setFormData(p => ({ ...p, schedules }))}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* View details modal */}
      {viewingItem && (
        <EventViewModal item={viewingItem} onClose={closeModal} onEdit={() => { closeModal(); handleOpenEdit(viewingItem); }} />
      )}

      {/* Send Email modal */}
      {sendModalItem && (
        <SendEventModal
          event={sendModalItem}
          onClose={closeSendModal}
          onSent={() => handleEventSent(sendModalItem)}
        />
      )}

      {/* Send History modal */}
      {historyItem && (
        <EventHistoryModal event={historyItem} onClose={() => setHistoryItem(null)} />
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Event</h3>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete this event? The image will also be permanently removed.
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

// ---------- Status badge ----------
function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`badge ${status === 'upcoming' ? 'badge-blue' : 'badge-gray'}`}>
      {status === 'upcoming' ? 'Upcoming' : 'Past'}
    </span>
  );
}

// ---------- Shared action-list builder (card + table) ----------
function buildEventActions(item, { onView, onEdit, onDelete, onSend, onHistory }, sending) {
  return [
    {
      key: 'view',
      label: 'View',
      icon: '👁️',
      onClick: () => onView(item),
    },
    {
      key: 'edit',
      label: 'Edit',
      icon: '✏️',
      onClick: () => onEdit(item),
    },
    onSend && {
      key: 'send',
      label: sending ? 'Sending…' : 'Send Email',
      icon: sending ? '⏳' : '📧',
      onClick: () => onSend(item),
      disabled: sending,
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
      onClick: () => onDelete(item.event_id),
      destructive: true,
    },
  ].filter(Boolean);
}

// ---------- Card Component ----------
function EventCard({ item, isSending, onView, onEdit, onDelete, onSend, onHistory }) {
  const imageSrc = getImageUrl(item);
  const scheduleCount = item.schedules?.length || 0;
  const actions = buildEventActions(item, { onView, onEdit, onDelete, onSend, onHistory }, isSending);

  return (
    <article className="event-card">
      <div className="event-card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={item.event_title} loading="lazy" />
        ) : (
          <div className="image-placeholder">📅</div>
        )}
        <StatusBadge status={item.status} />
      </div>
      <div className="event-card-body">
        <p className="event-card-date">📅 {formatDate(item.event_date)}</p>
        {item.event_location && <p className="event-card-location">📍 {item.event_location}</p>}
        <div className="event-card-title-row">
          <h3 title={item.event_title}>{item.event_title}</h3>
          {/* {isSending && <span className="ev-badge ev-badge-sending">Sending…</span>} */}
        </div>
        <div className="event-card-desc" dangerouslySetInnerHTML={{ __html: item.event_detail || '—' }} />
        {scheduleCount > 0 && (
          <p className="event-card-schedule-count">🗓️ {scheduleCount} schedule item{scheduleCount > 1 ? 's' : ''}</p>
        )}
        <div className="card-actions">
          <ActionsMenu label={`Actions for ${item.event_title}`} actions={actions} />
        </div>
      </div>
    </article>
  );
}

// ---------- Table Component ----------
function EventTable({ eventsList, sortField, sortOrder, onSort, sortIcon, isSending, onView, onEdit, onDelete, onSend, onHistory }) {
  const safeItems = eventsList?.filter(Boolean) || [];
  if (safeItems.length === 0) {
    return <div className="empty-state" style={{ borderRadius: '0.75rem' }}>📭 No events found. Add your first one!</div>;
  }
  return (
    <div className="events-table-wrap">
      <table className="events-table">
        <thead>
          <tr>
            <th className="col-thumb">Image</th>
            <th className="col-title sortable" onClick={() => onSort('event_title')}>
              Title <span className="sort-icon">{sortIcon('event_title')}</span>
            </th>
            <th className="col-location sortable" onClick={() => onSort('event_location')}>
              Location <span className="sort-icon">{sortIcon('event_location')}</span>
            </th>
            <th className="col-date sortable" onClick={() => onSort('event_date')}>
              Date <span className="sort-icon">{sortIcon('event_date')}</span>
            </th>
            <th className="col-schedule">Schedule</th>
            <th className="col-status">Status</th>
            <th className="col-actions-head">Actions</th>
          </tr>
        </thead>
        <tbody>
          {safeItems.map(item => {
            const imageSrc = getImageUrl(item);
            const schedules = item?.schedules || [];
            const sending = isSending(item);
            const actions = buildEventActions(item, { onView, onEdit, onDelete, onSend, onHistory }, sending);
            return (
              <tr key={item.event_id}>
                <td className="col-thumb">
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={item.event_title}
                      loading="lazy"
                      style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6 }}
                    />
                  ) : (
                    <div className="image-placeholder">📅</div>
                  )}
                </td>
                <td className="col-title" title={item.event_title}>
                  {item.event_title}
                  {/* {sending && <span className="ev-badge ev-badge-sending">Sending…</span>} */}
                </td>
                <td className="col-location">{item.event_location || '—'}</td>
                <td className="col-date">{formatDate(item.event_date)}</td>
                <td className="col-schedule">
                  {schedules.length > 0 ? `🗓️ ${schedules.length}` : '—'}
                </td>
                <td className="col-status"><StatusBadge status={item.status} /></td>
                <td className="col-actions">
                  <ActionsMenu label={`Actions for ${item.event_title}`} actions={actions} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Modal Component (Create / Edit) ----------
function EventModal({ editingItem, formData, errors, submitting, onChange, onImageChange, onRemoveExisting, schedules, onSchedulesChange, onSubmit, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Event' : 'New Event'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={onSubmit} className="modal-form" noValidate>
          <EventForm
            formData={formData}
            errors={errors}
            editingItem={editingItem}
            onChange={onChange}
            onImageChange={onImageChange}
            onRemoveExisting={onRemoveExisting}
            schedules={schedules}
            onSchedulesChange={onSchedulesChange}
          />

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

// ---------- View Details Modal (read-only) ----------
function EventViewModal({ item, onClose, onEdit }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const imageSrc = getImageUrl(item);

  return (
    <div className="modal-overlay">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Event Details</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-form">
          {imageSrc && (
            <img src={imageSrc} alt={item.event_title} className="view-modal-image" />
          )}
          <div className="view-modal-meta">
            <StatusBadge status={item.status} />
            <span>📅 {formatDate(item.event_date)}</span>
            {item.event_location && <span>📍 {item.event_location}</span>}
          </div>
          <h3>{item.event_title}</h3>
          <div dangerouslySetInnerHTML={{ __html: item.event_detail || '—' }} />

          {item.schedules?.length > 0 && (
            <div className="view-modal-schedule">
              <h4>Schedule / Agenda</h4>
              <ul className="view-modal-schedule-list">
                {item.schedules.map((s) => (
                  <li key={s.schedule_id}>
                    <div className="view-modal-schedule-row">
                      {s.time_range && <span className="view-modal-schedule-time">{s.time_range}</span>}
                      <span className="view-modal-schedule-title">{s.schedule_title}</span>
                    </div>
                    {s.schedule_details && (
                      <div
                        className="view-modal-schedule-details"
                        dangerouslySetInnerHTML={{ __html: s.schedule_details }}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Close</button>
            <button type="button" className="btn-primary" onClick={onEdit}>Edit</button>
          </div>
        </div>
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
  <div className="events-grid">
    {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
  </div>
);

const TableSkeleton = ({ rows = 6 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['thumb', 'title', 'location', 'date', 'schedule', 'status', 'actions'].map(col => <Shimmer key={col} className="skel-th" />)}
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