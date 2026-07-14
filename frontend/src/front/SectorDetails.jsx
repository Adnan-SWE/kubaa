/**
 * SectorDetails.jsx
 *
 * Dedicated Sector Details page for GPAD.
 * Route: /sectors/:id
 *
 */

import { useState, useEffect, useCallback } from "react"
import { Link, useParams } from "react-router-dom"

const API_BASE = import.meta.env.VITE_API_URL ?? "/api"

/* ─── Design Tokens ───────────────────────────────────── */
const T = {
  bg: "#f5f8f6",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#edf3ef",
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

/* ─── Font import ─────────────────────────────────────────────────────────── */
const FontImport = () => (
  <style>{`@import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');`}</style>
);

/* ─── All scoped CSS ──────────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    /* ── Reset & base ── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: hidden; }
    body {
      font-family: ${T.fontBody};
      background: ${T.bg};
      color: ${T.textPrimary};
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    img { max-width: 100%; display: block; }
    a  { color: inherit; text-decoration: none; }
    ul { list-style: none; }
    button { cursor: pointer; border: none; background: none; font-family: inherit; }
    ::selection { background: ${T.accent}; color: #fff; }

    /* ── Page wrapper ── */
    .sd-page {
      margin-top: var(--header-h, clamp(56px,8vw,80px));
      min-height: 100vh;
      background: ${T.bg};
    }
    @media (max-width:1024px) { .sd-page { margin-top: var(--header-h, clamp(56px,8vw,72px)); } }
    @media (max-width:640px)  { .sd-page { margin-top: var(--header-h, 56px); } }

    .sd-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px,5vw,64px);
    }

    /* ── Animations ── */
    @keyframes sd-fade-up  { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
    @keyframes sd-fade-in  { from { opacity:0; } to { opacity:1; } }
    @keyframes sd-shimmer  { 0% { background-position:-600px 0; } 100% { background-position:600px 0; } }
    @keyframes sd-line-grow{ from { transform:scaleX(0); } to { transform:scaleX(1); } }

    .sd-fade-up { animation: sd-fade-up 0.55s cubic-bezier(.4,0,.2,1) both; }
    .sd-fade-in { animation: sd-fade-in 0.45s ease both; }

    /* ── Skeleton shimmer ── */
    .sd-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: sd-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    /* ══════════════════════════════════════════
       PAGE TITLE BAR
       Replaces the hero — compact, branded header
       directly above the 50/50 grid.
       ══════════════════════════════════════════ */
    .sd-title-bar {
      background: linear-gradient(135deg, ${T.accentSubtle} 0%, rgba(238,244,240,0.4) 100%);
      border-bottom: 1px solid ${T.border};
      padding: clamp(24px,4vw,48px) 0 clamp(20px,3vw,36px);
    }
    .sd-title-bar-inner {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sd-title-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
    }
    .sd-title-eyebrow-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      background: ${T.accent};
      flex-shrink: 0;
    }
    .sd-title-eyebrow-text {
      font-family: ${T.fontDisplay};
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: ${T.accent};
    }
    .sd-title-heading {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(22px, 3.5vw, 44px);
      line-height: 1.1;
      letter-spacing: -0.025em;
      color: ${T.textPrimary};
    }
    .sd-title-heading-accent { color: ${T.accent}; }

    /* skeleton title bar */
    .sd-title-bar-skeleton {
      background: linear-gradient(135deg, ${T.accentSubtle} 0%, rgba(238,244,240,0.4) 100%);
      border-bottom: 1px solid ${T.border};
      padding: clamp(24px,4vw,48px) 0 clamp(20px,3vw,36px);
    }

    /* ══════════════════════════════════════════
       BODY + 50 / 50 LAYOUT
       Desktop  (≥1024px): 1fr 1fr
       Tablet   (768–1023px): stacked
       Mobile   (≤767px):   stacked
       ══════════════════════════════════════════ */
    .sd-body {
      padding: clamp(24px,3.5vw,48px) 0 clamp(40px,6vw,80px);
    }

    .sd-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(20px,3vw,40px);
      align-items: start;
    }
    @media (max-width: 1023px) {
      .sd-layout { grid-template-columns: 1fr; gap: clamp(16px,2.5vw,24px); }
    }

    /* ── Left column (50%) ── */
    .sd-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: clamp(16px,2vw,24px);
    }

    /* ── Sector image frame ── */
    .sd-image-frame {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      position: relative;
      box-shadow: 0 2px 16px rgba(15,42,30,0.05), 0 1px 3px rgba(15,42,30,0.04);
    }
    /* Accent top bar */
    .sd-image-frame::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 3px;
      background: linear-gradient(90deg, ${T.accent}, ${T.accentDim});
      border-radius: ${T.radiusLg} ${T.radiusLg} 0 0;
      z-index: 1;
    }
    .sd-image-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(20px,3vw,40px);
      background: ${T.surfaceHigh};
      min-height: clamp(200px,26vw,420px);
      overflow: hidden;
    }
    .sd-image-wrap img {
      width: 100%;
      height: auto;
      max-height: clamp(180px,24vw,400px);
      object-fit: contain;
      border-radius: ${T.radius};
      display: block;
      transition: transform 0.5s cubic-bezier(0.25,0.46,0.45,0.94);
    }
    @media (hover: hover) {
      .sd-image-frame:hover .sd-image-wrap img { transform: scale(1.025); }
    }
    .sd-image-placeholder {
      font-size: clamp(52px, 8vw, 88px);
      color: ${T.textMuted};
      opacity: 0.45;
      user-select: none;
    }

    /* ── Description card ── */
    .sd-description-card {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(20px,3vw,36px);
      box-shadow: 0 2px 14px rgba(15,42,30,0.04);
      position: relative;
      overflow: hidden;
    }
    /* Green left accent bar */
    .sd-description-card::before {
      content: '';
      position: absolute;
      top: 0; left: 0;
      width: 3px; height: 100%;
      background: linear-gradient(180deg, ${T.accent}, ${T.accentDim});
      border-radius: 0 0 0 ${T.radiusLg};
    }

    /* Section heading */
    .sd-card-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(15px,1.5vw,19px);
      color: ${T.textPrimary};
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .sd-card-title-line {
      flex: 1;
      height: 1.5px;
      background: ${T.border};
      transform-origin: left;
      animation: sd-line-grow 0.6s 0.3s cubic-bezier(.4,0,.2,1) both;
    }

    /* Rich HTML content rendered from API */
    .sd-rich-content {
      font-family: ${T.fontBody};
      font-size: clamp(14px, 1.05vw, 15.5px);
      color: ${T.textSec};
      line-height: 1.78;
    }
    .sd-rich-content p  { margin-bottom: 14px; }
    .sd-rich-content ul, .sd-rich-content ol {
      padding-left: 20px;
      margin-bottom: 14px;
    }
    .sd-rich-content li { margin-bottom: 7px; }
    .sd-rich-content ul > li::marker { color: ${T.accent}; }
    .sd-rich-content ol > li::marker { color: ${T.accentDim}; font-weight: 700; }
    .sd-rich-content strong, .sd-rich-content b { color: ${T.textPrimary}; font-weight: 700; }
    .sd-rich-content h1,.sd-rich-content h2,.sd-rich-content h3,
    .sd-rich-content h4,.sd-rich-content h5,.sd-rich-content h6 {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      color: ${T.textPrimary};
      line-height: 1.25;
      margin-top: 20px;
      margin-bottom: 10px;
    }
    .sd-rich-content a { color: ${T.accent}; text-decoration: underline; text-decoration-color: rgba(31,138,76,0.35); }
    .sd-rich-content a:hover { color: ${T.accentDim}; }

    /* ── Right column sidebar (50%) ── */
    .sd-sidebar {
      min-width: 0;
      position: sticky;
      top: clamp(72px,9vw,92px);
      display: flex;
      flex-direction: column;
      gap: clamp(14px,1.8vw,20px);
    }
    @media (max-width: 1023px) {
      .sd-sidebar { position: static; }
    }

    /* ── Metadata strip (inside sidebar on desktop) ── */
    .sd-meta-strip {
      display: flex;
      flex-direction: column;
      gap: 0;
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      box-shadow: 0 2px 14px rgba(15,42,30,0.04);
    }
    .sd-meta-strip-header {
      padding: 13px 18px 11px;
      border-bottom: 1px solid ${T.border};
      background: linear-gradient(135deg, ${T.accentSubtle} 0%, transparent 100%);
    }
    .sd-meta-strip-label {
      font-family: ${T.fontDisplay};
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1.1px;
      color: ${T.accent};
    }
    .sd-meta-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 18px;
      border-bottom: 1px solid ${T.border};
    }
    .sd-meta-row:last-child { border-bottom: none; }
    .sd-meta-row-icon {
      color: ${T.accent};
      flex-shrink: 0;
      display: flex;
      align-items: center;
    }
    .sd-meta-row-content { display: flex; flex-direction: column; gap: 1px; }
    .sd-meta-row-key {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: ${T.textMuted};
    }
    .sd-meta-row-val {
      font-family: ${T.fontDisplay};
      font-size: 13px;
      font-weight: 600;
      color: ${T.textPrimary};
    }

    /* ── Related sectors card ── */
    .sd-sidebar-card {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      box-shadow: 0 2px 14px rgba(15,42,30,0.04);
    }
    .sd-sidebar-header {
      padding: 13px 18px 11px;
      border-bottom: 1px solid ${T.border};
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: linear-gradient(135deg, ${T.accentSubtle} 0%, transparent 100%);
    }
    .sd-sidebar-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: 13px;
      color: ${T.textPrimary};
    }

    .sd-related-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-bottom: 1px solid ${T.border};
      transition: background 0.18s;
      text-decoration: none;
      color: inherit;
    }
    .sd-related-item:last-child { border-bottom: none; }
    .sd-related-item:hover { background: ${T.accentSubtle}; }
    .sd-related-thumb {
      width: 44px; height: 36px;
      border-radius: 8px;
      overflow: hidden;
      flex-shrink: 0;
      background: ${T.surfaceHigh};
    }
    .sd-related-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .sd-related-name {
      font-family: ${T.fontDisplay};
      font-size: 12.5px;
      font-weight: 600;
      color: ${T.textPrimary};
      line-height: 1.35;
      flex: 1;
      min-width: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .sd-related-arrow {
      color: ${T.textMuted};
      flex-shrink: 0;
      transition: color 0.18s, transform 0.18s;
    }
    .sd-related-item:hover .sd-related-arrow { color: ${T.accent}; transform: translateX(3px); }

    /* ══════════════════════════════════════════
       ERROR / EMPTY STATES
       ══════════════════════════════════════════ */
    .sd-state-center {
      min-height: 50vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 24px;
    }
    .sd-state-box {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(32px,4vw,52px) clamp(24px,4vw,44px);
      text-align: center;
      max-width: 440px;
      box-shadow: 0 4px 20px rgba(15,42,30,0.06);
    }
    .sd-state-icon { font-size: 40px; margin-bottom: 16px; }
    .sd-state-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: 20px;
      color: ${T.textPrimary};
      margin-bottom: 8px;
    }
    .sd-state-body {
      font-size: 14px;
      color: ${T.textMuted};
      line-height: 1.6;
      margin-bottom: 20px;
    }
    .sd-btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: ${T.accent};
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 14px;
      border-radius: ${T.radiusSm};
      transition: all 0.22s cubic-bezier(.4,0,.2,1);
      box-shadow: 0 2px 12px rgba(31,138,76,0.28);
      cursor: pointer;
    }
    .sd-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 8px 22px rgba(31,138,76,0.32);
    }

    /* ══════════════════════════════════════════
       SKELETON
       ══════════════════════════════════════════ */
    .sd-skeleton-body {
      padding: clamp(24px,3.5vw,48px) 0 clamp(40px,6vw,80px);
    }
  `}</style>
);

/* ─── useFetch (same pattern as Home.jsx) ────────────────────────────────── */
function useFetch(endpoint, params = "") {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}${endpoint}${params ? `?${params}` : ""}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, params]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, retry: load };
}

/* ─── Page title bar (replaces hero) ─────────────────────────────────────── */
function PageTitleBar({ sector }) {
  if (!sector) return null;

  const words = sector.name ? sector.name.split(" ") : [];
  const mid   = Math.ceil(words.length / 2);

  return (
    <div className="sd-title-bar">
      <div className="sd-container">
        <div className="sd-title-bar-inner sd-fade-up">
          <div className="sd-title-eyebrow">
            <span className="sd-title-eyebrow-dot" aria-hidden="true" />
            <span className="sd-title-eyebrow-text">Working Domain</span>
          </div>
          <h1 className="sd-title-heading">
            {words.length > 0 ? (
              <>
                {words.slice(0, mid).join(" ")}{" "}
                <span className="sd-title-heading-accent">
                  {words.slice(mid).join(" ")}
                </span>
              </>
            ) : (
              "Sector Details"
            )}
          </h1>
        </div>
      </div>
    </div>
  );
}

/* ─── Metadata strip (now a sidebar widget) ──────────────────────────────── */
function MetaStrip({ sector }) {
  const fmt = (d) => {
    try { return new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); }
    catch { return ""; }
  };

  if (!sector) return null;

  return (
    <div className="sd-meta-strip sd-fade-in" style={{ animationDelay: "0.08s" }}>
      <div className="sd-meta-strip-header">
        <span className="sd-meta-strip-label">Sector Info</span>
      </div>

      <div className="sd-meta-row">
        <span className="sd-meta-row-icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="3" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.6"/>
            <path d="M1 6h12" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M4 1v3M10 1v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>
        </span>
        <div className="sd-meta-row-content">
          <span className="sd-meta-row-key">Added</span>
          <span className="sd-meta-row-val">{fmt(sector.created_at)}</span>
        </div>
      </div>

      {sector.updated_at && sector.updated_at !== sector.created_at && (
        <div className="sd-meta-row">
          <span className="sd-meta-row-icon" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.6"/>
              <path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
          <div className="sd-meta-row-content">
            <span className="sd-meta-row-key">Last Updated</span>
            <span className="sd-meta-row-val">{fmt(sector.updated_at)}</span>
          </div>
        </div>
      )}

      <div className="sd-meta-row">
        <span className="sd-meta-row-icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1L8.8 5H13L9.6 7.6L10.9 12L7 9.4L3.1 12L4.4 7.6L1 5H5.2L7 1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
        </span>
        <div className="sd-meta-row-content">
          <span className="sd-meta-row-key">Classification</span>
          <span className="sd-meta-row-val">GPAD Core Sector</span>
        </div>
      </div>

      <div className="sd-meta-row">
        <span className="sd-meta-row-icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="2" y="2" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M5 7h4M7 5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </span>
        <div className="sd-meta-row-content">
          <span className="sd-meta-row-key">Sector ID</span>
          <span className="sd-meta-row-val">#{sector.id}</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Related sectors sidebar card ───────────────────────────────────────── */
function RelatedSectors({ currentId, sectors }) {
  const others = sectors.filter((s) => String(s.id) !== String(currentId)).slice(0, 8);
  if (!others.length) return null;

  return (
    <div className="sd-sidebar-card">
      <div className="sd-sidebar-header">
        <span className="sd-sidebar-title">Other Sectors</span>
        <Link
          to="/#domains"
          style={{ fontSize: 12, color: T.accent, fontFamily: T.fontDisplay, fontWeight: 700 }}
        >
          View All
        </Link>
      </div>
      {others.map((s) => (
        <Link key={s.id} to={`/sectors/${s.id}`} className="sd-related-item">
          <div className="sd-related-thumb">
            {s.image_url
              ? <img src={s.image_url} alt={s.name} loading="lazy"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              : <div style={{ width: "100%", height: "100%", background: T.accentSubtle, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🌍</div>
            }
          </div>
          <span className="sd-related-name">{s.name}</span>
          <span className="sd-related-arrow" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M2 6.5h9M7 2.5l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </Link>
      ))}
    </div>
  );
}

/* ─── Skeleton layout while loading ──────────────────────────────────────── */
function BodySkeleton() {
  return (
    <>
      {/* Title bar skeleton */}
      <div className="sd-title-bar-skeleton">
        <div className="sd-container">
          <div className="sd-skeleton" style={{ width: 100, height: 12, borderRadius: 100, marginBottom: 12 }} />
          <div className="sd-skeleton" style={{ width: "48%", height: 36, borderRadius: 8 }} />
        </div>
      </div>

      {/* Body skeleton */}
      <div className="sd-body sd-skeleton-body">
        <div className="sd-container">
          <div className="sd-layout">

            {/* Left column skeleton: image + description */}
            <div style={{ display: "flex", flexDirection: "column", gap: "clamp(16px,2vw,24px)" }}>
              <div className="sd-skeleton" style={{ width: "100%", minHeight: "clamp(200px,26vw,380px)", borderRadius: 20 }} />
              <div style={{ background: "#fff", border: "1px solid rgba(15,42,30,0.08)", borderRadius: 20, padding: "clamp(20px,3vw,36px)" }}>
                <div className="sd-skeleton" style={{ width: "50%", height: 18, marginBottom: 20, borderRadius: 6 }} />
                {[100, 100, 70, 100, 100, 65].map((w, i) => (
                  <div key={i} className="sd-skeleton" style={{ width: `${w}%`, height: 13, marginBottom: 10, borderRadius: 4 }} />
                ))}
              </div>
            </div>

            {/* Right column skeleton: meta + related list */}
            <div style={{ display: "flex", flexDirection: "column", gap: "clamp(14px,1.8vw,20px)" }}>
              {/* Meta card skeleton */}
              <div style={{ background: "#fff", border: "1px solid rgba(15,42,30,0.08)", borderRadius: 20, overflow: "hidden" }}>
                <div style={{ padding: "13px 18px 11px", borderBottom: "1px solid rgba(15,42,30,0.08)" }}>
                  <div className="sd-skeleton" style={{ width: 80, height: 11, borderRadius: 6 }} />
                </div>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} style={{ display: "flex", gap: 10, padding: "11px 18px", borderBottom: "1px solid rgba(15,42,30,0.08)", alignItems: "center" }}>
                    <div className="sd-skeleton" style={{ width: 14, height: 14, borderRadius: 4, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div className="sd-skeleton" style={{ width: "40%", height: 9, borderRadius: 4, marginBottom: 5 }} />
                      <div className="sd-skeleton" style={{ width: "65%", height: 12, borderRadius: 4 }} />
                    </div>
                  </div>
                ))}
              </div>
              {/* Related sectors skeleton */}
              <div style={{ background: "#fff", border: "1px solid rgba(15,42,30,0.08)", borderRadius: 20, overflow: "hidden" }}>
                <div style={{ padding: "13px 18px 11px", borderBottom: "1px solid rgba(15,42,30,0.08)" }}>
                  <div className="sd-skeleton" style={{ width: 100, height: 12, borderRadius: 6 }} />
                </div>
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} style={{ display: "flex", gap: 10, padding: "10px 14px", borderBottom: "1px solid rgba(15,42,30,0.08)", alignItems: "center" }}>
                    <div className="sd-skeleton" style={{ width: 44, height: 36, borderRadius: 8, flexShrink: 0 }} />
                    <div className="sd-skeleton" style={{ flex: 1, height: 13, borderRadius: 4 }} />
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Error state ─────────────────────────────────────────────────────────── */
function ErrorState({ onRetry }) {
  return (
    <div className="sd-state-center">
      <div className="sd-state-box">
        <div className="sd-state-icon" aria-hidden="true">⚠️</div>
        <h2 className="sd-state-title">Could Not Load Sector</h2>
        <p className="sd-state-body">
          There was a problem fetching this sector's details. Please check your connection and try again.
        </p>
        <button className="sd-btn-primary" onClick={onRetry}>
          Try Again
        </button>
      </div>
    </div>
  );
}

/* ─── Not found state ─────────────────────────────────────────────────────── */
function NotFoundState() {
  return (
    <div className="sd-state-center">
      <div className="sd-state-box">
        <div className="sd-state-icon" aria-hidden="true">🔍</div>
        <h2 className="sd-state-title">Sector Not Found</h2>
        <p className="sd-state-body">
          The sector you're looking for doesn't exist or may have been removed.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/#domains" className="sd-btn-primary">
            All Sectors
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN EXPORT — SectorDetails page
   ═══════════════════════════════════════════════════════════════════════════ */
export default function SectorDetails() {
  const { id } = useParams();

  /* Fetch the individual sector */
  const {
    data: sectorData,
    loading: sectorLoading,
    error: sectorError,
    retry: retryOne,
  } = useFetch(`/public/sectors/${id}`);

  /* Fetch all sectors for the sidebar — same call Home.jsx already makes */
  const {
    data: allData,
    loading: allLoading,
  } = useFetch("/public/sectors", "per_page=100&sort_field=created_at&sort_order=desc");

  const sector  = sectorData ?? null;
  const sectors = allData?.data ?? [];

  /* Scroll to top whenever the id param changes */
  useEffect(() => { window.scrollTo({ top: 0 }); }, [id]);

  const isLoading  = sectorLoading;
  const isNotFound = !sectorLoading && !sectorError && !sector;

  return (
    <>
      <FontImport />
      <PageStyles />

      <div className="sd-page">

        {/* ── Loading skeleton (title bar + body) ───────────────────── */}
        {isLoading && <BodySkeleton />}

        {/* ── Error state ───────────────────────────────────────────── */}
        {sectorError && !sectorLoading && (
          <div className="sd-container">
            <ErrorState onRetry={retryOne} />
          </div>
        )}

        {/* ── Not found ─────────────────────────────────────────────── */}
        {isNotFound && <NotFoundState />}

        {/* ── Loaded content ────────────────────────────────────────── */}
        {!isLoading && !sectorError && sector && (
          <>
            {/* Page title bar — replaces hero */}
            <PageTitleBar sector={sector} />

            {/* 50 / 50 body */}
            <div className="sd-body">
              <div className="sd-container">
                <div className="sd-layout">

                  {/* ── LEFT (50%): Image + Description ─────────────── */}
                  <main className="sd-main" aria-label="Sector details">

                    {/* Sector image */}
                    <div
                      className="sd-image-frame sd-fade-up"
                      style={{ animationDelay: "0s" }}
                    >
                      <div className="sd-image-wrap">
                        {sector.image_url ? (
                          <img
                            src={sector.image_url}
                            alt={sector.name}
                            loading="lazy"
                            onError={(e) => { e.currentTarget.style.display = "none"; }}
                          />
                        ) : (
                          <span className="sd-image-placeholder" aria-hidden="true">🌍</span>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    <article
                      className="sd-description-card sd-fade-up"
                      style={{ animationDelay: "0.1s" }}
                      aria-labelledby="sd-section-title"
                    >
                      <h2 className="sd-card-title" id="sd-section-title">
                        About This Sector
                        <span className="sd-card-title-line" aria-hidden="true" />
                      </h2>

                      {sector.description ? (
                        <div
                          className="sd-rich-content"
                          dangerouslySetInnerHTML={{ __html: sector.description }}
                        />
                      ) : (
                        <p style={{ color: T.textMuted, fontSize: 14 }}>
                          No description available for this sector yet.
                        </p>
                      )}
                    </article>
                  </main>

                  {/* ── RIGHT (50%): Meta info + Related sectors ─────── */}
                  <aside className="sd-sidebar" aria-label="Sector information">

                    {/* Metadata card */}
                    <MetaStrip sector={sector} />

                    {/* Related sectors list */}
                    {!allLoading && sectors.length > 1 && (
                      <RelatedSectors currentId={id} sectors={sectors} />
                    )}

                  </aside>

                </div>
              </div>
            </div>
          </>
        )}

      </div>
    </>
  );
}