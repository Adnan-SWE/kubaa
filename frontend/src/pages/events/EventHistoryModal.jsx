/**
 * EventHistoryModal.jsx — "Send History" view for a single event.
 * Shows summary counts + per-recipient delivery log, with retry for failures.
 */
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { eventsApi } from '../../api/eventsApi';

const STATUS_LABEL = { sent: '✅ Sent', failed: '❌ Failed', pending: '⏳ Pending' };

export default function EventHistoryModal({ event, onClose }) {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventsApi.getSendHistory(event.event_id);
      setLogs(res.data?.data || []);
      setSummary(res.data?.summary || null);
    } catch (err) {
      toast.error('Could not load send history.');
    } finally {
      setLoading(false);
    }
  }, [event.event_id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleRetry = async (logId) => {
    setRetryingId(logId);
    try {
      await eventsApi.retryFailedLog(logId);
      toast.success('Retry queued.');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Retry failed.');
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal ev-history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Send History — {event.event_title}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-form">
          {summary && (
            <div className="ev-history-summary">
              <div><strong>{summary.total}</strong><span>Total</span></div>
              <div><strong>{summary.sent}</strong><span>Sent</span></div>
              <div><strong>{summary.failed}</strong><span>Failed</span></div>
              <div><strong>{summary.pending}</strong><span>Pending</span></div>
            </div>
          )}

          {loading && <div className="ev-member-list-empty">Loading…</div>}

          {!loading && logs.length === 0 && (
            <div className="empty-state">📭 This event hasn't been emailed yet.</div>
          )}

          {!loading && logs.length > 0 && (
            <div className="ev-history-table-wrap">
              <table className="ev-history-table">
                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Status</th>
                    <th>Sent At</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <div className="table-title">{log.recipient_name || '—'}</div>
                        <div className="ev-hint">{log.recipient_email}</div>
                      </td>
                      <td>
                        {STATUS_LABEL[log.status] || log.status}
                        {log.status === 'failed' && log.error_message && (
                          <div className="ev-history-error" title={log.error_message}>
                            {log.error_message}
                          </div>
                        )}
                      </td>
                      <td className="col-date">
                        {log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}
                      </td>
                      <td>
                        {log.status === 'failed' && (
                          <button
                            className="btn-outline btn-sm"
                            disabled={retryingId === log.id}
                            onClick={() => handleRetry(log.id)}
                          >
                            {retryingId === log.id ? 'Retrying…' : 'Retry'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}