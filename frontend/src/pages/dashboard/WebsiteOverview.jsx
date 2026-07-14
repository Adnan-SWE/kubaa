/**
 * WebsiteOverview.jsx — "Website Overview" section of the Admin Dashboard.
 */

import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import adminApi from '../../api/adminApi';
import StatsCard from './StatsCard';

// ── Small inline icon set (kept local — mirrors the Icon() helper already
//    used elsewhere on this page, just scoped to this file). ─────────────────
function Icon({ children, size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      style={{ width: size, height: size, flexShrink: 0 }}>
      {children}
    </svg>
  );
}

const ICONS = {
  users:      <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>,
  userCheck:  <Icon><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><polyline points="17 11 19 13 23 9" /></Icon>,
  award:      <Icon><circle cx="12" cy="8" r="6" /><path d="M8.21 13.89 7 22l5-3 5 3-1.21-8.11" /></Icon>,
  userClock:  <Icon><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><circle cx="19" cy="16" r="3" /><path d="M19 15v1.5l1 .5" /></Icon>,
  calendar:   <Icon><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></Icon>,
  calendarUp: <Icon><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><path d="M12 14v4M10 16l2-2 2 2" /></Icon>,
  newspaper:  <Icon><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z" /></Icon>,
  activity:   <Icon><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></Icon>,
  image:      <Icon><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></Icon>,
  video:      <Icon><polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" /></Icon>,
  message:    <Icon><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Icon>,
  badge:      <Icon><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 22 12 19 17 22 15.79 13.88" /></Icon>,
  mail:       <Icon><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 6-10 7L2 6" /></Icon>,
  mailOpen:   <Icon><path d="M21 8V7l-9 6-9-6v1l9 6z" /><path d="M3 8v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8l-9 6-9-6Z" /></Icon>,
  eye:        <Icon><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" /></Icon>,
  inbox:      <Icon><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 12h8M8 16h4" /></Icon>,
};

const PALETTE = [
  '#6366f1', '#0ea5e9', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#3b82f6', '#22c55e', '#a855f7',
];

// ── Skeleton row for list widgets ───────────────────────────────────────────
function SkeletonRows({ count = 4 }) {
  return (
    <div className="wo-list">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="wo-list-item">
          <div className="pa-chart-skeleton wo-avatar" />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="pa-chart-skeleton" style={{ height: 10, width: '65%' }} />
            <div className="pa-chart-skeleton" style={{ height: 9, width: '40%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Generic empty state ─────────────────────────────────────────────────────
function EmptyState({ icon, label }) {
  return (
    <div className="pa-empty" style={{ padding: '1.75rem 0' }}>
      <Icon size={30}>{icon}</Icon>
      <span>{label}</span>
    </div>
  );
}

// ── Error state (for the whole section, if the overview request fails) ─────
function ErrorState({ onRetry }) {
  return (
    <div className="pa-empty" style={{ padding: '2rem 0' }}>
      <Icon size={30}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></Icon>
      <span>Couldn't load the website overview right now.</span>
      <button type="button" className="wo-retry-btn" onClick={onRetry}>Try again</button>
    </div>
  );
}

function timeAgo(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
}

// ── Bar chart (used for both Monthly Registrations and Members by Batch) ───
function BarChart({ data, xKey, yKey, loading, color = '#6366f1', emptyIcon, emptyLabel, valueSuffix = '' }) {
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 });

  if (loading) {
    return <div className="pa-chart-skeleton" style={{ flex: 1, minHeight: 200 }} />;
  }

  if (!data || data.length === 0) {
    return <EmptyState icon={emptyIcon} label={emptyLabel} />;
  }

  const VB_W = 600, VB_H = 240;
  const paddingL = 34, paddingR = 12, paddingT = 16, paddingB = 34;
  const chartW = VB_W - paddingL - paddingR;
  const chartH = VB_H - paddingT - paddingB;

  const maxVal = Math.max(...data.map(d => d[yKey]), 1);
  const barWidth = Math.min(36, (chartW / data.length) * 0.55);
  const gap = chartW / data.length;

  const gridLines = 4;
  const gridStep = Math.max(1, Math.ceil(maxVal / gridLines));

  return (
    <>
      {tooltip.visible && (
        <div className="pa-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>{tooltip.text}</div>
      )}
      <div className="pa-chart-wrap">
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Bar chart">
          {Array.from({ length: gridLines + 1 }, (_, i) => {
            const val = i * gridStep;
            const y = paddingT + chartH - (val / maxVal) * chartH;
            return (
              <g key={i}>
                <line x1={paddingL} y1={y} x2={VB_W - paddingR} y2={y} stroke="var(--border, #e5e7eb)" strokeWidth="1" />
                <text x={paddingL - 6} y={y + 4} textAnchor="end" className="pa-axis-label">{val}</text>
              </g>
            );
          })}

          {data.map((d, i) => {
            const val = d[yKey];
            const barH = Math.max(2, (val / maxVal) * chartH);
            const x = paddingL + gap * i + gap / 2 - barWidth / 2;
            const y = paddingT + chartH - barH;
            return (
              <g key={`${d[xKey]}-${i}`}>
                <rect
                  x={x} y={y} width={barWidth} height={barH} rx="4" ry="4"
                  fill={color} opacity="0.85" style={{ cursor: 'pointer' }}
                  onMouseEnter={(e) => setTooltip({ visible: true, text: `${d[xKey]}: ${val}${valueSuffix}`, x: e.clientX, y: e.clientY - 4 })}
                  onMouseLeave={() => setTooltip(t => ({ ...t, visible: false }))}
                />
                {barH > 20 && (
                  <text x={x + barWidth / 2} y={y - 5} textAnchor="middle" className="pa-axis-label"
                    style={{ fontSize: '9px', fill: color, fontWeight: 700 }}>{val}</text>
                )}
                <text x={x + barWidth / 2} y={paddingT + chartH + (data.length > 14 ? 14 : 20)}
                  textAnchor="middle" className="pa-axis-label"
                  style={{ fontSize: data.length > 14 ? '7.5px' : '9px' }}
                  transform={data.length > 14 ? `rotate(45 ${x + barWidth / 2} ${paddingT + chartH + 10})` : undefined}
                >
                  {String(d[xKey]).length > 8 && data.length <= 14 ? `${String(d[xKey]).slice(0, 7)}…` : d[xKey]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </>
  );
}

// ── Donut chart (used for Members by Membership Type) ──────────────────────
function Donut({ data, nameKey, valueKey, loading, centerLabel = 'Total', emptyIcon, emptyLabel }) {
  const [hovered, setHovered] = useState(null);

  if (loading) {
    return (
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="pa-chart-skeleton" style={{ width: 160, height: 160, borderRadius: '50%', flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[70, 55, 80].map((w, i) => <div key={i} className="pa-chart-skeleton" style={{ height: 14, width: `${w}%` }} />)}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState icon={emptyIcon} label={emptyLabel} />;
  }

  const total = data.reduce((s, d) => s + d[valueKey], 0) || 1;
  const cx = 80, cy = 80, r = 62, inner = 40;
  const TAU = 2 * Math.PI;
  let angle = -Math.PI / 2;

  const slices = data.map((d, i) => {
    const ratio = d[valueKey] / total;
    const start = angle;
    const end = angle + ratio * TAU;
    angle = end;
    const color = PALETTE[i % PALETTE.length];

    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
    const xi1 = cx + inner * Math.cos(start), yi1 = cy + inner * Math.sin(start);
    const xi2 = cx + inner * Math.cos(end), yi2 = cy + inner * Math.sin(end);
    const large = ratio > 0.5 ? 1 : 0;

    const path = ratio >= 0.999
      ? `M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx + r - 0.001} ${cy} Z`
      : `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${xi2} ${yi2} A ${inner} ${inner} 0 ${large} 0 ${xi1} ${yi1} Z`;

    return { ...d, path, color, ratio };
  });

  const active = hovered !== null ? slices[hovered] : null;

  return (
    <div className="pa-donut-wrap">
      <svg className="pa-donut-svg" viewBox="0 0 160 160" aria-label="Donut chart">
        {slices.map((s, i) => (
          <path key={s[nameKey]} d={s.path} fill={s.color}
            opacity={hovered === null || hovered === i ? 0.9 : 0.35}
            style={{ cursor: 'pointer', transition: 'opacity 0.15s' }}
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} />
        ))}
        <text x={cx} y={cy - 5} textAnchor="middle" style={{ fontSize: '1.2rem', fontWeight: 800, fill: 'var(--txt-primary,#111827)' }}>
          {active ? active[valueKey] : total}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" style={{ fontSize: '0.5rem', fill: 'var(--txt-muted,#9ca3af)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {active ? active[nameKey] : centerLabel}
        </text>
      </svg>
      <div className="pa-donut-legend" style={{ flex: '1 1 140px' }}>
        {slices.map((s, i) => (
          <div key={s[nameKey]} className="pa-legend-item"
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            style={{ opacity: hovered === null || hovered === i ? 1 : 0.45, cursor: 'default' }}>
            <span className="pa-legend-dot" style={{ background: s.color }} />
            <span className="pa-legend-name">{s[nameKey]}</span>
            <span className="pa-legend-count">{s[valueKey]}</span>
            <span className="pa-legend-pct">{Math.round(s.ratio * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Panel wrapper (matches .pa-panel already used by Project Analytics) ────
function Panel({ title, subtitle, full, children }) {
  return (
    <div className={`pa-panel${full ? ' pa-panel--full' : ''}`}>
      <div className="pa-panel-header">
        <div>
          <p className="pa-panel-title">{title}</p>
          {subtitle && <p className="pa-panel-subtitle">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// Main section
// ═════════════════════════════════════════════════════════════════════════
export default function WebsiteOverviewSection() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await adminApi.getDashboardOverview();
      setData(res.data?.data ?? null);
    } catch (err) {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) {
    return (
      <section className="dp-section" aria-label="Website overview">
        <div className="dp-section-label">Website Overview</div>
        <div className="pa-panel">
          <ErrorState onRetry={load} />
        </div>
      </section>
    );
  }

  const stats = data?.stats;
  const charts = data?.charts;
  const recent = data?.recent;
  const visitorTrackingAvailable = data?.meta?.visitor_tracking_available;

  const s = (path, fallback = 0) => {
    if (!stats) return fallback;
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), stats) ?? fallback;
  };

  const cards = [
    { key: 'total-members',    title: 'Total Members',              value: s('members.total'),              icon: ICONS.users,     color: PALETTE[0], href: '/admin/members' },
    { key: 'active-members',   title: 'Active Members',             value: s('members.active'),             icon: ICONS.userCheck, color: PALETTE[4], href: '/admin/members' },
    { key: 'lifetime-members', title: 'Lifetime Members',           value: s('members.lifetime'),           icon: ICONS.award,     color: PALETTE[5], href: '/admin/members' },
    { key: 'pending-members',  title: 'Pending Approvals',          value: s('members.pending_approval'),   icon: ICONS.userClock, color: PALETTE[2], href: '/admin/members/pending' },
    { key: 'total-events',     title: 'Total Events',               value: s('events.total'),               icon: ICONS.calendar,  color: PALETTE[1], href: '/admin/events' },
    { key: 'upcoming-events',  title: 'Upcoming Events',            value: s('events.upcoming'),            icon: ICONS.calendarUp,color: PALETTE[9], href: '/admin/events' },
    { key: 'total-news',       title: 'Total News',                 value: s('news.total'),                 icon: ICONS.newspaper, color: PALETTE[7], href: '/admin/news' },
    { key: 'total-activities', title: 'Total Activities',           value: s('activities.total'),           icon: ICONS.activity,  color: PALETTE[3], href: '/admin/activities' },
    { key: 'gallery-albums',   title: 'Gallery Albums',             value: s('gallery.albums'),             icon: ICONS.image,     color: PALETTE[6], href: '/admin/galleries' },
    { key: 'gallery-photos',   title: 'Total Photos',               value: s('gallery.photos'),             icon: ICONS.image,     color: PALETTE[6], href: '/admin/galleries' },
    { key: 'total-videos',     title: 'Total Videos',               value: s('videos.total'),               icon: ICONS.video,     color: PALETTE[9], href: '/admin/galleries/videos' },
    { key: 'total-messages',   title: 'Total Messages',             value: s('messages.total'),             icon: ICONS.message,   color: PALETTE[10],href: '/admin/messages' },
    { key: 'committee',        title: 'Committee Members',          value: s('committee_members.total'),    icon: ICONS.badge,     color: PALETTE[11],href: '/admin/committee-sessions' },
    { key: 'newsletter',       title: 'Newsletter Subscribers',     value: s('newsletter_subscribers.total'),icon: ICONS.mail,      color: PALETTE[8], href: '/admin/newsletters', tooltip: 'Active, approved members with a usable email on file' },
    { key: 'contact-total',    title: 'Contact Messages',           value: s('contact_messages.total'),     icon: ICONS.mailOpen,  color: PALETTE[0], href: '/admin/contact-messages', subtitle: stats ? `${s('contact_messages.unread')} unread` : undefined },
  ];

  const monthly = charts?.monthly_registrations ?? [];
  const byBatch = charts?.members_by_batch ?? [];
  const byType  = charts?.members_by_type ?? [];

  return (
    <>
      {/* ── KPI Cards ────────────────────────────────────────────────────── */}
      <section className="dp-section" aria-label="Website statistics">
        <div className="dp-section-label">Website Overview</div>
        <div className="dp-grid dp-grid--kpi">
          {cards.map(c => (
            <StatsCard
              key={c.key}
              title={c.title}
              value={loading ? 0 : c.value}
              icon={c.icon}
              color={c.color}
              loading={loading}
              subtitle={c.subtitle}
              tooltip={c.tooltip}
              href={c.href}
            />
          ))}
        </div>
      </section>

      {/* ── Charts ───────────────────────────────────────────────────────── */}
      <section className="dp-section" aria-label="Website analytics">
        <div className="dp-section-label">Website Analytics</div>
        <div className="pa-charts-grid">

          <Panel title="Monthly Member Registrations" subtitle="New members over the last 12 months">
            <BarChart
              data={monthly} xKey="label" yKey="count" loading={loading}
              color="#6366f1" emptyIcon={<><path d="M3 3h18v18H3z" /><path d="M3 9h18M9 21V9" /></>}
              emptyLabel="No registration data available yet."
            />
          </Panel>

          <Panel title="Members by Membership Type" subtitle="Regular vs. Lifetime membership split">
            <Donut
              data={byType} nameKey="type" valueKey="count" loading={loading}
              centerLabel="Members"
              emptyIcon={<><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" /></>}
              emptyLabel="No membership data available yet."
            />
          </Panel>

          <Panel title="Members by Batch" subtitle="Alumni distribution across batches" full>
            <BarChart
              data={byBatch} xKey="batch" yKey="count" loading={loading}
              color="#0ea5e9" emptyIcon={<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 9h6v6H9z" /></>}
              emptyLabel="No batch data available yet."
            />
          </Panel>

        </div>
      </section>

      {/* ── Recent-activity widgets ──────────────────────────────────────── */}
      <section className="dp-section" aria-label="Recent website activity">
        <div className="dp-section-label">Recent Activity</div>
        <div className="pa-charts-grid wo-widgets-grid">

          <Panel title="Recent Member Registrations" subtitle="Latest members to join">
            {loading ? <SkeletonRows /> : (recent?.members?.length ? (
              <div className="wo-list">
                {recent.members.map(m => (
                  <Link key={m.id} to={`/admin/members/${m.id}`} className="wo-list-item">
                    {m.photo
                      ? <img src={m.photo} alt="" className="wo-avatar wo-avatar-img" />
                      : <div className="wo-avatar wo-avatar-initials">{initials(m.name)}</div>}
                    <div className="wo-list-body">
                      <span className="wo-list-title">{m.name}</span>
                      <span className="wo-list-meta">{m.batch ? `Batch ${m.batch}` : m.student_id || '—'}</span>
                    </div>
                    <span className="wo-list-time">{timeAgo(m.registered_at)}</span>
                  </Link>
                ))}
              </div>
            ) : <EmptyState icon={<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></>} label="No members registered yet." />)}
          </Panel>

          <Panel title="Recently Published News" subtitle="Latest articles on the site">
            {loading ? <SkeletonRows /> : (recent?.news?.length ? (
              <div className="wo-list">
                {recent.news.map(n => (
                  <Link key={n.id} to={n.slug ? `/news/${n.slug}` : '/admin/news'} className="wo-list-item">
                    {n.image_url
                      ? <img src={n.image_url} alt="" className="wo-avatar wo-avatar-img" style={{ borderRadius: 8 }} />
                      : <div className="wo-avatar wo-avatar-initials" style={{ borderRadius: 8 }}>{ICONS.newspaper}</div>}
                    <div className="wo-list-body">
                      <span className="wo-list-title">{n.title}</span>
                      <span className="wo-list-meta">{n.published_date ? new Date(n.published_date).toLocaleDateString() : '—'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <EmptyState icon={<><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Z" /></>} label="No news published yet." />)}
          </Panel>

          <Panel title="Upcoming Events" subtitle="What's scheduled next">
            {loading ? <SkeletonRows /> : (recent?.upcoming_events?.length ? (
              <div className="wo-list">
                {recent.upcoming_events.map(e => (
                  <Link key={e.id} to="/admin/events" className="wo-list-item">
                    {e.image_url
                      ? <img src={e.image_url} alt="" className="wo-avatar wo-avatar-img" style={{ borderRadius: 8 }} />
                      : <div className="wo-avatar wo-avatar-initials" style={{ borderRadius: 8 }}>{ICONS.calendar}</div>}
                    <div className="wo-list-body">
                      <span className="wo-list-title">{e.title}</span>
                      <span className="wo-list-meta">{e.location || '—'}</span>
                    </div>
                    <span className="wo-list-time">{e.date ? new Date(e.date).toLocaleDateString() : '—'}</span>
                  </Link>
                ))}
              </div>
            ) : <EmptyState icon={<><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /></>} label="No upcoming events scheduled." />)}
          </Panel>

          <Panel title="Latest Contact Messages" subtitle="Newest inbound enquiries">
            {loading ? <SkeletonRows /> : (recent?.contact_messages?.length ? (
              <div className="wo-list">
                {recent.contact_messages.map(c => (
                  <Link key={c.id} to="/admin/contact-messages" className="wo-list-item">
                    <div className="wo-avatar wo-avatar-initials">{initials(c.name)}</div>
                    <div className="wo-list-body">
                      <span className="wo-list-title">
                        {c.name}
                        {!c.is_read && <span className="wo-badge wo-badge-new">New</span>}
                      </span>
                      <span className="wo-list-meta">{c.excerpt}</span>
                    </div>
                    <span className="wo-list-time">{timeAgo(c.created_at)}</span>
                  </Link>
                ))}
              </div>
            ) : <EmptyState icon={<><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></>} label="No contact messages yet." />)}
          </Panel>

          <Panel title="Recent Newsletter Subscribers" subtitle="Newest members eligible for newsletters">
            {loading ? <SkeletonRows /> : (recent?.newsletter_subscribers?.length ? (
              <div className="wo-list">
                {recent.newsletter_subscribers.map(m => (
                  <div key={m.id} className="wo-list-item wo-list-item--static">
                    <div className="wo-avatar wo-avatar-initials">{initials(m.name)}</div>
                    <div className="wo-list-body">
                      <span className="wo-list-title">{m.name}</span>
                      <span className="wo-list-meta">{m.email}</span>
                    </div>
                    <span className="wo-list-time">{timeAgo(m.registered_at)}</span>
                  </div>
                ))}
              </div>
            ) : <EmptyState icon={<><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 6-10 7L2 6" /></>} label="No newsletter-eligible members yet." />)}
          </Panel>

          <Panel title="Recent Activities" subtitle="Latest alumni activities posted">
            {loading ? <SkeletonRows /> : (recent?.activities?.length ? (
              <div className="wo-list">
                {recent.activities.map(a => (
                  <Link key={a.id} to="/admin/activities" className="wo-list-item">
                    {a.image_url
                      ? <img src={a.image_url} alt="" className="wo-avatar wo-avatar-img" style={{ borderRadius: 8 }} />
                      : <div className="wo-avatar wo-avatar-initials" style={{ borderRadius: 8 }}>{ICONS.activity}</div>}
                    <div className="wo-list-body">
                      <span className="wo-list-title">{a.title}</span>
                      <span className="wo-list-meta">{a.date ? new Date(a.date).toLocaleDateString() : '—'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <EmptyState icon={<><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></>} label="No activities posted yet." />)}
          </Panel>

        </div>
      </section>
    </>
  );
}