/**
 * Products.jsx  (v2 — Pagination)
 * Route: /products?page=2
 *
 * Changes from v1:
 *   • "Load More" + all append/accumulation logic removed.
 *   • Replaced with a proper <Pagination /> component.
 *   • Page number synced to/from URL query param (?page=N).
 *   • Refresh-safe, shareable, browser back/forward compatible.
 *   • Grid fades to 45 % opacity during fetch (no blank flash).
 *   • Scroll-to-top on every page change.
 *   • Only one page of data in memory at a time.
 *
 * Updated: All emoji icons replaced with SVG icons (stroke width 1.5).
 *
 * API: GET /api/public/products?per_page=9&page=N&sort_order=desc
 * Response: { current_page, last_page, per_page, total, data: [...] }
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";

/* ─── API base ─────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";
const PER_PAGE = 9;

/* ─── Design tokens — identical to Home.jsx ────────────────────────────── */
const T = {
  bg:           "#f6f9f7",
  surface:      "#ffffff",
  surfaceHigh:  "#eef4f0",
  border:       "rgba(15,42,30,0.08)",
  borderMid:    "rgba(15,42,30,0.14)",
  accent:       "#1f8a4c",
  accentDim:    "#176b3a",
  accentSubtle: "rgba(31,138,76,0.07)",
  textPrimary:  "#0f1f17",
  textSec:      "#475a52",
  textMuted:    "#7a8a82",
  font:         "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─── SVG Icons (stroke width 1.5, matching Projects page) ──────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  box: (
    <IconContext>
      <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 8h18M12 8v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  calendar: (
    <IconContext>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  alert: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12" cy="16" r="1" fill="currentColor"/>
    </IconContext>
  ),
  emptyBox: (
    <IconContext size={56}>
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 9h18M12 5v16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
};

/* ─── Helpers (unchanged) ───────────────────────────────────────────────── */
function stripHtml(html, max = 120) {
  if (!html) return "";
  const d = document.createElement("div");
  d.innerHTML = html;
  const t = (d.textContent || d.innerText || "").trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

function formatDate(str) {
  if (!str) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(str));
  } catch { return str; }
}

/* ─── Reveal on scroll (unchanged) ─────────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.06 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── buildPageRange ────────────────────────────────────────────────────────
   Returns array of page numbers / "…" for the pagination bar.
   Always includes: first, last, current ± 2 neighbours.
   e.g. current=5, last=12 → [1, "…", 3, 4, 5, 6, 7, "…", 12]
   ─────────────────────────────────────────────────────────────────────────── */
function buildPageRange(current, last) {
  if (last <= 1) return [1];
  const delta = 2;
  const range = [];
  for (let i = Math.max(2, current - delta); i <= Math.min(last - 1, current + delta); i++) {
    range.push(i);
  }
  const result = [1];
  if (range[0] > 2) result.push("…");
  range.forEach(p => result.push(p));
  if (range[range.length - 1] < last - 1) result.push("…");
  if (last > 1) result.push(last);
  return result;
}

/* ─── Styles ────────────────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');
    *, *::before, *::after { box-sizing: border-box; }
    html { overflow-x: hidden; scroll-behavior: smooth; }
    body { overflow-x: hidden; }
    img  { max-width: 100%; display: block; }
    a    { text-decoration: none; color: inherit; }

    .gp-container {
      width: 100%; max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    @keyframes gp-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position: 400px 0; }
    }
    @keyframes gp-pulse {
      0%   { transform: scale(1); opacity: .6; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    @keyframes gp-fade-up {
      from { opacity: 0; transform: translateY(18px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .gp-reveal { opacity: 0; transform: translateY(22px); transition: opacity .6s ease, transform .6s ease; }
    .gp-reveal.visible { opacity: 1; transform: none; }

    .gp-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gp-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    /* Chip */
    .gp-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-family: ${T.font}; font-size: 11px; font-weight: 700;
      letter-spacing: 1.6px; text-transform: uppercase;
      border-radius: 100px;
    }
    .gp-chip::before {
      content: '';
      width: 6px; height: 6px;
      background: ${T.accent};
      border-radius: 50%;
      animation: gp-pulse 1.5s ease-out infinite;
      flex-shrink: 0;
    }

    /* Buttons */
    .gp-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: ${T.accent}; color: #fff;
      font-family: ${T.font}; font-weight: 600;
      font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      border: none; cursor: pointer;
      min-height: 44px; white-space: nowrap;
      box-shadow: 0 2px 6px rgba(31,138,76,0.18);
      transition: all .2s ease;
    }
    .gp-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-1px);
      box-shadow: 0 6px 14px rgba(31,138,76,0.26);
    }
    .gp-btn-primary:disabled { opacity: .65; cursor: not-allowed; transform: none; }

    .gp-btn-outline {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 22px;
      background: transparent;
      border: 1.5px solid ${T.accent};
      color: ${T.accent};
      font-family: ${T.font}; font-weight: 600; font-size: 13px;
      border-radius: ${T.radiusSm};
      cursor: pointer; min-height: 40px;
      transition: all .2s ease;
    }
    .gp-btn-outline:hover { background: ${T.accent}; color: #fff; transform: translateY(-1px); }

    /* Hero (unchanged) */
    .gp-hero {
      position: relative;
      background: linear-gradient(135deg, #0a1a10 0%, #0f2d1a 50%, #1a4a28 100%);
      padding: clamp(80px, 12vw, 120px) 0 clamp(60px, 8vw, 80px);
      overflow: hidden;
    }
    .gp-hero::before {
      content: '';
      position: absolute; inset: 0;
      background-image:
        radial-gradient(circle at 25% 60%, rgba(31,138,76,.18) 0%, transparent 50%),
        radial-gradient(circle at 75% 30%, rgba(31,138,76,.10) 0%, transparent 50%);
    }
    .gp-hero-dots {
      position: absolute; inset: 0;
      background-image: radial-gradient(rgba(255,255,255,.05) 1px, transparent 1px);
      background-size: 28px 28px;
    }
    .gp-hero-inner { position: relative; z-index: 2; text-align: center; }
    .gp-hero h1 {
      font-family: ${T.font}; font-weight: 800;
      font-size: clamp(30px, 5vw, 52px);
      color: #fff; margin: 16px 0 14px; line-height: 1.2;
    }
    .gp-hero-sub {
      font-family: ${T.font};
      font-size: clamp(14px, 1.5vw, 17px);
      color: rgba(255,255,255,.65);
      max-width: 500px; margin: 0 auto 28px; line-height: 1.65;
    }
    .gp-breadcrumb {
      display: flex; align-items: center; justify-content: center;
      gap: 8px; flex-wrap: wrap;
      font-family: ${T.font}; font-size: 13px;
      color: rgba(255,255,255,.5);
    }
    .gp-breadcrumb a { color: rgba(255,255,255,.7); transition: color .2s; }
    .gp-breadcrumb a:hover { color: #fff; }
    .gp-breadcrumb-sep { opacity: .4; }
    .gp-breadcrumb-cur { color: ${T.accent}; font-weight: 600; }

    /* Section label */
    .gp-section-label {
      font-family: ${T.font}; font-weight: 800;
      font-size: clamp(18px, 1.8vw, 22px);
      color: ${T.textPrimary};
      margin: 24px 16px;
      display: flex; align-items: center; gap: 12px;
    }
    .gp-section-label::after {
      content: '';
      flex: 1; height: 2px;
      background: linear-gradient(to right, ${T.accent}, transparent);
      border-radius: 2px;
    }

    /* Product Card */
    .gp-product-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      display: flex; flex-direction: column;
      transition: transform .28s ease, box-shadow .28s ease, border-color .28s ease;
      animation: gp-fade-up .4s ease both;
    }
    .gp-product-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 16px 40px rgba(15,42,30,.12);
      border-color: rgba(31,138,76,.22);
    }
    .gp-product-img-wrap {
      position: relative;
      overflow: hidden;
      aspect-ratio: 4/3;
      background: linear-gradient(135deg, ${T.accentSubtle}, ${T.surfaceHigh});
      flex-shrink: 0;
    }
    .gp-product-img {
      width: 100%; height: 100%;
      object-fit: cover;
      transition: transform .5s ease, opacity .3s ease;
      opacity: 1;
    }
    .gp-product-card:hover .gp-product-img { transform: scale(1.06); opacity: .92; }
    .gp-product-img-placeholder {
      width: 100%; height: 100%;
      display: flex; align-items: center; justify-content: center;
      color: rgba(31,138,76,.3);
    }
    .gp-product-tag {
      position: absolute; top: 14px; left: 14px;
      padding: 4px 12px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.font}; font-size: 10px; font-weight: 700;
      letter-spacing: 1.2px; text-transform: uppercase;
      border-radius: 4px;
    }
    .gp-product-body {
      padding: clamp(16px, 2vw, 22px);
      display: flex; flex-direction: column; flex: 1;
    }
    .gp-product-title {
      font-family: ${T.font}; font-weight: 700;
      font-size: clamp(14px, 1.3vw, 16px);
      color: ${T.textPrimary}; line-height: 1.4;
      margin: 0 0 10px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .gp-product-excerpt {
      font-family: ${T.font}; font-size: 13px;
      color: ${T.textSec}; line-height: 1.65;
      margin: 0 0 16px; flex: 1;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .gp-product-footer {
      display: flex; align-items: center;
      justify-content: space-between; gap: 12px;
      padding-top: 14px;
      border-top: 1px solid ${T.border};
      margin-top: auto;
    }
    .gp-product-date {
      font-family: ${T.font}; font-size: 11px;
      color: ${T.textMuted};
      display: flex; align-items: center; gap: 5px;
    }
    .gp-product-cta {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 16px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,.2);
      color: ${T.accentDim};
      font-family: ${T.font}; font-weight: 600; font-size: 12px;
      border-radius: ${T.radiusSm};
      transition: all .2s ease;
      white-space: nowrap;
    }
    .gp-product-cta:hover { background: ${T.accent}; color: #fff; border-color: ${T.accent}; }

    /* Grid */
    .gp-product-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: clamp(16px, 2vw, 28px);
    }
    @media (max-width: 900px) { .gp-product-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 540px) { .gp-product-grid { grid-template-columns: 1fr; } }

    /* Empty / error state */
    .gp-state-box { text-align: center; padding: clamp(48px, 8vw, 96px) 16px; }

    /* Pagination */
    .gp-pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: clamp(40px, 6vw, 64px);
    }

    .gp-pg-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 40px;
      height: 40px;
      padding: 0 10px;
      border-radius: ${T.radiusSm};
      border: 1px solid ${T.borderMid};
      background: #fff;
      color: ${T.textSec};
      font-family: ${T.font};
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.18s ease;
      user-select: none;
      white-space: nowrap;
    }
    .gp-pg-btn:hover:not(:disabled):not(.gp-pg-btn--active) {
      border-color: ${T.accent};
      color: ${T.accentDim};
      background: ${T.accentSubtle};
    }
    .gp-pg-btn--active {
      background: ${T.accent};
      border-color: ${T.accent};
      color: #fff;
      font-weight: 700;
      cursor: default;
      box-shadow: 0 3px 10px rgba(31,138,76,0.28);
    }
    .gp-pg-btn:disabled { opacity: 0.35; cursor: not-allowed; }

    .gp-pg-ellipsis {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      height: 40px;
      color: ${T.textMuted};
      font-size: 14px;
      user-select: none;
    }

    .gp-pg-info {
      text-align: center;
      margin-top: 14px;
      font-size: 13px;
      font-family: ${T.font};
      color: ${T.textMuted};
    }

    /* Grid fade during page-change fetch */
    .gp-product-grid--fading {
      opacity: 0.45;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }
    .gp-product-grid--visible {
      opacity: 1;
      transition: opacity 0.3s ease;
    }

    /* Mobile: hide numbered buttons, show compact "X / Y" label */
    @media (max-width: 480px) {
      .gp-pg-numbered { display: none; }
      .gp-pg-mobile-info {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 80px;
        height: 40px;
        font-size: 13px;
        font-weight: 600;
        color: ${T.textSec};
        background: ${T.surfaceHigh};
        border: 1px solid ${T.borderMid};
        border-radius: ${T.radiusSm};
        padding: 0 14px;
        font-family: ${T.font};
      }
    }
    @media (min-width: 481px) { .gp-pg-mobile-info { display: none; } }
  `}</style>
);

/* ─── Skeletons (unchanged) ─────────────────────────────────────────────── */
function CardSkeleton() {
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: T.radiusLg, overflow: "hidden" }}>
      <div className="gp-skeleton" style={{ width: "100%", aspectRatio: "4/3" }} />
      <div style={{ padding: "clamp(16px,2vw,22px)" }}>
        <div className="gp-skeleton" style={{ width: "80%", height: 16, marginBottom: 10 }} />
        <div className="gp-skeleton" style={{ width: "100%", height: 13, marginBottom: 6 }} />
        <div className="gp-skeleton" style={{ width: "90%", height: 13, marginBottom: 6 }} />
        <div className="gp-skeleton" style={{ width: "65%", height: 13, marginBottom: 20 }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 14, borderTop: `1px solid ${T.border}` }}>
          <div className="gp-skeleton" style={{ width: 80, height: 11 }} />
          <div className="gp-skeleton" style={{ width: 90, height: 32, borderRadius: T.radiusSm }} />
        </div>
      </div>
    </div>
  );
}

/* ─── Product Card (updated: emoji → SVG) ────────────────────────────────── */
function ProductCard({ item, index }) {
  const title   = item.name ?? "Untitled Product";
  const excerpt = stripHtml(item.description, 130);
  const date    = formatDate(item.created_at);

  return (
    <Link to={`/products/${item.id}`} className="gp-product-card" style={{ animationDelay: `${(index % PER_PAGE) * 60}ms` }}>
      <div className="gp-product-img-wrap">
        {item.image_url ? (
          <img
            className="gp-product-img"
            src={item.image_url}
            alt={title}
            loading="lazy"
            onError={e => { e.currentTarget.style.display = "none"; }}
          />
        ) : (
          <div className="gp-product-img-placeholder" style={{ fontSize: 48 }}>
            {Icons.box}
          </div>
        )}
        <div className="gp-product-tag">Product</div>
      </div>
      <div className="gp-product-body">
        <h3 className="gp-product-title">{title}</h3>
        {excerpt && <p className="gp-product-excerpt">{excerpt}</p>}
        <div className="gp-product-footer">
          {date && (
            <span className="gp-product-date">
              <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.calendar}</span>
              {date}
            </span>
          )}
          <span className="gp-product-cta">View Details →</span>
        </div>
      </div>
    </Link>
  );
}

/* ─── Pagination Component ───────────────────────────────────────────────────
   Props:
     current : number  — active page (1-based)
     last    : number  — total pages
     total   : number  — total records
     perPage : number  — items per page
     loading : boolean — disables buttons while fetching
     onPage  : (n: number) => void
   ─────────────────────────────────────────────────────────────────────────── */
function Pagination({ current, last, total, perPage, loading, onPage }) {
  if (last <= 1) return null;

  const pages = buildPageRange(current, last);
  const from  = (current - 1) * perPage + 1;
  const to    = Math.min(current * perPage, total);

  return (
    <div>
      <nav className="gp-pagination" aria-label="Products pagination">

        {/* ← Prev */}
        <button
          className="gp-pg-btn"
          onClick={() => onPage(current - 1)}
          disabled={current === 1 || loading}
          aria-label="Previous page"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6"/>
          </svg>
          <span style={{ marginLeft: 2 }}>Prev</span>
        </button>

        {/* Mobile compact label */}
        <span className="gp-pg-mobile-info">{current} / {last}</span>

        {/* Numbered buttons — hidden ≤ 480 px */}
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`ellipsis-${i}`} className="gp-pg-ellipsis" aria-hidden="true">…</span>
          ) : (
            <button
              key={p}
              className={`gp-pg-btn gp-pg-numbered${p === current ? " gp-pg-btn--active" : ""}`}
              onClick={() => p !== current && onPage(p)}
              disabled={loading && p !== current}
              aria-label={`Page ${p}`}
              aria-current={p === current ? "page" : undefined}
            >
              {p}
            </button>
          )
        )}

        {/* Next → */}
        <button
          className="gp-pg-btn"
          onClick={() => onPage(current + 1)}
          disabled={current === last || loading}
          aria-label="Next page"
        >
          <span style={{ marginRight: 2 }}>Next</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6"/>
          </svg>
        </button>
      </nav>

      {/* Record range summary */}
      {total > 0 && (
        <p className="gp-pg-info">
          Showing {from}–{to} of {total} products
        </p>
      )}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function ProductsPage() {
  /* ── URL search params ──────────────────────────────────────────────────── */
  const [searchParams, setSearchParams] = useSearchParams();

  /* ── State ──────────────────────────────────────────────────────────────── */
  const [products,    setProducts]    = useState([]);
  const [currentPage, setCurrentPage] = useState(() => {
    const p = parseInt(searchParams.get("page") ?? "1", 10);
    return isNaN(p) || p < 1 ? 1 : p;
  });
  const [lastPage,  setLastPage]  = useState(1);
  const [total,     setTotal]     = useState(0);
  const [loading,   setLoading]   = useState(true);
  const [fading,    setFading]    = useState(false);
  const [error,     setError]     = useState(null);

  const sectionRef = useRef(null);
  const gridRef    = useReveal();

  /* ── Core fetch ──────────────────────────────────────────────────────────── */
  const fetchPage = useCallback(async (pageNum, isInitial = false) => {
    setError(null);
    if (isInitial) {
      setLoading(true);
    } else {
      setFading(true);
    }

    try {
      const url = `${API_BASE}/public/products?per_page=${PER_PAGE}&page=${pageNum}&sort_order=desc`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();

      const items = Array.isArray(json) ? json : (json.data ?? []);
      setProducts(items);
      setLastPage(json.last_page    ?? 1);
      setTotal(json.total           ?? items.length);
      setCurrentPage(json.current_page ?? pageNum);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setFading(false);
    }
  }, []);

  /* ── Initial load — hydrate from URL ───────────────────────────────────── */
  useEffect(() => {
    const urlPage = parseInt(searchParams.get("page") ?? "1", 10);
    const page    = isNaN(urlPage) || urlPage < 1 ? 1 : urlPage;
    fetchPage(page, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once; subsequent pages driven by handlePage

  /* ── Handle page navigation ─────────────────────────────────────────────── */
  const handlePage = useCallback((pageNum) => {
    if (pageNum < 1 || pageNum > lastPage || pageNum === currentPage) return;

    setSearchParams(pageNum === 1 ? {} : { page: String(pageNum) }, { replace: false });

    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

    fetchPage(pageNum, false);
  }, [currentPage, lastPage, fetchPage, setSearchParams]);

  /* ── Retry after error ──────────────────────────────────────────────────── */
  const handleRetry = useCallback(() => {
    fetchPage(currentPage, true);
  }, [currentPage, fetchPage]);

  /* ── Grid class ────────────────────────────────────────────────────────── */
  const gridClass = `gp-product-grid${fading ? " gp-product-grid--fading" : " gp-product-grid--visible"}`;

  return (
    <>
      <PageStyles />

      <section ref={sectionRef} style={{ background: T.bg, padding: "clamp(40px, 6vw, 64px) 0 clamp(48px, 8vw, 80px)" }}>
        <div className="gp-container">

          {/* ── Error state ── */}
          {error && !loading && (
            <div className="gp-state-box">
              <div style={{ fontSize: 48, marginBottom: 16, display: "inline-flex", color: "#dc2626" }}>{Icons.alert}</div>
              <h3 style={{ fontFamily: T.font, fontWeight: 700, fontSize: 22, color: T.textPrimary, marginBottom: 10 }}>
                Failed to load products
              </h3>
              <p style={{ fontFamily: T.font, fontSize: 14, color: T.textMuted, marginBottom: 10 }}>
                Make sure{" "}
                <code style={{ background: T.surfaceHigh, padding: "2px 6px", borderRadius: 4 }}>
                  Route::get('products', ...)
                </code>{" "}
                is registered under the{" "}
                <code style={{ background: T.surfaceHigh, padding: "2px 6px", borderRadius: 4 }}>public</code>{" "}
                group in{" "}
                <code style={{ background: T.surfaceHigh, padding: "2px 6px", borderRadius: 4 }}>api.php</code>.
              </p>
              <button className="gp-btn-primary" style={{ marginTop: 20 }} onClick={handleRetry}>
                Retry
              </button>
            </div>
          )}

          {/* ── Section heading ── */}
          {!loading && !error && products.length > 0 && (
            <h2 className="gp-section-label">All Products</h2>
          )}

          {/* ── Grid ── */}
          <div ref={gridRef} className="gp-reveal">
            {loading ? (
              <div className="gp-product-grid">
                {Array.from({ length: PER_PAGE }).map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : !error && products.length > 0 ? (
              <div className={gridClass}>
                {products.map((item, i) => (
                  <ProductCard key={item.id} item={item} index={i} />
                ))}
              </div>
            ) : !loading && !error && products.length === 0 ? (
              <div className="gp-state-box">
                <div style={{ fontSize: 56, marginBottom: 16, display: "inline-flex", color: T.textMuted }}>{Icons.emptyBox}</div>
                <h3 style={{ fontFamily: T.font, fontWeight: 700, fontSize: 22, color: T.textSec, marginBottom: 10 }}>
                  No products yet
                </h3>
                <p style={{ fontFamily: T.font, fontSize: 14, color: T.textMuted }}>
                  Products will appear here once published.
                </p>
              </div>
            ) : null}
          </div>

          {/* ── Pagination ── */}
          {!loading && !error && products.length > 0 && (
            <Pagination
              current={currentPage}
              last={lastPage}
              total={total}
              perPage={PER_PAGE}
              loading={fading}
              onPage={handlePage}
            />
          )}

        </div>
      </section>
    </>
  );
}