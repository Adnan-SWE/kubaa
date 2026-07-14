import { useState, useCallback, useEffect } from 'react';
import { contactApi } from '../../api/contactApi';
import { useCrud } from '../../hooks/useCrud';
import { toast } from 'react-toastify';
import './Contact.css';

// ── SVG Icons (stroke width 1.5, matching project style) ─────────
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  // Stats
  inbox: (
    <IconContext size={22}>
      <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="22,7 12,13 2,7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  unread: (
    <IconContext size={22}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M12 8v4l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  starred: (
    <IconContext size={22}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
    </IconContext>
  ),
  read: (
    <IconContext size={22}>
      <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="22,7 12,13 2,7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="20,4 12,13 4,4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  // Actions
  reply: (
    <IconContext>
      <path d="M3 10v3h3l4-4-4-4H3v3h3l4 4-4 4H3v3h3l4-4-4-4H3z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M21 10v-3h-3l-4 4 4 4h3v-3h-3l-4-4 4-4h3z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  call: (
    <IconContext>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  starOutline: (
    <IconContext>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
    </IconContext>
  ),
  starFilled: (
    <IconContext>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </IconContext>
  ),
  delete: (
    <IconContext>
      <path d="M4 7h16M10 11v6M14 11v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M6 7h12l-1 13H7L6 7z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M9 4h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  search: (
    <IconContext size={16}>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="15" y1="15" x2="21" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  empty: (
    <IconContext size={48}>
      <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="22,7 12,13 2,7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="5" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
};

// ── Helper functions ──────────────────────────────────────────────
function fmtDate(iso) {
  if (!iso) return '—';
  const now = new Date();
  const date = new Date(iso);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

// ── Shimmer Skeletons (unchanged – they use CSS shimmer, no emojis) ──
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

const StatsSkeleton = () => (
  <div className="stats-grid">
    {[1, 2, 3, 4].map(i => (
      <div key={i} className="stat-card">
        <div className="stat-icon"><Shimmer className="stat-emoji-shimmer" style={{ width: '1.5rem', height: '1.5rem' }} /></div>
        <div>
          <Shimmer className="stat-label-shimmer" style={{ width: '50px', height: '0.7rem', marginBottom: '0.2rem' }} />
          <Shimmer className="stat-value-shimmer" style={{ width: '35px', height: '1.25rem' }} />
        </div>
      </div>
    ))}
  </div>
);

const MessageSkeleton = () => (
  <div className="message-item skeleton">
    <div className="message-avatar"><Shimmer style={{ width: '2.5rem', height: '2.5rem', borderRadius: '50%' }} /></div>
    <div className="message-content">
      <div className="message-header">
        <div className="sender-info">
          <Shimmer style={{ width: '120px', height: '0.875rem' }} />
          <Shimmer style={{ width: '150px', height: '0.7rem' }} />
        </div>
        <Shimmer style={{ width: '60px', height: '0.7rem' }} />
      </div>
      <Shimmer style={{ width: '200px', height: '0.8rem', marginBottom: '0.2rem' }} />
      <Shimmer style={{ width: '80%', height: '0.75rem' }} />
    </div>
    <div className="message-actions">
      <Shimmer style={{ width: '2rem', height: '2rem', borderRadius: '0.375rem' }} />
      <Shimmer style={{ width: '2rem', height: '2rem', borderRadius: '0.375rem' }} />
      <Shimmer style={{ width: '2rem', height: '2rem', borderRadius: '0.375rem' }} />
      <Shimmer style={{ width: '2rem', height: '2rem', borderRadius: '0.375rem' }} />
    </div>
  </div>
);

const MessagesListSkeleton = ({ count = 5 }) => (
  <div className="messages-list">
    {Array.from({ length: count }).map((_, i) => (
      <MessageSkeleton key={i} />
    ))}
  </div>
);

// ── Main Component ────────────────────────────────────────────────
export default function Contact() {
  const {
    items: messages,
    meta,
    loading,
    fetchData,
    deleteItem,
    updateItem,
    setParams,
    params,
  } = useCrud(contactApi, {
    defaultParams: {
      page: 1,
      per_page: 10,
      search: '',
      sort_field: 'created_at',
      sort_order: 'desc',
    },
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const total = meta?.total || 0;
  const unreadCount = messages.filter(m => !m.is_read).length;
  const starredCount = messages.filter(m => m.is_starred).length;
  const resolvedCount = messages.filter(m => m.is_read).length;

  const stats = [
    { label: 'Inbox', value: total, icon: Icons.inbox },
    { label: 'Unread', value: unreadCount, icon: Icons.unread },
    { label: 'Starred', value: starredCount, icon: Icons.starred },
    { label: 'Read', value: resolvedCount, icon: Icons.read },
  ];

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setParams(prev => ({ ...prev, search: searchTerm, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, setParams]);

  const toggleStar = async (id, currentStarred) => {
    try {
      await updateItem(id, { is_starred: !currentStarred });
      toast.success(currentStarred ? 'Removed star' : 'Starred');
      fetchData();
    } catch {
      toast.error('Failed to update star');
    }
  };

  const markAsRead = async (id, isRead) => {
    if (isRead) return;
    try {
      await updateItem(id, { is_read: true });
      fetchData();
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    setDeletingId(id);
    try {
      await deleteItem(id);
      toast.success('Message deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete');
    } finally {
      setDeletingId(null);
    }
  };

  const handleReply = (email, name) => {
    window.location.href = `mailto:${email}?subject=Re: Your inquiry`;
  };

  const handleCall = (mobile) => {
    if (mobile) window.location.href = `tel:${mobile}`;
    else toast.info('No phone number provided');
  };

  return (
    <div className="contact-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2>Contact Inquiries</h2>
          <p className="text-muted">Manage incoming messages from the website contact form.</p>
        </div>
      </div>

      {/* Stats with skeleton */}
      {loading && !messages.length ? (
        <StatsSkeleton />
      ) : (
        <div className="stats-grid">
          {stats.map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon">{s.icon}</div>
              <div>
                <p className="stat-label">{s.label}</p>
                <p className="stat-value" style={{textAlign: 'center'}}>{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">{Icons.search}</span>
          <input
            type="text"
            placeholder="Search by name, email, subject or message…"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {/* Messages list or skeleton */}
      {loading && !messages.length ? (
        <MessagesListSkeleton count={5} />
      ) : (
        <div className="messages-list">
          {messages.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">{Icons.empty}</span>
              <span>No messages found</span>
            </div>
          ) : (
            messages.map(msg => (
              <div
                key={msg.id}
                className={`message-item ${!msg.is_read ? 'unread' : ''}`}
                onClick={() => markAsRead(msg.id, msg.is_read)}
              >
                <div className="message-avatar">{getInitials(msg.name)}</div>
                <div className="message-content">
                  <div className="message-header">
                    <div className="sender-info">
                      <span className={`sender-name ${!msg.is_read ? 'bold' : ''}`}>{msg.name}</span>
                      <span className="sender-email">{msg.email}</span>
                      {msg.is_starred && <span className="star-indicator">{Icons.starFilled}</span>}
                      {!msg.is_read && <span className="unread-badge">New</span>}
                    </div>
                    <span className="message-time">{fmtDate(msg.created_at)}</span>
                  </div>
                  <p className={`message-subject ${!msg.is_read ? 'bold' : ''}`}>{msg.subject}</p>
                  <p className="message-preview">{msg.message?.slice(0, 120)}...</p>
                </div>
                <div className="message-actions">
                  <button
                    className="icon-btn"
                    title="Reply"
                    onClick={(e) => { e.stopPropagation(); handleReply(msg.email, msg.name); }}
                  >{Icons.reply}</button>
                  <button
                    className="icon-btn"
                    title="Call"
                    onClick={(e) => { e.stopPropagation(); handleCall(msg.mobile); }}
                  >{Icons.call}</button>
                  <button
                    className="icon-btn delete-btn"
                    title="Delete"
                    onClick={(e) => { e.stopPropagation(); deleteMessage(msg.id); }}
                    disabled={deletingId === msg.id}
                  >{Icons.delete}</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && !loading && (
        <div className="pagination" style={{ marginTop: '1.5rem' }}>
          <div className="pagination-btns">
            <button
              className="page-btn"
              disabled={meta.current_page === 1}
              onClick={() => setParams(prev => ({ ...prev, page: prev.page - 1 }))}
            >‹</button>
            {Array.from({ length: Math.min(5, meta.last_page) }, (_, i) => {
              let pageNum;
              if (meta.last_page <= 5) pageNum = i + 1;
              else if (meta.current_page <= 3) pageNum = i + 1;
              else if (meta.current_page >= meta.last_page - 2) pageNum = meta.last_page - 4 + i;
              else pageNum = meta.current_page - 2 + i;
              return (
                <button
                  key={pageNum}
                  className={`page-btn ${pageNum === meta.current_page ? 'active' : ''}`}
                  onClick={() => setParams(prev => ({ ...prev, page: pageNum }))}
                >{pageNum}</button>
              );
            })}
            <button
              className="page-btn"
              disabled={meta.current_page === meta.last_page}
              onClick={() => setParams(prev => ({ ...prev, page: prev.page + 1 }))}
            >›</button>
          </div>
        </div>
      )}
    </div>
  );
}