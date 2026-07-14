/**
 * TrainerList.jsx
 *
 * Public page — route: /trainers
 *
 * Purpose: Display list of trainers in a clean table view.
 * API: GET /api/public/trainers?per_page=100&sort_field=created_at&sort_order=desc&search=
 *
 * ─── BACKEND ROUTE REQUIRED ─────────────────────────────────────────────
 * In api.php inside Route::prefix('public')->group(...):
 *   Route::get('trainers', [TrainerController::class, 'index']);
 */

import { useState, useEffect, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens (identical to Home.jsx) ──────────────────────────────── */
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

/* ─── Helper: truncate text ────────────────────────────────────────────── */
function truncate(str, maxLen = 100) {
  if (!str) return "—";
  return str.length > maxLen ? str.slice(0, maxLen).trim() + "…" : str;
}

/* ─── Table Row Component (no image, no icon) ───────────────────────────── */
function TableRow({ trainer }) {
  const name = trainer.name ?? "—";
  const designation = trainer.type ?? "—";
  const qualification = truncate(trainer.qualification, 120);
  const experience = truncate(trainer.experience, 120);

  return (
    <tr className="tl-table-row">
      <td data-label="Name">{name}</td>
      <td data-label="Designation">{designation}</td>
      <td data-label="Qualification">{qualification}</td>
      <td data-label="Experience">{experience}</td>
    </tr>
  );
}

/* ─── Table Skeleton (rows with shimmer) ────────────────────────────────── */
function TableSkeleton() {
  return (
    <div className="tl-table-skeleton">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="tl-skeleton-row">
          <div className="gw-skeleton" style={{ width: "25%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "20%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "30%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "30%", height: 16 }} />
        </div>
      ))}
    </div>
  );
}

/* ─── Empty State ───────────────────────────────────────────────────────── */
function EmptyState({ search, onClear }) {
  return (
    <div className="tl-empty-state">
      <div className="tl-empty-icon">👥</div>
      <h3>{search ? "No trainers match your search" : "No trainers found"}</h3>
      <p>
        {search
          ? "Try different keywords or clear the search."
          : "Trainer information will appear here once available."}
      </p>
      {search && (
        <button onClick={onClear} className="gw-btn-ghost" style={{ marginTop: 16 }}>
          Clear search
        </button>
      )}
    </div>
  );
}

/* ─── Error State ───────────────────────────────────────────────────────── */
function ErrorState({ message, onRetry }) {
  return (
    <div className="tl-empty-state" style={{ borderColor: "rgba(217,45,32,0.2)" }}>
      <div className="tl-empty-icon" style={{ fontSize: 44 }}>⚠️</div>
      <h3 style={{ color: "#b91c1c" }}>Failed to load trainers</h3>
      <p>{message || "Could not fetch trainer data. Please try again later."}</p>
      {onRetry && (
        <button onClick={onRetry} className="gw-btn-ghost" style={{ marginTop: 16 }}>
          Retry
        </button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
export default function TrainerList() {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  const loadTrainers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}/public/trainers?per_page=100&sort_field=created_at&sort_order=desc&search=${encodeURIComponent(search)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setTrainers(Array.isArray(json) ? json : (json.data ?? []));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadTrainers();
  }, [loadTrainers]);

  const handleClearSearch = () => setSearch("");

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; overflow-x: hidden; }
        body {
          font-family: ${T.fontBody};
          background: ${T.bg};
          color: ${T.textPrimary};
          line-height: 1.6;
          -webkit-font-smoothing: antialiased;
        }

        .gw-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(20px, 5vw, 64px);
        }

        /* Search input */
        .tl-search {
          width: 100%;
          max-width: 420px;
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
        .tl-search:focus {
          border-color: ${T.accent};
          box-shadow: 0 0 0 3px rgba(31,138,76,0.12);
        }

        /* Table styles (mirror of CompletedTraining) */
        .tl-table-wrapper {
          overflow-x: auto;
          border-radius: ${T.radius};
          border: 1px solid ${T.border};
          background: #fff;
        }
        .tl-table {
          width: 100%;
          border-collapse: collapse;
          font-family: ${T.fontBody};
        }
        .tl-table th {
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
        .tl-table td {
          padding: 14px 12px;
          font-size: 13.5px;
          color: ${T.textSec};
          border-bottom: 1px solid ${T.border};
          vertical-align: middle;
        }
        .tl-table-row {
          transition: background 0.15s;
        }
        .tl-table-row:hover {
          background: ${T.accentSubtle};
        }

        /* Responsive table (stacked on mobile) */
        @media (max-width: 768px) {
          .tl-table thead { display: none; }
          .tl-table, .tl-table tbody, .tl-table tr, .tl-table td {
            display: block;
            width: 100%;
          }
          .tl-table tr {
            margin-bottom: 20px;
            border: 1px solid ${T.border};
            border-radius: ${T.radius};
            padding: 12px;
            background: #fff;
          }
          .tl-table td {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            border-bottom: none;
            border-top: 1px solid ${T.border};
          }
          .tl-table td:first-child { border-top: none; }
          .tl-table td::before {
            content: attr(data-label);
            font-weight: 700;
            color: ${T.textPrimary};
            width: 35%;
            font-size: 12px;
          }
        }

        /* Table skeleton */
        .tl-table-skeleton {
          border: 1px solid ${T.border};
          border-radius: ${T.radius};
          background: #fff;
          overflow: hidden;
        }
        .tl-skeleton-row {
          display: flex;
          gap: 16px;
          padding: 16px;
          border-bottom: 1px solid ${T.border};
          align-items: center;
        }
        .tl-skeleton-row:last-child { border-bottom: none; }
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

        /* Empty / error states */
        .tl-empty-state {
          text-align: center;
          padding: 60px 24px;
          background: #fff;
          border-radius: ${T.radiusLg};
          border: 1px solid ${T.border};
        }
        .tl-empty-icon {
          font-size: 52px;
          margin-bottom: 18px;
        }
        .tl-empty-state h3 {
          font-family: ${T.fontDisplay};
          font-weight: 700;
          font-size: 20px;
          color: ${T.textPrimary};
          margin-bottom: 10px;
        }
        .tl-empty-state p {
          font-size: 14px;
          color: ${T.textMuted};
          max-width: 380px;
          margin: 0 auto;
          line-height: 1.65;
        }

        /* Buttons */
        .gw-btn-ghost {
          background: transparent;
          border: 1px solid ${T.borderMid};
          color: ${T.textSec};
          padding: 12px 24px;
          border-radius: ${T.radiusSm};
          font-family: ${T.fontDisplay};
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .gw-btn-ghost:hover {
          background: ${T.accentSubtle};
          border-color: ${T.accent};
          color: ${T.accentDim};
        }
      `}</style>


      {/* Main Content */}
      <section style={{ padding: "clamp(64px,8vw,112px) 0", background: T.bg }}>
        <div className="gw-container">
          {/* Header with chip and search */}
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
                  Our <span style={{ color: T.accentDim }}>Training Team</span>
                </h2>
                {!loading && !error && trainers.length > 0 && (
                  <p style={{ marginTop: 8, fontSize: 14, color: T.textMuted }}>
                    {trainers.length} trainer{trainers.length !== 1 ? "s" : ""} available
                  </p>
                )}
              </div>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="search"
                  className="tl-search"
                  placeholder="Search by name, qualification or type…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search trainers"
                />
              </div>
            </div>
          </div>

          {/* Loading */}
          {loading && <TableSkeleton />}

          {/* Error */}
          {!loading && error && (
            <ErrorState message={error} onRetry={loadTrainers} />
          )}

          {/* Empty */}
          {!loading && !error && trainers.length === 0 && (
            <EmptyState search={search} onClear={handleClearSearch} />
          )}

          {/* Table */}
          {!loading && !error && trainers.length > 0 && (
            <>
              <div className="tl-table-wrapper">
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Designation</th>
                      <th>Qualification</th>
                      <th>Experience</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trainers.map((trainer) => (
                      <TableRow key={trainer.id} trainer={trainer} />
                    ))}
                  </tbody>
                </table>
              </div>
              {search && (
                <p style={{ marginTop: 24, fontSize: 13, color: T.textMuted, textAlign: "center" }}>
                  Showing {trainers.length} result{trainers.length !== 1 ? "s" : ""} for "{search}"
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}