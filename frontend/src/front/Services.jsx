/**
 * Services.jsx  (now displays Sector data)
 *
 * Sector listing page — content only.
 * Header and Footer come from FrontendLayout (React Router Outlet).
 *
 * API: GET /api/public/sectors?per_page=100&sort_field=created_at&sort_order=asc
 * Fields: name, description (HTML), image_url
 *
 * Design system: identical to original Services.jsx — same tokens, classes, spacing, cards.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";

/* ─── API base ───────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens ──────────────────────────────────────────────────────── */
const T = {
  bg:           "#f6f9f7",
  bgDeep:       "#ffffff",
  surface:      "#ffffff",
  surfaceHigh:  "#eef4f0",
  border:       "rgba(15,42,30,0.08)",
  borderMid:    "rgba(15,42,30,0.14)",
  accent:       "#1f8a4c",
  accentDim:    "#176b3a",
  accentGlow:   "rgba(31,138,76,0.14)",
  accentSubtle: "rgba(31,138,76,0.07)",
  textPrimary:  "#0f1f17",
  textSec:      "#475a52",
  textMuted:    "#7a8a82",
  fontDisplay:  "'Ubuntu Sans', sans-serif",
  fontBody:     "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function truncateHtml(html, maxLength = 140) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  const text = div.textContent || div.innerText || "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "…";
}

/* ─── Generic fetch hook ─────────────────────────────────────────────────── */
function useFetch(endpoint, params = "") {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}${endpoint}${params ? `?${params}` : ""}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, params]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, retry: load };
}

/* ─── Reveal-on-scroll hook ──────────────────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Skeleton cards ─────────────────────────────────────────────────────── */
function CardSkeletons({ count = 9 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="gw-card" style={{ overflow: "hidden" }}>
      <div className="gw-skeleton" style={{ width: "100%", aspectRatio: "16/9" }} />
      <div style={{ padding: "clamp(18px,2.5vw,22px)" }}>
        <div className="gw-skeleton" style={{ width: "75%", height: 18, marginBottom: 12 }} />
        <div className="gw-skeleton" style={{ width: "100%", height: 13, marginBottom: 8 }} />
        <div className="gw-skeleton" style={{ width: "85%", height: 13, marginBottom: 8 }} />
        <div className="gw-skeleton" style={{ width: "60%", height: 13 }} />
      </div>
    </div>
  ));
}

/* ─── Error state ────────────────────────────────────────────────────────── */
function SectionError({ message, onRetry }) {
  return (
    <div style={{ textAlign: "center", padding: "48px 16px", color: T.textMuted }}>
      <div style={{ fontSize: 36, marginBottom: 14 }}>⚠️</div>
      <p style={{ fontSize: 15, marginBottom: 16, color: T.textSec }}>{message ?? "Failed to load content."}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            padding: "10px 24px", borderRadius: T.radiusSm,
            background: T.accentSubtle, border: `1px solid rgba(31,138,76,0.2)`,
            color: T.accentDim, fontFamily: T.fontDisplay,
            fontWeight: 600, fontSize: 13, cursor: "pointer",
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}

/* ─── Empty state ────────────────────────────────────────────────────────── */
function EmptyState() {
  return (
    <div style={{ textAlign: "center", padding: "64px 16px", color: T.textMuted }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🗂️</div>
      <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 20, color: T.textSec, marginBottom: 8 }}>
        No sectors found
      </h3>
      <p style={{ fontSize: 14, lineHeight: 1.6 }}>
        Sectors will appear here once they are published.
      </p>
    </div>
  );
}

/* ─── Sector Card ────────────────────────────────────────────────────────── */
function SectorCard({ sector }) {
  const title       = sector.name ?? `Sector ${sector.id}`;
  const description = truncateHtml(sector.description, 140);

  return (
    <Link
      to={`/services/${sector.id}`}
      className="gw-card gw-sector-card"
      style={{ cursor: "pointer", display: "flex", flexDirection: "column" }}
    >
      {/* Image */}
      <div style={{ overflow: "hidden", aspectRatio: "16/9", flexShrink: 0, position: "relative" }}>
        {sector.image_url ? (
          <img
            className="gw-sector-img"
            src={sector.image_url}
            alt={title}
            style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.5s ease", display: "block" }}
            onError={e => { e.currentTarget.parentElement.style.display = "none"; }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", background: T.accentSubtle, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>
            🏭
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: "clamp(18px,2.5vw,24px)", display: "flex", flexDirection: "column", flex: 1 }}>
        <h3 style={{
          fontFamily: T.fontDisplay,
          fontWeight: 700,
          fontSize: "clamp(15px,1.4vw,18px)",
          color: T.textPrimary,
          lineHeight: 1.35,
          marginBottom: 12,
        }}>
          {title}
        </h3>

        {description && (
          <p style={{ fontSize: 14, color: T.textSec, lineHeight: 1.75, flex: 1, marginBottom: 16 }}>
            {description}
          </p>
        )}

        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          color: T.accentDim, fontSize: 13,
          fontFamily: T.fontDisplay, fontWeight: 600,
          marginTop: "auto",
        }}>
          Learn more <span style={{ transition: "transform 0.2s" }}>→</span>
        </div>
      </div>
    </Link>
  );
}

/* ─── Global page styles (scoped) ────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

    *, *::before, *::after { box-sizing: border-box; }
    html { overflow-x: hidden; }
    body { overflow-x: hidden; font-family: ${T.fontBody}; }
    img { max-width: 100%; display: block; }
    a { color: inherit; text-decoration: none; }

    .gw-container {
      width: 100%; max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px,5vw,64px);
    }

    @keyframes gw-pulse-ring {
      0% { transform: scale(1); opacity: 0.6; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    @keyframes gw-shimmer {
      0% { background-position: -400px 0; }
      100% { background-position: 400px 0; }
    }
    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .gw-reveal { opacity: 0; transform: translateY(24px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .gw-reveal.visible { opacity: 1; transform: translateY(0); }

    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    .gw-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
      font-size: 11px; font-weight: 700;
      letter-spacing: 1.6px; text-transform: uppercase;
      border-radius: 100px;
    }
    .gw-chip::before {
      content: '';
      width: 6px; height: 6px;
      background: ${T.accent};
      border-radius: 50%;
      animation: gw-pulse-ring 1.5s ease-out infinite;
      flex-shrink: 0;
    }

    .gw-card {
      background: #ffffff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
      overflow: hidden;
    }
    .gw-card:hover {
      border-color: rgba(31,138,76,0.3);
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(15,42,30,0.08);
    }
    .gw-sector-card:hover .gw-sector-img {
      transform: scale(1.04);
    }

    .gw-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-weight: 600;
      font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s ease;
      min-height: 44px; white-space: nowrap;
      box-shadow: 0 2px 6px rgba(31,138,76,0.18);
      border: none; cursor: pointer; text-decoration: none;
    }
    .gw-btn-primary:hover { background: ${T.accentDim}; transform: translateY(-1px); box-shadow: 0 6px 14px rgba(31,138,76,0.25); }

    .gw-btn-ghost {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: #fff; border: 1px solid ${T.borderMid};
      color: ${T.textPrimary};
      font-family: ${T.fontDisplay}; font-weight: 600;
      font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s ease; min-height: 44px; white-space: nowrap;
      cursor: pointer; text-decoration: none;
    }
    .gw-btn-ghost:hover { background: ${T.surfaceHigh}; border-color: ${T.accent}; color: ${T.accentDim}; transform: translateY(-1px); }

    /* Grid */
    .gw-sectors-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;
    }

    @media (max-width: 600px) {
      .gw-sectors-grid { grid-template-columns: 1fr; }
    }
    @media (min-width: 601px) and (max-width: 900px) {
      .gw-sectors-grid { grid-template-columns: repeat(2, 1fr); }
    }
  `}</style>
);


/* ═══════════════════════════════════════════════════════════════════════════
   MAIN EXPORT
   ═══════════════════════════════════════════════════════════════════════════ */
export default function ServicesPage() {
  const gridRef = useReveal();

  const { data, loading, error, retry } = useFetch(
    "/public/sectors",
    "per_page=100&sort_field=created_at&sort_order=asc"
  );

  const allSectors = data?.data ?? [];

  /* Client-side search filter */
  const [query, setQuery] = useState("");
  const filtered = query.trim()
    ? allSectors.filter(s => {
        const q = query.toLowerCase();
        return (
          (s.name        ?? "").toLowerCase().includes(q) ||
          (s.description ?? "").toLowerCase().includes(q)
        );
      })
    : allSectors;

  return (
    <>
      <PageStyles />

      {/* ── Main Grid ────────────────────────────────────────────────── */}
      <section style={{ padding: "clamp(72px,9vw,120px) 0", background: T.bg }}>
        <div className="gw-container">

          {/* Content */}
          {error ? (
            <SectionError message="Could not load sectors. Please check your connection." onRetry={retry} />
          ) : (
            <div className="gw-reveal gw-sectors-grid" ref={gridRef}>
              {loading
                ? <CardSkeletons count={9} />
                : filtered.length === 0
                  ? <div style={{ gridColumn: "1/-1" }}><EmptyState /></div>
                  : filtered.map(s => <SectorCard key={s.id} sector={s} />)
              }
            </div>
          )}
        </div>
      </section>
    </>
  );
}