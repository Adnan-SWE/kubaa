/**
 * SendEventModal.jsx — "Send Email" modal for a single event.
 *
 * Mirrors SendNewsletterModal.jsx structure/behavior (recipient picker,
 * infinite-scroll member list, summary bar, preview toggle) adapted for
 * Events: no PDF attachment, preview shows the event image/date/location
 * and a "View Event Details" CTA instead of a PDF link.
 *
 * Props: { event, onClose, onSent } — matches the parent wiring in
 * Events.jsx from day one (this is the exact contract the newsletter
 * version originally shipped with a mismatch on — onConfirm/onCancel/sending
 * vs. newsletter/onClose — which silently broke the close button there).
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import { eventsApi } from '../../api/eventsApi';

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

export default function SendEventModal({ event, onClose, onSent }) {
  const [recipientType, setRecipientType] = useState('all'); // all | selected | single
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState([]);
  const [summary, setSummary] = useState(null); // { total, with_email, without_email }
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [singleId, setSingleId] = useState(null);

  const [subject, setSubject] = useState(`New Event: ${event.event_title}`);
  const [message, setMessage] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null); // { recipients, skipped } after a successful queue
  const [errors, setErrors] = useState({});

  const debounceRef = useRef(null);
  const listRef = useRef(null);
  const requestIdRef = useRef(0);

  // ── Fetch a page of members for the picker (only needed for selected/single).
  // Page 1 replaces the list (new search/filter); later pages append, which
  // is what lets the list keep growing as the user scrolls instead of being
  // capped at whatever the first page returned.
  const fetchMembers = useCallback(async (q, pageToLoad) => {
    const requestId = ++requestIdRef.current;
    pageToLoad === 1 ? setLoadingMembers(true) : setLoadingMore(true);

    try {
      const res = await eventsApi.getMembersForSelection({ search: q, per_page: 30, page: pageToLoad });
      if (requestId !== requestIdRef.current) return; // stale response from an older search/scroll

      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      const meta = res.data?.meta || {};

      setMembers((prev) => (pageToLoad === 1 ? rows : [...prev, ...rows]));
      setSummary(res.data?.summary || null);
      setHasMore((meta.current_page || pageToLoad) < (meta.last_page || pageToLoad));
      setPage(pageToLoad);
    } catch (err) {
      toast.error('Could not load members.');
      if (pageToLoad === 1) setMembers([]);
    } finally {
      setLoadingMembers(false);
      setLoadingMore(false);
    }
  }, []);

  const loadMore = useCallback(() => {
    if (loadingMembers || loadingMore || !hasMore) return;
    fetchMembers(search, page + 1);
  }, [fetchMembers, search, page, hasMore, loadingMembers, loadingMore]);

  // Reset to page 1 whenever the search term or recipient type changes.
  useEffect(() => {
    if (recipientType === 'all') return;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      listRef.current?.scrollTo({ top: 0 });
      fetchMembers(search, 1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search, recipientType, fetchMembers]);

  // Fetch summary stats once up front (independent of recipient type / search)
  // so the total/with-email/without-email counts are visible immediately,
  // even before the user switches away from "All Members".
  useEffect(() => {
    (async () => {
      try {
        const res = await eventsApi.getMembersForSelection({ per_page: 1, page: 1 });
        setSummary(res.data?.summary || null);
      } catch {
        // Non-critical — the picker still works without the summary bar.
      }
    })();
  }, []);

  // Infinite scroll: load the next page when the user nears the bottom.
  const handleListScroll = (e) => {
    const el = e.target;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) {
      loadMore();
    }
  };

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // ── Selection helpers ────────────────────────────────────────────────────
  const toggleMember = (member) => {
    if (!member.has_email) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(member.member_id) ? next.delete(member.member_id) : next.add(member.member_id);
      return next;
    });
  };

  const selectAllLoaded = () =>
    setSelectedIds(new Set(members.filter((m) => m.has_email).map((m) => m.member_id)));
  const deselectAll = () => setSelectedIds(new Set());

  // ── Submit ────────────────────────────────────────────────────────────────
  const canSubmit = () => {
    if (!subject.trim()) return false;
    if (recipientType === 'selected') return selectedIds.size > 0;
    if (recipientType === 'single') return !!singleId;
    return true;
  };

  const handleSend = async () => {
    if (!canSubmit() || sending) return;
    setSending(true);
    setErrors({});

    const payload = {
      recipient_type: recipientType,
      subject,
      message: message || undefined,
      ...(recipientType === 'selected' ? { member_ids: Array.from(selectedIds) } : {}),
      ...(recipientType === 'single' ? { member_id: singleId } : {}),
    };

    try {
      const res = await eventsApi.send(event.event_id, payload);
      toast.success('Event send has been queued.');
      setResult({ recipients: res.data?.recipients, skipped: res.data?.skipped });
      onSent?.();
    } catch (err) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors);
      } else {
        toast.error(err.response?.data?.message || 'Failed to queue event send.');
      }
    } finally {
      setSending(false);
    }
  };

  const selectedMember = members.find((m) => m.member_id === singleId);

  return (
    <div className="modal-overlay">
      <div className="modal ev-send-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Send “{event.event_title}” by Email</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {result ? (
          // ── Post-send summary ────────────────────────────────────────────
          <div className="modal-form">
            <div className="ev-send-summary">
              <p><strong>{result.recipients}</strong> email(s) queued for sending.</p>
              {result.skipped > 0 && (
                <p className="ev-send-skipped">{result.skipped} recipient(s) skipped (no valid email on file).</p>
              )}
              <p className="ev-hint">Delivery happens in the background — check Send History for progress.</p>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-primary" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <div className="modal-form">
            {/* Recipient options */}
            <div className="form-group">
              <label>Send To</label>
              <div className="ev-recipient-options">
                {[
                  ['all', 'All Members'],
                  ['selected', 'Selected Members'],
                  ['single', 'Single Member'],
                ].map(([value, label]) => (
                  <label key={value} className="ev-radio-option">
                    <input
                      type="radio"
                      name="recipient_type"
                      checked={recipientType === value}
                      onChange={() => {
                        setRecipientType(value);
                        setSearch('');
                        setSelectedIds(new Set());
                        setSingleId(null);
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {/* Member summary stats — visible regardless of recipient type */}
            {summary && (
              <div className="ev-member-summary">
                <div>
                  <strong>{summary.total.toLocaleString()}</strong>
                  <span>Total Members</span>
                </div>
                <div>
                  <strong>{summary.with_email.toLocaleString()}</strong>
                  <span>With Email</span>
                </div>
                <div className={summary.without_email > 0 ? 'ev-summary-warn' : ''}>
                  <strong>{summary.without_email.toLocaleString()}</strong>
                  <span>Without Email</span>
                </div>
              </div>
            )}

            {/* Member picker (selected / single) */}
            {recipientType !== 'all' && (
              <div className="form-group">
                <label>
                  {recipientType === 'single' ? 'Find member' : 'Search & select members'}
                </label>
                <input
                  type="text"
                  placeholder="Search by name, membership ID, email, or batch…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {recipientType === 'selected' && (
                  <div className="ev-select-actions">
                    <button type="button" className="btn-outline btn-sm" onClick={selectAllLoaded}>
                      Select All Loaded
                    </button>
                    <button type="button" className="btn-outline btn-sm" onClick={deselectAll}>
                      Deselect All
                    </button>
                    <span className="ev-select-count">{selectedIds.size} selected</span>
                  </div>
                )}

                <div className="ev-member-list" ref={listRef} onScroll={handleListScroll}>
                  {loadingMembers && <div className="ev-member-list-empty">Loading…</div>}
                  {!loadingMembers && members.length === 0 && (
                    <div className="ev-member-list-empty">No members found.</div>
                  )}
                  {!loadingMembers && members.map((m) => (
                    <label
                      key={m.member_id}
                      className={`ev-member-row${!m.has_email ? ' ev-member-row-disabled' : ''}`}
                      title={!m.has_email ? 'No email on file — cannot be selected' : undefined}
                    >
                      {recipientType === 'selected' ? (
                        <input
                          type="checkbox"
                          checked={selectedIds.has(m.member_id)}
                          disabled={!m.has_email}
                          onChange={() => toggleMember(m)}
                        />
                      ) : (
                        <input
                          type="radio"
                          name="single_member"
                          checked={singleId === m.member_id}
                          disabled={!m.has_email}
                          onChange={() => setSingleId(m.member_id)}
                        />
                      )}
                      <span className="ev-member-name">{m.name}</span>
                      <span className="ev-member-meta">{m.student_id} · {m.batch}</span>
                      <span className="ev-member-email">
                        {m.email || <em className="ev-no-email">No email on file</em>}
                      </span>
                    </label>
                  ))}

                  {loadingMore && <div className="ev-member-list-loading">Loading more…</div>}
                </div>

                {!loadingMembers && (
                  <p className="ev-hint">
                    Showing {members.length.toLocaleString()}
                    {summary ? ` of ${summary.total.toLocaleString()}` : ''} eligible member{members.length === 1 ? '' : 's'}
                    {hasMore ? ' — scroll for more' : ''}.
                  </p>
                )}

                {recipientType === 'single' && selectedMember && (
                  <p className="ev-hint">Selected: {selectedMember.name} ({selectedMember.email})</p>
                )}
              </div>
            )}

            {/* Content */}
            <div className="form-group">
              <label>Email Subject <span className="required-star">*</span></label>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} />
              {errors.subject && <span className="error">{errors.subject[0]}</span>}
            </div>

            <div className="form-group">
              <label>Message (optional)</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a short note for recipients…"
              />
              {errors.message && <span className="error">{errors.message[0]}</span>}
            </div>

            <button type="button" className="ev-preview-toggle" onClick={() => setShowPreview((p) => !p)}>
              {showPreview ? 'Hide preview ▲' : 'Show preview ▼'}
            </button>

            {showPreview && (
              <div className="ev-email-preview">
                <p className="ev-preview-subject">{subject || '(no subject)'}</p>
                <p className="ev-preview-meta">
                  📅 {formatDate(event.event_date)}
                  {event.event_location ? ` · 📍 ${event.event_location}` : ''}
                </p>
                <p className="ev-preview-body">
                  Dear [Recipient Name],<br /><br />
                  {message || <em>(no custom message)</em>}
                  <br /><br />
                  <span className="ev-preview-btn">View Event Details</span>
                </p>
              </div>
            )}

            <div className="modal-actions">
              <button type="button" className="btn-outline" onClick={onClose} disabled={sending}>
                Cancel
              </button>
              <button type="button" className="btn-primary" onClick={handleSend} disabled={!canSubmit() || sending}>
                {sending ? (<><span className="btn-spinner" /> Queuing…</>) : 'Send'} 
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}