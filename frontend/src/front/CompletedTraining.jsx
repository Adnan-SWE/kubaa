/**
 * CompletedTraining.jsx  (frontend public page — route: /completed-training)
 *
 * Enhanced with:
 *   - Table view only (card view removed)
 *   - Details modal with full training information.
 *   - Responsive table (mobile: stacked cards).
 *
 * Fetches ALL trainings from GET /api/public/trainings?per_page=200
 * Filters to show only COMPLETED (start_date < now).
 *
 * ─── BACKEND ROUTE REQUIRED ─────────────────────────────────────────────
 * In api.php inside Route::prefix('public')->group(...):
 *   Route::get('trainings', [TrainingController::class, 'index']);
 */
import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";

/* ─── API base ───────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens ────────────────────────────────────────────────────── */
const T = {
  bg: "#f6f9f7",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#eef4f0",
  border: "rgba(15,42,30,0.08)",
  borderMid: "rgba(15,42,30,0.14)",
  accent: "#1f8a4c",
  accentDim: "#176b3a",
  accentGlow: "rgba(31,138,76,0.14)",
  accentSubtle: "rgba(31,138,76,0.07)",
  textPrimary: "#0f1f17",
  textSec: "#475a52",
  textMuted: "#7a8a82",
  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
};

/* ─── Helpers ───────────────────────────────────────────────────────────── */
function stripHtml(html, maxLen = 155) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  const text = (div.textContent || div.innerText || "").trim();
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function getYear(dateStr) {
  if (!dateStr) return null;
  try {
    return new Date(dateStr).getFullYear();
  } catch {
    return null;
  }
}

function isCompleted(t) {
  if (!t?.start_date) return false;
  return new Date(t.start_date) < new Date();
}

/* ─── Training details modal ────────────────────────────────────────────── */
function TrainingModal({ training, onClose }) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Prevent body scroll when modal open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  if (!training) return null;

  const title = training.title ?? "Untitled Training";
  const description = training.description ?? "";
  const rawDescription = training.description ?? "";
  const dateLabel = formatDate(training.start_date);
  const year = getYear(training.start_date);
  const trainerName = training.trainer?.name ?? null;
  const batch = training.batch ?? null;

  return (
    <div className="ct-modal-overlay" onClick={onClose}>
      <div className="ct-modal" onClick={(e) => e.stopPropagation()}>
        <button className="ct-modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {/* Top accent bar */}
        <div className="ct-modal-bar" />

        <div className="ct-modal-body">
          {/* Header: badge + title */}
          <div className="ct-modal-header">
            <div className="ct-modal-badges">
              <span className="badge-completed">✓ Completed</span>
              {batch && <span className="ct-batch-pill">Batch {batch}</span>}
              {year && <span className="ct-year-badge">{year}</span>}
            </div>
            <h2 className="ct-modal-title">{title}</h2>
          </div>

          {/* Full description (HTML rendered) */}
          {rawDescription && (
            <div
              className="ct-modal-description"
              dangerouslySetInnerHTML={{ __html: rawDescription }}
            />
          )}

          {/* Metadata */}
          <div className="ct-modal-meta">
            <div className="ct-meta-row">
              <span className="ct-meta-icon">📅</span>
              <span className="ct-meta-label">Completed on:</span>
              <span className="ct-meta-value">{dateLabel}</span>
            </div>
            {trainerName && (
              <div className="ct-meta-row">
                <span className="ct-meta-icon">👨‍🏫</span>
                <span className="ct-meta-label">Trainer:</span>
                <span className="ct-meta-value">{trainerName}</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="ct-modal-actions">
            <Link to="/next-training" className="gw-btn-primary">
              View Upcoming Trainings ↗
            </Link>
            <Link to="/registration" className="gw-btn-ghost">
              Register Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Table View Row ───────────────────────────────────────────────────── */
function TableRow({ training, onOpenModal }) {
  const title = training.title ?? "Untitled Training";
  const description = stripHtml(training.description, 90);
  const year = getYear(training.start_date);
  const dateLabel = formatDate(training.start_date);
  const trainerName = training.trainer?.name ?? null;
  // Use a placeholder if no image; training model doesn't have image_url,
  // but we keep the structure for future use.
  const imageUrl = training.image_url ?? null;

  return (
    <tr className="ct-table-row" onClick={() => onOpenModal(training)}>
      <td data-label="Image" className="ct-table-img-cell">
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="ct-table-img" />
        ) : (
          <div className="ct-table-img-placeholder">🎓</div>
        )}
      </td>
      <td data-label="Title" className="ct-table-title">
        <strong>{title}</strong>
        {trainerName && <div className="ct-table-trainer">by {trainerName}</div>}
       </td>
      <td data-label="Description" className="ct-table-desc">
        {description || "—"}
       </td>
      <td data-label="Completed" className="ct-table-date">
        {dateLabel}
       </td>
      <td data-label="Status" className="ct-table-status">
        <span className="badge-completed">Completed</span>
       </td>
      <td data-label="Action" className="ct-table-action">
        <button
          className="ct-view-details-btn"
          onClick={(e) => {
            e.stopPropagation();
            onOpenModal(training);
          }}
        >
          View Details →
        </button>
       </td>
    </tr>
  );
}

/* ─── Table Skeleton ────────────────────────────────────────────────────── */
function TableSkeleton() {
  return (
    <div className="ct-table-skeleton">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="ct-table-row-skeleton">
          <div className="gw-skeleton" style={{ width: 48, height: 48, borderRadius: 8 }} />
          <div className="gw-skeleton" style={{ flex: 2, height: 20 }} />
          <div className="gw-skeleton" style={{ flex: 3, height: 16 }} />
          <div className="gw-skeleton" style={{ width: 100, height: 16 }} />
          <div className="gw-skeleton" style={{ width: 80, height: 24, borderRadius: 20 }} />
          <div className="gw-skeleton" style={{ width: 100, height: 32, borderRadius: 8 }} />
        </div>
      ))}
    </div>
  );
}

/* ─── Empty State ───────────────────────────────────────────────────────── */
function EmptyState({ search, yearFilter, onClear }) {
  const hasFilters = !!(search || yearFilter);
  return (
    <div className="ct-empty-state">
      <div className="ct-empty-icon">📭</div>
      <h3>{hasFilters ? "No trainings match your filters" : "No completed trainings found"}</h3>
      <p>
        {hasFilters
          ? "Try clearing your search or selecting a different year."
          : "Completed training records will appear here once available."}
      </p>
      {hasFilters && (
        <button onClick={onClear} className="gw-btn-ghost" style={{ marginTop: 16 }}>
          Clear filters
        </button>
      )}
    </div>
  );
}

/* ─── Year Filter Pills ─────────────────────────────────────────────────── */
function YearFilter({ years, active, onChange }) {
  if (years.length < 2) return null;
  return (
    <div className="ct-year-filter">
      <span className="ct-year-label">Year:</span>
      <button className={`ct-year-pill${!active ? " active" : ""}`} onClick={() => onChange(null)}>
        All
      </button>
      {years.map((y) => (
        <button
          key={y}
          className={`ct-year-pill${active === y ? " active" : ""}`}
          onClick={() => onChange(active === y ? null : y)}
        >
          {y}
        </button>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
export default function CompletedTrainingPage() {
  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(null);
  const [selectedTraining, setSelectedTraining] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}/public/trainings?per_page=200&sort_field=start_date&sort_order=desc`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const raw = Array.isArray(json) ? json : json.data ?? [];
      setAllData(raw.filter(isCompleted));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Years list
  const years = [
    ...new Set(allData.map((t) => getYear(t.start_date)).filter(Boolean)),
  ].sort((a, b) => b - a);

  const filtered = allData.filter((t) => {
    if (yearFilter && getYear(t.start_date) !== yearFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (t.title ?? "").toLowerCase().includes(q) ||
      (t.description ?? "").toLowerCase().includes(q) ||
      (t.batch ?? "").toLowerCase().includes(q) ||
      (t.trainer?.name ?? "").toLowerCase().includes(q)
    );
  });

  const handleClearFilters = () => {
    setSearch("");
    setYearFilter(null);
  };

  return (
    <>
      <style>
        {`
          /* Google Fonts import – same as Projects.jsx */
          @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

          /* ── Card styles (removed card view, but some base styles remain) ── */
          .badge-completed {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 3px 10px;
            border-radius: 100px;
            background: #dcfce7;
            color: #14532d;
            font-family: ${T.fontDisplay};
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.5px;
          }
          .badge-completed::before {
            content: "✓";
            font-size: 11px;
          }
          .ct-batch-pill {
            display: inline-flex;
            align-items: center;
            padding: 3px 10px;
            border-radius: 100px;
            background: rgba(37,99,235,0.07);
            border: 1px solid rgba(37,99,235,0.15);
            color: #1d4ed8;
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.5px;
            text-transform: uppercase;
          }
          .ct-year-badge {
            font-size: 11px;
            color: ${T.textMuted};
            font-weight: 600;
            margin-left: auto;
          }

          /* ── Table view ──────────────────────────────────────────────── */
          .ct-table-wrapper {
            overflow-x: auto;
            border-radius: ${T.radius};
            border: 1px solid ${T.border};
            background: #fff;
          }
          .ct-table {
            width: 100%;
            border-collapse: collapse;
            font-family: ${T.fontBody};
          }
          .ct-table th {
            text-align: left;
            padding: 14px 12px;
            background: ${T.accentSubtle};
            font-size: 12px;
            font-weight: 700;
            color: ${T.accentDim};
            letter-spacing: 0.5px;
            text-transform: uppercase;
            border-bottom: 2px solid rgba(31,138,76,0.18);
          }
          .ct-table td {
            padding: 14px 12px;
            font-size: 13.5px;
            color: ${T.textSec};
            border-bottom: 1px solid ${T.border};
            vertical-align: middle;
          }
          .ct-table-row {
            cursor: pointer;
            transition: background 0.15s;
          }
          .ct-table-row:hover {
            background: ${T.accentSubtle};
          }
          .ct-table-img-cell {
            width: 70px;
          }
          .ct-table-img {
            width: 56px;
            height: 56px;
            object-fit: cover;
            border-radius: 8px;
            border: 1px solid ${T.border};
          }
          .ct-table-img-placeholder {
            width: 56px;
            height: 56px;
            background: ${T.accentSubtle};
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 28px;
          }
          .ct-table-title strong {
            color: ${T.textPrimary};
            font-weight: 700;
          }
          .ct-table-trainer {
            font-size: 11.5px;
            color: ${T.textMuted};
            margin-top: 4px;
          }
          .ct-table-desc {
            max-width: 260px;
            line-height: 1.5;
          }
          .ct-table-date {
            white-space: nowrap;
          }
          .ct-view-details-btn {
            background: ${T.accentSubtle};
            border: 1px solid rgba(31,138,76,0.2);
            color: ${T.accentDim};
            padding: 7px 14px;
            border-radius: ${T.radiusSm};
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.2s;
            white-space: nowrap;
          }
          .ct-view-details-btn:hover {
            background: ${T.accentDim};
            color: #fff;
            border-color: ${T.accentDim};
          }
          /* Responsive table (stacked on mobile) */
          @media (max-width: 768px) {
            .ct-table thead { display: none; }
            .ct-table, .ct-table tbody, .ct-table tr, .ct-table td {
              display: block;
              width: 100%;
            }
            .ct-table tr {
              margin-bottom: 20px;
              border: 1px solid ${T.border};
              border-radius: ${T.radius};
              padding: 12px;
              background: #fff;
            }
            .ct-table td {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 8px 12px;
              border-bottom: none;
              border-top: 1px solid ${T.border};
            }
            .ct-table td:first-child { border-top: none; }
            .ct-table td::before {
              content: attr(data-label);
              font-weight: 700;
              color: ${T.textPrimary};
              width: 35%;
              font-size: 12px;
            }
            .ct-table-img-cell::before { display: none; }
            .ct-table-img-cell {
              justify-content: center;
              padding: 8px;
            }
            .ct-table-desc { max-width: 100%; }
          }

          /* ── Table skeleton ──────────────────────────────────────────── */
          .ct-table-skeleton {
            border: 1px solid ${T.border};
            border-radius: ${T.radius};
            background: #fff;
            overflow: hidden;
          }
          .ct-table-row-skeleton {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 16px;
            border-bottom: 1px solid ${T.border};
          }
          .ct-table-row-skeleton:last-child { border-bottom: none; }

          /* ── Empty state ─────────────────────────────────────────────── */
          .ct-empty-state {
            text-align: center;
            padding: 80px 20px;
            background: #fff;
            border-radius: ${T.radiusLg};
            border: 1px solid ${T.border};
          }
          .ct-empty-icon { font-size: 52px; margin-bottom: 18px; }
          .ct-empty-state h3 {
            font-family: ${T.fontDisplay};
            font-weight: 700;
            font-size: 20px;
            color: ${T.textPrimary};
            margin-bottom: 10px;
          }
          .ct-empty-state p {
            font-size: 14px;
            color: ${T.textMuted};
            max-width: 380px;
            margin: 0 auto;
            line-height: 1.65;
          }

          /* ── Year filter pills ───────────────────────────────────────── */
          .ct-year-filter {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
            margin-top: 16px;
          }
          .ct-year-label {
            font-size: 12px;
            font-weight: 600;
            color: ${T.textMuted};
            margin-right: 2px;
          }
          .ct-year-pill {
            padding: 6px 16px;
            border-radius: 100px;
            border: 1px solid ${T.borderMid};
            background: #fff;
            color: ${T.textSec};
            font-family: ${T.fontDisplay};
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.18s;
          }
          .ct-year-pill:hover {
            border-color: ${T.accent};
            color: ${T.accentDim};
            background: ${T.accentSubtle};
          }
          .ct-year-pill.active {
            background: ${T.accentDim};
            border-color: ${T.accentDim};
            color: #fff;
          }

          /* ── Search input ────────────────────────────────────────────── */
          .ct-search {
            width: 100%;
            max-width: 440px;
            padding: 12px 18px;
            font-family: ${T.fontDisplay};
            font-size: 14px;
            color: ${T.textPrimary};
            background: #fff;
            border: 1px solid ${T.borderMid};
            border-radius: ${T.radiusSm};
            outline: none;
            transition: border-color 0.2s, box-shadow 0.2s;
          }
          .ct-search:focus {
            border-color: ${T.accent};
            box-shadow: 0 0 0 3px rgba(31,138,76,0.12);
          }

          /* ── Modal styles ────────────────────────────────────────────── */
          .ct-modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(15,31,23,0.85);
            backdrop-filter: blur(5px);
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: fadeIn 0.2s ease;
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .ct-modal {
            background: #fff;
            border-radius: ${T.radiusLg};
            max-width: 750px;
            width: 90%;
            max-height: 85vh;
            overflow-y: auto;
            position: relative;
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
            animation: slideUp 0.3s ease;
          }
          @keyframes slideUp {
            from { transform: translateY(30px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          .ct-modal-close {
            position: absolute;
            top: 16px;
            right: 20px;
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: ${T.textMuted};
            transition: color 0.2s;
            z-index: 10;
          }
          .ct-modal-close:hover { color: ${T.accentDim}; }
          .ct-modal-bar {
            height: 6px;
            background: linear-gradient(90deg, ${T.accent}, ${T.accentDim});
          }
          .ct-modal-body {
            padding: clamp(24px, 5vw, 36px);
          }
          .ct-modal-header { margin-bottom: 24px; }
          .ct-modal-badges {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 16px;
          }
          .ct-modal-title {
            font-family: ${T.fontDisplay};
            font-weight: 800;
            font-size: clamp(20px, 3vw, 28px);
            color: ${T.textPrimary};
            line-height: 1.3;
            margin: 0;
          }
          .ct-modal-description {
            font-size: 15px;
            color: ${T.textSec};
            line-height: 1.75;
            margin-bottom: 24px;
          }
          .ct-modal-description ul, .ct-modal-description ol {
            padding-left: 20px;
            margin: 12px 0;
          }
          .ct-modal-meta {
            background: ${T.accentSubtle};
            border-radius: ${T.radius};
            padding: 18px;
            margin-bottom: 28px;
          }
          .ct-meta-row {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 12px;
          }
          .ct-meta-row:last-child { margin-bottom: 0; }
          .ct-meta-label {
            font-weight: 700;
            color: ${T.textPrimary};
            min-width: 100px;
            font-size: 13px;
          }
          .ct-meta-value { color: ${T.textSec}; font-size: 14px; }
          .ct-modal-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 14px;
          }
          .gw-btn-primary, .gw-btn-ghost {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 12px 24px;
            border-radius: ${T.radiusSm};
            font-weight: 600;
            font-size: 14px;
            transition: all 0.2s;
            text-decoration: none;
          }
          .gw-btn-primary {
            background: ${T.accent};
            color: #fff;
            border: none;
          }
          .gw-btn-primary:hover {
            background: ${T.accentDim};
            transform: translateY(-1px);
          }
          .gw-btn-ghost {
            background: #fff;
            border: 1px solid ${T.borderMid};
            color: ${T.textPrimary};
          }
          .gw-btn-ghost:hover {
            background: ${T.accentSubtle};
            border-color: ${T.accent};
            color: ${T.accentDim};
          }

          /* Container */
          .gw-container {
            max-width: 1280px;
            margin: 0 auto;
            padding: 0 clamp(20px, 5vw, 64px);
          }
          .gw-skeleton {
            background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
            background-size: 800px 100%;
            animation: gw-shimmer 1.4s ease-in-out infinite;
            border-radius: 8px;
          }
          @keyframes gw-shimmer {
            0% { background-position: -400px 0; }
            100% { background-position: 400px 0; }
          }
        `}
      </style>

      {/* Main section */}
      <section style={{ padding: "clamp(64px,8vw,112px) 0", background: T.bg }}>
        <div className="gw-container">
          {/* Controls header */}
          <div style={{ marginBottom: "clamp(36px,5vw,52px)" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: 24,
                marginBottom: 8,
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: T.fontDisplay,
                    fontWeight: 800,
                    fontSize: "clamp(24px,3.6vw,42px)",
                    lineHeight: 1.1,
                    letterSpacing: "-0.025em",
                    color: T.textPrimary,
                  }}
                >
                  All <span style={{ color: T.accentDim }}>Completed</span> Trainings
                </h2>
                {!loading && !error && allData.length > 0 && (
                  <p style={{ marginTop: 8, fontSize: 14, color: T.textMuted }}>
                    {allData.length} programme{allData.length !== 1 ? "s" : ""} successfully delivered
                  </p>
                )}
              </div>

              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="search"
                  className="ct-search"
                  placeholder="Search by title, batch or trainer…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search completed trainings"
                />
              </div>
            </div>

            {/* Year filter pills */}
            {!loading && !error && <YearFilter years={years} active={yearFilter} onChange={setYearFilter} />}
          </div>

          {/* Content */}
          {loading && <TableSkeleton />}

          {!loading && error && (
            <div className="ct-empty-state" style={{ padding: "72px 20px" }}>
              <div style={{ fontSize: 44, marginBottom: 16 }}>⚠️</div>
              <h3>Could not load training data</h3>
              <p>
                {error.includes("404")
                  ? "Public endpoint not found. Add Route::get('trainings', …) inside /api/public/ group."
                  : `${error} — please check your connection and try again.`}
              </p>
              <button onClick={load} className="gw-btn-ghost" style={{ marginTop: 16 }}>
                Retry
              </button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <EmptyState search={search} yearFilter={yearFilter} onClear={handleClearFilters} />
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="ct-table-wrapper">
              <table className="ct-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Completed</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <TableRow key={t.id} training={t} onOpenModal={setSelectedTraining} />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Search result count */}
          {!loading && !error && filtered.length > 0 && (search || yearFilter) && (
            <p style={{ marginTop: 28, fontSize: 13, color: T.textMuted, textAlign: "center" }}>
              Showing {filtered.length} result{filtered.length !== 1 ? "s" : ""}
              {yearFilter ? ` for ${yearFilter}` : ""}
              {search ? ` matching "${search}"` : ""}
            </p>
          )}
        </div>
      </section>

      {/* Modal */}
      {selectedTraining && (
        <TrainingModal training={selectedTraining} onClose={() => setSelectedTraining(null)} />
      )}
    </>
  );
}