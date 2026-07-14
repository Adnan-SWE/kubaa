/**
 * CertificateVerification.jsx
 *
 * Public page — route: /certificate-verification
 *
 * Purpose: Display paginated participant records in a clean table view.
 * API: GET /api/public/participants?per_page=15&page=1&sort_field=created_at&sort_order=desc&search=
 *
 * Controls header + table + pagination + CTA.
 * Font family: Ubuntu Sans (same as Projects.jsx)
 */

import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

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

function TableRow({ participant }) {
  const name = participant.name ?? "—";
  const certificateId = participant.participant_id ?? "—";
  const batch = participant.batch ?? "—";
  const completionDate = formatDate(participant.created_at);
  const status = "Completed";
  const imageUrl = participant.image_url ?? null;

  return (
    <tr className="cv-table-row">
      <td data-label="Image" className="cv-table-img-cell">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={name}
            className="cv-table-img"
            onError={(e) => {
              e.target.style.display = "none";
              if (e.target.nextSibling) e.target.nextSibling.style.display = "flex";
            }}
          />
        )}
        <div
          className="cv-table-img-placeholder"
          style={{ display: imageUrl ? "none" : "flex" }}
        >
          🧑‍🎓
        </div>
      </td>
      <td data-label="Participant Name">{name}</td>
      <td data-label="Certificate ID / Code">{certificateId}</td>
      <td data-label="Batch / Training">{batch}</td>
      <td data-label="Completion Date">{completionDate}</td>
      <td data-label="Status">
        <span className="badge-verified">{status}</span>
      </td>
    </tr>
  );
}

function TableSkeleton() {
  return (
    <div className="cv-table-skeleton">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="cv-skeleton-row">
          <div className="gw-skeleton" style={{ width: 56, height: 56, borderRadius: 8 }} />
          <div className="gw-skeleton" style={{ width: "18%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "22%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "20%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "15%", height: 16 }} />
          <div className="gw-skeleton" style={{ width: "10%", height: 16 }} />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ search, onClear }) {
  return (
    <div className="cv-empty-state">
      <div className="cv-empty-icon">📋</div>
      <h3>{search ? "No participants match your search" : "No participant records found"}</h3>
      <p>
        {search
          ? "Try different keywords or clear the search."
          : "Participant data will appear here once available."}
      </p>
      {search && (
        <button onClick={onClear} className="gw-btn-ghost" style={{ marginTop: 16 }}>
          Clear search
        </button>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="cv-empty-state" style={{ borderColor: "rgba(217,45,32,0.2)" }}>
      <div className="cv-empty-icon" style={{ fontSize: 44 }}>⚠️</div>
      <h3 style={{ color: "#b91c1c" }}>Failed to load data</h3>
      <p>{message || "Could not fetch participant records. Please try again later."}</p>
      {onRetry && (
        <button onClick={onRetry} className="gw-btn-ghost" style={{ marginTop: 16 }}>
          Retry
        </button>
      )}
    </div>
  );
}

function Pagination({ currentPage, lastPage, onPageChange }) {
  if (lastPage <= 1) return null;

  const getPageNumbers = () => {
    const delta = 2;
    const range = [];
    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(lastPage - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }
    if (currentPage - delta > 2) range.unshift("...");
    if (currentPage + delta < lastPage - 1) range.push("...");
    range.unshift(1);
    if (lastPage !== 1) range.push(lastPage);
    return range;
  };

  return (
    <div className="cv-pagination">
      <button
        className="cv-page-btn"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        ← Prev
      </button>
      {getPageNumbers().map((page, idx) =>
        page === "..." ? (
          <span key={`dots-${idx}`} className="cv-page-dots">
            ...
          </span>
        ) : (
          <button
            key={page}
            className={`cv-page-btn ${currentPage === page ? "active" : ""}`}
            onClick={() => onPageChange(page)}
          >
            {page}
          </button>
        )
      )}
      <button
        className="cv-page-btn"
        disabled={currentPage === lastPage}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Next →
      </button>
    </div>
  );
}

export default function CertificateVerification() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });

  const loadParticipants = useCallback(
    async (page = 1, searchTerm = "") => {
      setLoading(true);
      setError(null);
      try {
        const url = `${API_BASE}/public/participants?per_page=15&page=${page}&sort_field=created_at&sort_order=desc&search=${encodeURIComponent(searchTerm)}`;
        const res = await fetch(url, { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();

        setParticipants(json.data ?? []);
        setPagination({
          current_page: json.current_page ?? 1,
          last_page: json.last_page ?? 1,
          per_page: json.per_page ?? 15,
          total: json.total ?? 0,
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadParticipants(1, search);
  }, [loadParticipants, search]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.last_page) return;
    loadParticipants(newPage, search);
  };

  const handleClearSearch = () => {
    setSearch("");
  };

  return (
    <>
      <style>{`
        /* Google Fonts import – same as Projects.jsx */
        @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

        *,
        *::before,
        *::after {
          box-sizing: border-box;
        }

        body {
          font-family: ${T.fontBody};
          background: ${T.bg};
          color: ${T.textPrimary};
          line-height: 1.6;
        }

        .gw-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(20px, 5vw, 64px);
        }

        /* Controls header */
        .cv-controls {
          margin-bottom: clamp(36px, 5vw, 52px);
        }
        .cv-controls-header {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 8px;
        }
        .cv-title {
          font-family: ${T.fontDisplay};
          font-weight: 800;
          font-size: clamp(24px, 3.6vw, 42px);
          line-height: 1.1;
          letter-spacing: -0.025em;
          color: ${T.textPrimary};
        }
        .cv-title span {
          color: ${T.accentDim};
        }
        .cv-search {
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
        .cv-search:focus {
          border-color: ${T.accent};
          box-shadow: 0 0 0 3px rgba(31, 138, 76, 0.12);
        }

        /* Table styles */
        .cv-table-wrapper {
          overflow-x: auto;
          border-radius: ${T.radius};
          border: 1px solid ${T.border};
          background: #fff;
        }
        .cv-table {
          width: 100%;
          border-collapse: collapse;
          font-family: ${T.fontBody};
        }
        .cv-table th {
          text-align: left;
          padding: 14px 12px;
          background: ${T.accentSubtle};
          font-size: 12px;
          font-weight: 700;
          color: ${T.accentDim};
          text-transform: uppercase;
          border-bottom: 2px solid rgba(31, 138, 76, 0.18);
        }
        .cv-table td {
          padding: 14px 12px;
          font-size: 13.5px;
          color: ${T.textSec};
          border-bottom: 1px solid ${T.border};
          vertical-align: middle;
        }
        .cv-table-row:hover {
          background: ${T.accentSubtle};
        }
        .cv-table-img-cell {
          width: 70px;
        }
        .cv-table-img {
          width: 56px;
          height: 56px;
          object-fit: cover;
          border-radius: 8px;
          border: 1px solid ${T.border};
        }
        .cv-table-img-placeholder {
          width: 56px;
          height: 56px;
          background: ${T.accentSubtle};
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          border: 1px solid ${T.border};
        }
        .badge-verified {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 10px;
          border-radius: 100px;
          background: #dcfce7;
          color: #14532d;
          font-size: 10.5px;
          font-weight: 700;
        }
        .badge-verified::before {
          content: "✓";
          font-size: 11px;
        }

        /* Responsive */
        @media (max-width: 768px) {
          .cv-table thead {
            display: none;
          }
          .cv-table,
          .cv-table tbody,
          .cv-table tr,
          .cv-table td {
            display: block;
            width: 100%;
          }
          .cv-table tr {
            margin-bottom: 20px;
            border: 1px solid ${T.border};
            border-radius: ${T.radius};
            padding: 12px;
            background: #fff;
          }
          .cv-table td {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            border-top: 1px solid ${T.border};
          }
          .cv-table td:first-child {
            border-top: none;
          }
          .cv-table td::before {
            content: attr(data-label);
            font-weight: 700;
            color: ${T.textPrimary};
            width: 35%;
            font-size: 12px;
          }
          .cv-table-img-cell {
            justify-content: center;
          }
          .cv-table-img-cell::before {
            display: none;
          }
        }

        /* Empty / error states */
        .cv-empty-state {
          text-align: center;
          padding: 60px 24px;
          background: #fff;
          border-radius: ${T.radiusLg};
          border: 1px solid ${T.border};
        }
        .cv-empty-icon {
          font-size: 52px;
          margin-bottom: 18px;
        }
        .cv-empty-state h3 {
          font-family: ${T.fontDisplay};
          font-weight: 700;
          font-size: 20px;
          color: ${T.textPrimary};
          margin-bottom: 10px;
        }
        .cv-empty-state p {
          font-size: 14px;
          color: ${T.textMuted};
          max-width: 380px;
          margin: 0 auto;
          line-height: 1.65;
        }

        /* Skeleton */
        .cv-table-skeleton {
          border: 1px solid ${T.border};
          border-radius: ${T.radius};
          background: #fff;
          overflow: hidden;
        }
        .cv-skeleton-row {
          display: flex;
          gap: 16px;
          padding: 16px;
          border-bottom: 1px solid ${T.border};
          align-items: center;
        }
        .gw-skeleton {
          background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
          background-size: 800px 100%;
          animation: gw-shimmer 1.4s ease-in-out infinite;
          border-radius: 8px;
        }
        @keyframes gw-shimmer {
          0% {
            background-position: -400px 0;
          }
          100% {
            background-position: 400px 0;
          }
        }

        /* Pagination */
        .cv-pagination {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 32px;
        }
        .cv-page-btn {
          padding: 8px 14px;
          font-family: ${T.fontDisplay};
          font-size: 14px;
          font-weight: 500;
          color: ${T.textSec};
          background: #fff;
          border: 1px solid ${T.borderMid};
          border-radius: ${T.radiusSm};
          cursor: pointer;
          transition: all 0.2s;
          min-width: 40px;
        }
        .cv-page-btn:hover:not(:disabled) {
          background: ${T.accentSubtle};
          border-color: ${T.accent};
          color: ${T.accentDim};
        }
        .cv-page-btn.active {
          background: ${T.accent};
          border-color: ${T.accent};
          color: #fff;
        }
        .cv-page-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .cv-page-dots {
          padding: 8px 6px;
          color: ${T.textMuted};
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
        .gw-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          border-radius: ${T.radiusSm};
          font-family: ${T.fontDisplay};
          font-weight: 600;
          font-size: 14px;
          transition: all 0.2s;
          text-decoration: none;
          background: ${T.accent};
          color: #fff;
          border: none;
        }
        .gw-btn-primary:hover {
          background: ${T.accentDim};
          transform: translateY(-1px);
        }
      `}</style>

      {/* Main Content */}
      <section style={{ padding: "clamp(64px,8vw,112px) 0", background: T.bg }}>
        <div className="gw-container">
          {/* Controls header */}
          <div className="cv-controls">
            <div className="cv-controls-header">
              <div>
                <h2 className="cv-title">
                  All <span>Participant</span> Records
                </h2>
                {!loading && !error && pagination.total > 0 && (
                  <p style={{ marginTop: 8, fontSize: 14, color: T.textMuted }}>
                    {pagination.total} participant{pagination.total !== 1 ? "s" : ""} registered
                  </p>
                )}
              </div>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="search"
                  className="cv-search"
                  placeholder="Search by name, ID or batch…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search participants"
                />
              </div>
            </div>
          </div>

          {loading && <TableSkeleton />}

          {!loading && error && (
            <ErrorState message={error} onRetry={() => loadParticipants(pagination.current_page, search)} />
          )}

          {!loading && !error && participants.length === 0 && (
            <EmptyState search={search} onClear={handleClearSearch} />
          )}

          {!loading && !error && participants.length > 0 && (
            <>
              <div className="cv-table-wrapper">
                <table className="cv-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Participant Name</th>
                      <th>Certificate ID / Code</th>
                      <th>Batch / Training</th>
                      <th>Completion Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <TableRow key={p.id} participant={p} />
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={pagination.current_page}
                lastPage={pagination.last_page}
                onPageChange={handlePageChange}
              />
            </>
          )}

          {!loading && !error && participants.length > 0 && search && (
            <p style={{ marginTop: 24, fontSize: 13, color: T.textMuted, textAlign: "center" }}>
              Showing {participants.length} result{participants.length !== 1 ? "s" : ""} for "{search}"
            </p>
          )}
        </div>
      </section>
    </>
  );
}