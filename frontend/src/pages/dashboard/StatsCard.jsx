/**
 * StatsCard.jsx
 * Reusable stat card for the GPAD admin dashboard.
 *
 * Props
 * ─────
 *  title       string   — metric label
 *  value       number   — current count / value
 *  icon        ReactNode
 *  color       string   — accent hex  (default: #6366f1)
 *  loading     bool     — shows skeleton when true
 *  trend       number   — % change vs last period (+12 / -5).  omit to hide.
 *  sparkline   number[] — up to 7 data points for mini SVG chart. omit to hide.
 *  subtitle    string   — secondary descriptor beneath the value
 *  tooltip     string   — hover tooltip text
 *  href        string   — optional nav link (pass admin path)
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';

// ─── Tiny inline SVG sparkline ────────────────────────────────────────────────
function Sparkline({ data, color }) {
  if (!data || data.length < 2) return null;

  const w = 72, h = 28;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  });

  const polyline = pts.join(' ');
  const area = `0,${h} ${polyline} ${w},${h}`;

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ overflow: 'visible', flexShrink: 0 }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sg-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon
        points={area}
        fill={`url(#sg-${color.replace('#', '')})`}
      />
      <polyline
        points={polyline}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── Trend badge ──────────────────────────────────────────────────────────────
function TrendBadge({ trend }) {
  if (trend === undefined || trend === null) return null;
  const up = trend >= 0;
  return (
    <span
      className={`sc-trend sc-trend--${up ? 'up' : 'down'}`}
      title={`${up ? '+' : ''}${trend}% vs last period`}
    >
      <svg
        viewBox="0 0 10 10"
        width="9"
        height="9"
        fill="currentColor"
        style={{ flexShrink: 0 }}
        aria-hidden="true"
      >
        {up
          ? <path d="M5 1 L9 8 L1 8 Z" />
          : <path d="M5 9 L9 2 L1 2 Z" />}
      </svg>
      {Math.abs(trend)}%
    </span>
  );
}

// ─── Skeleton shimmer ─────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="sc-card sc-card--skeleton" aria-busy="true" aria-label="Loading stat">
      <div className="sc-skeleton sc-skeleton--icon" />
      <div className="sc-body">
        <div className="sc-skeleton sc-skeleton--label" />
        <div className="sc-skeleton sc-skeleton--value" />
      </div>
    </div>
  );
}

// ─── Main card ────────────────────────────────────────────────────────────────
export default function StatsCard({
  title,
  value,
  icon,
  color = '#6366f1',
  loading = false,
  trend,
  sparkline,
  subtitle,
  tooltip,
  href,
}) {
  const [hovered, setHovered] = useState(false);

  if (loading) return <SkeletonCard />;

  const formattedValue =
    typeof value === 'number'
      ? value >= 1_000_000
        ? `${(value / 1_000_000).toFixed(1)}M`
        : value >= 1_000
        ? `${(value / 1_000).toFixed(1)}k`
        : value.toLocaleString()
      : value ?? '—';

  const inner = (
    <div
      className={`sc-card${hovered ? ' sc-card--hovered' : ''}`}
      style={{ '--sc-accent': color, '--sc-accent-bg': `${color}14` }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={tooltip}
    >
      {/* Accent bar */}
      <div className="sc-accent-bar" />

      <div className="sc-inner">
        {/* Icon */}
        <div className="sc-icon-wrap" aria-hidden="true">
          {icon}
        </div>

        {/* Text block */}
        <div className="sc-body">
          <span className="sc-label">{title}</span>
          <div className="sc-value-row">
            <span className="sc-value">{formattedValue}</span>
            <TrendBadge trend={trend} />
          </div>
          {subtitle && <span className="sc-subtitle">{subtitle}</span>}
        </div>

        {/* Sparkline */}
        {sparkline && sparkline.length >= 2 && (
          <div className="sc-sparkline">
            <Sparkline data={sparkline} color={color} />
          </div>
        )}
      </div>
    </div>
  );

  return href ? (
    <Link to={href} style={{ textDecoration: 'none', display: 'block' }}>
      {inner}
    </Link>
  ) : (
    inner
  );
}