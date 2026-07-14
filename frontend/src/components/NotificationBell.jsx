// src/components/NotificationBell.jsx

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/notificationApi';

/**
 * Reusable notification bell + dropdown.
 *
 * Used by both the admin dashboard (MainLayout) and the member-facing
 * Header, driven by the same generic notification API — pass
 * `scope="admin"` or `scope="member"` and, optionally, a map of
 * reference types to route builders so clicking a notification can
 * navigate somewhere relevant (e.g. a pending member's detail page).
 */
const DEFAULT_POLL_MS = 60000;

const iconFor = (type) => {
  if (type?.includes('approved')) return '✅';
  if (type?.includes('blocked')) return '🚫';
  if (type?.includes('registration')) return '📝';
  if (type?.includes('donation')) return '💚';
  if (type?.includes('payment')) return '💳';
  if (type?.includes('message')) return '✉️';
  if (type?.includes('newsletter')) return '📰';
  return '🔔';
};

export const NotificationBell = ({ scope = 'admin', resolveLink, pollMs = DEFAULT_POLL_MS }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await notificationApi.getUnreadCount(scope);
      setUnreadCount(res?.data?.data?.unread_count ?? 0);
    } catch (err) {
      // Silently ignore — the bell simply won't show a badge.
    }
  }, [scope]);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationApi.getNotifications(scope, { per_page: 10 });
      setNotifications(res?.data?.data ?? []);
    } catch (err) {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, pollMs);
    return () => clearInterval(interval);
  }, [fetchUnreadCount, pollMs]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) fetchNotifications();
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await notificationApi.markAsRead(scope, notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        // Ignore — link navigation still proceeds below.
      }
    }

    if (resolveLink && notification.reference) {
      const to = resolveLink(notification.reference, notification);
      if (to) {
        setOpen(false);
        navigate(to);
      }
    }
  };

  const handleMarkAllRead = async (e) => {
    e.stopPropagation();
    try {
      await notificationApi.markAllRead(scope);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      // no-op
    }
  };

  return (
    <div className="notif-bell-wrap" ref={ref}>
      <style>{`
        .notif-bell-wrap { position: relative; }

        .notif-bell-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 10px;
          border: 1px solid rgba(15,42,30,0.1);
          background: transparent;
          cursor: pointer;
          color: inherit;
          transition: background 0.15s ease;
        }

        .notif-bell-btn:hover {
          background: rgba(180,95,6,0.08);
        }

        .notif-bell-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          min-width: 18px;
          height: 18px;
          padding: 0 4px;
          border-radius: 9px;
          background: #b3261e;
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        .notif-dropdown {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          width: 340px;
          max-width: 90vw;
          background: #ffffff;
          border: 1px solid rgba(15,42,30,0.1);
          border-radius: 14px;
          box-shadow: 0 12px 40px rgba(15,42,30,0.14);
          overflow: hidden;
          z-index: 1000;
        }

        .notif-dropdown-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 16px;
          border-bottom: 1px solid rgba(15,42,30,0.08);
        }

        .notif-dropdown-title {
          font-size: 14px;
          font-weight: 700;
          color: #0f1f17;
        }

        .notif-mark-all {
          background: none;
          border: none;
          color: #b45f06;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          padding: 0;
        }

        .notif-mark-all:hover { text-decoration: underline; }

        .notif-list {
          max-height: 360px;
          overflow-y: auto;
        }

        .notif-item {
          display: flex;
          gap: 10px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(15,42,30,0.05);
          cursor: pointer;
          background: #ffffff;
          transition: background 0.15s ease;
        }

        .notif-item:hover { background: #f6f9f7; }

        .notif-item.unread { background: rgba(180,95,6,0.05); }

        .notif-item-icon { font-size: 18px; line-height: 1; flex-shrink: 0; }

        .notif-item-body { flex: 1; min-width: 0; }

        .notif-item-title {
          font-size: 13px;
          font-weight: 700;
          color: #0f1f17;
          margin-bottom: 2px;
        }

        .notif-item-message {
          font-size: 12px;
          color: #475a52;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .notif-item-time {
          font-size: 11px;
          color: #7a8a82;
          margin-top: 4px;
        }

        .notif-unread-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #b45f06;
          flex-shrink: 0;
          margin-top: 5px;
        }

        .notif-empty, .notif-loading {
          padding: 32px 16px;
          text-align: center;
          font-size: 13px;
          color: #7a8a82;
        }
      `}</style>

      <button
        className="notif-bell-btn"
        onClick={toggleOpen}
        aria-label="Notifications"
        title="Notifications"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="notif-bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown-header">
            <span className="notif-dropdown-title">Notifications</span>
            {notifications.some((n) => !n.is_read) && (
              <button className="notif-mark-all" onClick={handleMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {loading && <div className="notif-loading">Loading…</div>}

            {!loading && notifications.length === 0 && (
              <div className="notif-empty">You're all caught up — no notifications yet.</div>
            )}

            {!loading &&
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`notif-item ${n.is_read ? '' : 'unread'}`}
                  onClick={() => handleNotificationClick(n)}
                >
                  <span className="notif-item-icon">{iconFor(n.type)}</span>
                  <div className="notif-item-body">
                    <div className="notif-item-title">{n.title}</div>
                    <div className="notif-item-message">{n.message}</div>
                    <div className="notif-item-time">{n.created_at}</div>
                  </div>
                  {!n.is_read && <span className="notif-unread-dot" />}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;