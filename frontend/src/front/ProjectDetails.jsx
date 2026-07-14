/**
 * ProjectDetails.jsx — v4 (Structured 2-Column Row Layout)
 *
 * Changes from v3:
 *  ① LAYOUT — Left col: Row 1 (Image) + Row 2 (Overview/meta card).
 *             Right col: Single full-height section (Title + Description).
 *  ② RIGHT COL — Holds the project title, meta pills, sectors, description,
 *    and CTA buttons. Takes full vertical height of the layout.
 *  ③ LEFT COL ROW 2 — Info/overview card with status, year, client, funded_by,
 *    sectors, and Get In Touch CTA.
 *  ④ SKELETON — Updated to mirror the new row-based layout (hero skeleton removed).
 *  ⑤ RESPONSIVE — Tablet: 45/55 split; mobile stacks image → overview → title+desc.
 *  ⑥ NO FUNCTIONAL CHANGES — All API calls, routing, data derivation, error/loading
 *    states, and component logic are identical to v3.
 *
 *  Updated: All emoji icons replaced with SVG icons (stroke width 1.5).
 *  Removed hero skeleton preloader (no hero section on page).
 */

import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens (identical to Home.jsx + Projects.jsx) ──────────────── */
const T = {
  bg:           "#f6f9f7",
  bgDeep:       "#ffffff",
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
  calendar: (
    <IconContext>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  building: (
    <IconContext>
      <rect x="4" y="4" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 8h8M8 12h4M8 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="14" y="12" width="2" height="6" fill="currentColor" opacity="0.4"/>
    </IconContext>
  ),
  money: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M12 6v4M12 14v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M9 9c0-1.1.9-2 2-2h2c1.1 0 2 .9 2 2s-.9 2-2 2h-2c-1.1 0-2 .9-2 2s.9 2 2 2h2c1.1 0 2-.9 2-2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  construction: (
    <IconContext>
      <path d="M20 12L18 4H6L4 12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      <rect x="2" y="12" width="20" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 12V8M12 12V8M16 12V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  search: (
    <IconContext>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="15" y1="15" x2="21" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  alert: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12" cy="16" r="1" fill="currentColor"/>
    </IconContext>
  ),
  arrowRight: (
    <IconContext>
      <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <polyline points="12 5 19 12 12 19" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  arrowUpRight: (
    <IconContext>
      <line x1="7" y1="17" x2="17" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <polyline points="7 7 17 7 17 17" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
};

/* ─────────────────────────────────────────────────────────────────────────
   PAGE STYLES
   ───────────────────────────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

    *, *::before, *::after { box-sizing: border-box; }
    html { overflow-x: hidden; scroll-behavior: smooth; }
    body { overflow-x: hidden; font-family: ${T.fontDisplay}; margin: 0; }
    img  { max-width: 100%; display: block; }
    a    { color: inherit; text-decoration: none; }

    /* ── Container ── */
    .gw-container {
      width: 100%; max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    /* ── Keyframes ── */
    @keyframes gw-pulse-ring {
      0%   { transform: scale(1); opacity: 0.6; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    @keyframes gw-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position:  400px 0; }
    }
    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(18px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* ── Skeleton shimmer ── */
    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    /* ── Chip label ── */
    .gw-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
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

    /* ── Status badges ── */
    .sb {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 10px; border-radius: 100px;
      font-size: 10.5px; font-weight: 700;
      letter-spacing: 0.5px; text-transform: uppercase;
      border: 1px solid; white-space: nowrap;
    }
    .sb::before {
      content: '';
      width: 6px; height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .sb-ongoing   { background: #fef3c7; color: #92400e; border-color: #fde68a; }
    .sb-ongoing::before   { background: #f59e0b; }
    .sb-completed { background: #d1fae5; color: #065f46; border-color: #a7f3d0; }
    .sb-completed::before { background: #10b981; }
    .sb-planned   { background: #dbeafe; color: #1e40af; border-color: #bfdbfe; }
    .sb-planned::before   { background: #3b82f6; }

    /* ── Buttons ── */
    .gw-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: ${T.accent}; color: #fff;
      font-weight: 600; font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s;
      min-height: 44px; white-space: nowrap;
      box-shadow: 0 2px 6px rgba(31,138,76,0.18);
      border: none; cursor: pointer; text-decoration: none;
    }
    .gw-btn-primary:hover {
      background: ${T.accentDim}; transform: translateY(-1px);
      box-shadow: 0 6px 14px rgba(31,138,76,0.25);
    }

    .gw-btn-ghost {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: #fff; border: 1px solid ${T.borderMid};
      color: ${T.textPrimary};
      font-weight: 600; font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s; min-height: 44px; white-space: nowrap;
      cursor: pointer; text-decoration: none;
    }
    .gw-btn-ghost:hover {
      background: ${T.surfaceHigh}; border-color: ${T.accent};
      color: ${T.accentDim}; transform: translateY(-1px);
    }

    /* ── Meta pill ── */
    .meta-pill {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 8px 16px; border-radius: 100px;
      background: ${T.surfaceHigh}; border: 1px solid ${T.border};
      font-size: 13px; color: ${T.textSec}; font-weight: 500;
      white-space: nowrap;
    }
    .meta-pill strong { color: ${T.textPrimary}; font-weight: 700; }

    /* ── Sector tag ── */
    .sector-tag {
      display: inline-flex; align-items: center;
      padding: 6px 14px; border-radius: 100px;
      background: ${T.accentSubtle}; border: 1px solid rgba(31,138,76,0.2);
      color: ${T.accentDim}; font-size: 12px; font-weight: 700;
      letter-spacing: 0.3px;
    }

    /* ── Rich text description ── */
    .proj-description {
      font-size: clamp(14px, 1.5vw, 16px);
      color: ${T.textSec};
      line-height: 1.85;
      width: 100%;
      max-width: 100%;
    }
    .proj-description p  { margin: 0 0 1.2em; }
    .proj-description ul,
    .proj-description ol { padding-left: 1.5em; margin: 0 0 1.2em; }

    /* ── Info sidebar card ── */
    .info-card {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(20px, 3vw, 28px);
      position: sticky;
      top: 24px;
    }
    .info-row {
      display: flex; flex-direction: column; gap: 4px;
      padding: 14px 0; border-bottom: 1px solid ${T.border};
    }
    .info-row:last-child  { border-bottom: none; padding-bottom: 0; }
    .info-row:first-child { padding-top: 0; }
    .info-label {
      font-size: 10.5px; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.8px;
      color: ${T.textMuted};
    }
    .info-value {
      font-size: 14px; font-weight: 600;
      color: ${T.textPrimary}; line-height: 1.4;
    }

    /* ── Divider line ── */
    .gw-divider {
      height: 1px;
      background: ${T.border};
      margin: 0 0 28px;
    }

    /* ── Section label ── */
    .section-label {
      font-size: 11px; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.8px;
      color: ${T.textMuted}; margin-bottom: 10px;
    }

    /* ═══════════════════════════════════════════════════════════════════
       2-COLUMN ROW-BASED LAYOUT
       Left col:  Row 1 = Image card  |  Row 2 = Overview/meta card
       Right col: Full height         = Title + Description
       ═══════════════════════════════════════════════════════════════════ */

    /* Outer split wrapper */
    .split-layout {
      display: grid;
      grid-template-columns: 42fr 58fr;
      gap: clamp(28px, 4vw, 52px);
      align-items: stretch;
    }

    /* ── LEFT COLUMN: stacked rows ── */
    .split-left {
      display: flex;
      flex-direction: column;
      gap: clamp(20px, 2.5vw, 28px);
    }

    /* Row 1 — Project Image card */
    .project-img-card {
      background: ${T.surfaceHigh};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: clamp(16px, 2vw, 24px);
      min-height: clamp(180px, 20vw, 280px);
      box-shadow: 0 4px 16px rgba(15,42,30,0.06);
      overflow: hidden;
    }
    .project-img-card img {
      width: 100%;
      height: auto;
      max-height: clamp(180px, 22vw, 280px);
      object-fit: contain;
      display: block;
      border-radius: ${T.radius};
    }
    .project-img-placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: clamp(48px, 8vw, 80px) 0;
    }

    /* Image badge row (status + year) shown below image inside card */
    .img-badge-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding-top: 14px;
      border-top: 1px solid ${T.border};
      margin-top: 16px;
      width: 100%;
    }
    .img-year-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 5px 12px; border-radius: 100px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.2);
      color: ${T.accentDim};
      font-size: 12px; font-weight: 700;
    }

    /* Row 2 — Overview / meta info card (fills remaining left height) */
    .overview-card {
      flex: 1;
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(20px, 2.5vw, 28px);
      display: flex;
      flex-direction: column;
      gap: 0;
    }
    .overview-card-title {
      font-size: 11px; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.9px;
      color: ${T.textMuted}; margin: 0 0 16px;
    }

    /* ── RIGHT COLUMN: full-height title + description card ── */
    .split-right {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(28px, 3.5vw, 44px);
      display: flex;
      flex-direction: column;
    }

    /* Title area inside right column */
    .right-col-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(22px, 2.8vw, 36px);
      line-height: 1.15;
      letter-spacing: -0.03em;
      color: ${T.textPrimary};
      margin: 0 0 20px;
    }

    /* Description wrapper fills available space */
    .right-col-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    /* ── Tablet: 45/55 ── */
    @media (max-width: 1024px) and (min-width: 768px) {
      .split-layout {
        grid-template-columns: 45fr 55fr;
        gap: clamp(20px, 3vw, 32px);
        align-items: start;
      }
      .split-right {
        position: static;
      }
    }

    /* ── Mobile: full stack ── */
    @media (max-width: 767px) {
      .split-layout {
        grid-template-columns: 1fr;
        align-items: start;
      }
      .split-left { gap: 16px; }
      .project-img-card { min-height: 160px; }
      .overview-card { flex: none; }
      .split-right { padding: clamp(20px, 5vw, 28px); }
    }

    /* ── Loading skeleton wrapper ── */
    .detail-loading-wrap {
      background: ${T.bgDeep};
      min-height: 80vh;
      padding: clamp(32px, 5vw, 56px) 0 clamp(60px, 8vw, 100px);
    }
  `}</style>
);

/* ─────────────────────────────────────────────────────────────────────────
   STATUS BADGE
   ───────────────────────────────────────────────────────────────────────── */
function StatusBadge({ status }) {
  if (!status) return <span className="sb sb-planned">Unknown</span>;
  const s = (status ?? "").toLowerCase();
  let cls = "planned";
  if (s.includes("ongoing") || s.includes("active") || s.includes("progress")) cls = "ongoing";
  else if (s.includes("complet") || s.includes("done") || s.includes("finish")) cls = "completed";
  return <span className={`sb sb-${cls}`}>{status}</span>;
}

/* ─────────────────────────────────────────────────────────────────────────
   LOADING SKELETON  (mirrors the 50/50 split layout — hero section removed)
   ───────────────────────────────────────────────────────────────────────── */
function LoadingSkeleton() {
  return (
    <section style={{
      background: T.bgDeep,
      padding: "clamp(32px,5vw,56px) 0 clamp(60px,8vw,100px)",
    }}>
      <div className="gw-container">
        <div className="split-layout">

          {/* Left col skeleton: Row 1 image + Row 2 overview */}
          <div className="split-left">
            {/* Row 1 — Image card */}
            <div style={{
              background: T.surfaceHigh,
              border: `1px solid ${T.border}`,
              borderRadius: T.radiusLg,
              padding: "clamp(16px,2vw,24px)",
              minHeight: "clamp(180px,20vw,280px)",
              display: "flex", flexDirection: "column", gap: 16,
              alignItems: "center", justifyContent: "center",
            }}>
              <div className="gw-skeleton" style={{ width: "100%", height: "clamp(160px,18vw,240px)", borderRadius: T.radius }} />
              <div style={{ display: "flex", gap: 10, width: "100%" }}>
                <div className="gw-skeleton" style={{ width: 90, height: 26, borderRadius: 100 }} />
                <div className="gw-skeleton" style={{ width: 76, height: 26, borderRadius: 100 }} />
              </div>
            </div>
            {/* Row 2 — Overview card */}
            <div style={{
              flex: 1,
              background: "#fff",
              border: `1px solid ${T.border}`,
              borderRadius: T.radiusLg,
              padding: "clamp(20px,2.5vw,28px)",
            }}>
              <div className="gw-skeleton" style={{ width: 110, height: 11, marginBottom: 20, borderRadius: 4 }} />
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} style={{ paddingBottom: 14, marginBottom: 14, borderBottom: `1px solid ${T.border}` }}>
                  <div className="gw-skeleton" style={{ width: 60, height: 10, marginBottom: 8, borderRadius: 4 }} />
                  <div className="gw-skeleton" style={{ width: "80%", height: 16, borderRadius: 6 }} />
                </div>
              ))}
              <div className="gw-skeleton" style={{ width: "100%", height: 44, borderRadius: T.radiusSm, marginTop: 4 }} />
            </div>
          </div>

          {/* Right col skeleton: full-height title + description */}
          <div style={{
            background: "#fff",
            border: `1px solid ${T.border}`,
            borderRadius: T.radiusLg,
            padding: "clamp(28px,3.5vw,44px)",
            display: "flex", flexDirection: "column", gap: 0,
          }}>
            {/* Chip + status */}
            <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
              <div className="gw-skeleton" style={{ width: 120, height: 26, borderRadius: 100 }} />
              <div className="gw-skeleton" style={{ width: 80, height: 26, borderRadius: 100 }} />
            </div>
            {/* Title */}
            <div className="gw-skeleton" style={{ width: "88%", height: 36, marginBottom: 10, borderRadius: 8 }} />
            <div className="gw-skeleton" style={{ width: "62%", height: 36, marginBottom: 28, borderRadius: 8 }} />
            {/* Meta pills */}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 28 }}>
              {[110, 130, 150].map(w => (
                <div key={w} className="gw-skeleton" style={{ width: w, height: 36, borderRadius: 100 }} />
              ))}
            </div>
            {/* Divider */}
            <div className="gw-skeleton" style={{ width: "100%", height: 1, marginBottom: 28 }} />
            {/* Description lines */}
            {[100, 95, 98, 88, 93, 96, 80, 90, 75].map((pct, i) => (
              <div key={i} className="gw-skeleton" style={{ width: `${pct}%`, height: 15, marginBottom: 11, borderRadius: 6 }} />
            ))}
            {/* CTA */}
            <div style={{ display: "flex", gap: 14, marginTop: "clamp(36px,5vw,48px)", flexWrap: "wrap" }}>
              <div className="gw-skeleton" style={{ width: 132, height: 44, borderRadius: T.radiusSm }} />
              <div className="gw-skeleton" style={{ width: 176, height: 44, borderRadius: T.radiusSm }} />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ERROR STATE  (updated with SVG icons)
   ───────────────────────────────────────────────────────────────────────── */
function ErrorState({ message, onRetry }) {
  const is404 = message.includes("404");
  return (
    <section style={{ background: T.bgDeep, minHeight: "70vh", display: "flex", alignItems: "center" }}>
      <div className="gw-container" style={{ textAlign: "center", padding: "clamp(60px,10vw,120px) 0" }}>
        <div style={{ fontSize: 52, marginBottom: 16, display: "inline-flex", color: T.textMuted }}>
          {is404 ? Icons.search : Icons.alert}
        </div>
        <h2 style={{
          fontFamily: T.fontDisplay, fontWeight: 700,
          fontSize: "clamp(18px,2.5vw,26px)", color: T.textPrimary, marginBottom: 12,
        }}>
          {is404 ? "Project Not Found" : "Something Went Wrong"}
        </h2>
        <p style={{ fontSize: 15, color: T.textSec, maxWidth: 400, margin: "0 auto 28px" }}>
          {is404
            ? "The project you're looking for doesn't exist or has been removed."
            : "We couldn't load this project. Please check your connection and try again."}
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {!is404 && onRetry && (
            <button onClick={onRetry} className="gw-btn-ghost">Try Again</button>
          )}
          <Link to="/projects" className="gw-btn-ghost">← Back to Projects</Link>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   CTA SECTION  (unchanged, only arrow replaced)
   ───────────────────────────────────────────────────────────────────────── */
function CtaSection() {
  return (
    <section style={{ background: T.bg, padding: "clamp(48px,7vw,80px) 0" }}>
      <div className="gw-container" style={{ textAlign: "center" }}>
        <div className="gw-chip" style={{ marginBottom: 14 }}>Explore More</div>
        <h2 style={{
          fontFamily: T.fontDisplay, fontWeight: 800,
          fontSize: "clamp(20px,3vw,32px)", color: T.textPrimary, marginBottom: 12,
        }}>
          View All <span style={{ color: T.accentDim }}>Projects</span>
        </h2>
        <p style={{ fontSize: 15, color: T.textSec, maxWidth: 440, margin: "0 auto 28px", lineHeight: 1.7 }}>
          Discover GPAD's full portfolio of development and infrastructure projects.
        </p>
        <Link to="/projects" className="gw-btn-primary" style={{ margin: "0 auto" }}>
          ← Browse All Projects
        </Link>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PROJECT DETAILS PAGE
   ───────────────────────────────────────────────────────────────────────── */
export default function ProjectDetails() {
  const { id } = useParams();

  const [project,   setProject]   = useState(null);
  const [sectorMap, setSectorMap] = useState({});
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  /* ── Fetch project ─────────────────────────────────────────────────── */
  const fetchProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    setProject(null);
    try {
      const res = await fetch(`${API_BASE}/public/projects/${id}`, {
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) throw new Error("404");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setProject(json.data ?? json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchProject(); }, [fetchProject]);

  /* ── Fetch sector map ──────────────────────────────────────────────── */
  useEffect(() => {
    const loadSectors = async () => {
      try {
        const res = await fetch(`${API_BASE}/public/project-sectors?per_page=999`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error();
        const json = await res.json();
        const sectors = json?.data?.data ?? json?.data ?? [];
        const map = {};
        sectors.forEach(s => { map[String(s.id)] = s.name; });
        setSectorMap(map);
      } catch { /* silent — sectors are supplemental */ }
    };
    loadSectors();
  }, []);

  /* ── Scroll to top on ID change ────────────────────────────────────── */
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [id]);

  /* ── Derived values ────────────────────────────────────────────────── */
  const year        = project?.project_year?.year     ?? project?.projectYear?.year     ?? null;
  const status      = project?.project_status?.status ?? project?.projectStatus?.status ?? null;
  const sectorIds   = Array.isArray(project?.projectsector_id) ? project.projectsector_id : [];
  const sectorNames = sectorIds.map(sid => sectorMap[String(sid)] ?? `Sector #${sid}`);
  const hasDesc     = !!(project?.description?.trim());

  /* ── Loading ───────────────────────────────────────────────────────── */
  if (loading) {
    return (
      <>
        <PageStyles />
        <LoadingSkeleton />
      </>
    );
  }

  /* ── Error ─────────────────────────────────────────────────────────── */
  if (error) {
    return (
      <>
        <PageStyles />
        <ErrorState message={error} onRetry={fetchProject} />
      </>
    );
  }

  if (!project) return null;

  /* ── Render ────────────────────────────────────────────────────────── */
  return (
    <>
      <PageStyles />

      {/* ── Main content ──────────────────────────────────────────────── */}
      <section style={{
        background: T.bgDeep,
        padding: "clamp(32px,5vw,56px) 0 clamp(60px,8vw,100px)",
        marginTop: "clamp(28px,4vw,44px)",
      }}>
        <div className="gw-container">

          {/* ── New 2-Column Row-Based Layout ───────────────────────────── */}
          <div className="split-layout">

            {/* ══ LEFT COLUMN: Row 1 (Image) + Row 2 (Overview) ════════════ */}
            <div className="split-left" style={{ animation: "gw-fade-up 0.5s ease both" }}>

              {/* ── Row 1: Project Image Card ──────────────────────────────── */}
              <div className="project-img-card">
                {project.image_url && !imgFailed ? (
                  <div style={{ width: "100%" }}>
                    <img
                      src={project.image_url}
                      alt={project.name}
                      onError={() => setImgFailed(true)}
                    />
                    {(status || year) && (
                      <div className="img-badge-row">
                        {status && <StatusBadge status={status} />}
                        {year && (
                          <div className="img-year-pill">
                            <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.calendar}</span>
                            {year}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="project-img-placeholder" style={{ display: "flex", justifyContent: "center", alignItems: "center", color: T.textMuted }}>
                    {Icons.construction}
                  </div>
                )}
              </div>

              {/* ── Row 2: Project Overview Card ───────────────────────────── */}
              <div className="overview-card">
                <p className="overview-card-title">Project Overview</p>

                {status && (
                  <div className="info-row">
                    <span className="info-label">Status</span>
                    <div><StatusBadge status={status} /></div>
                  </div>
                )}
                {year && (
                  <div className="info-row">
                    <span className="info-label">Year</span>
                    <span className="info-value">{year}</span>
                  </div>
                )}
                {project.client && (
                  <div className="info-row">
                    <span className="info-label">Client</span>
                    <span className="info-value">{project.client}</span>
                  </div>
                )}
                {project.client_type && (
                  <div className="info-row">
                    <span className="info-label">Client Type</span>
                    <span className="info-value">{project.client_type}</span>
                  </div>
                )}
                {project.funded_by && (
                  <div className="info-row">
                    <span className="info-label">Funded By</span>
                    <span className="info-value">{project.funded_by}</span>
                  </div>
                )}
                {sectorNames.length > 0 && (
                  <div className="info-row">
                    <span className="info-label">
                      Sector{sectorNames.length > 1 ? "s" : ""}
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                      {sectorNames.map((name, i) => (
                        <span key={i} style={{
                          fontSize: 11.5, fontWeight: 700, color: T.accentDim,
                          background: T.accentSubtle,
                          border: "1px solid rgba(31,138,76,0.18)",
                          padding: "3px 10px", borderRadius: 100,
                        }}>
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: 20 }}>
                  <Link
                    to="/contact"
                    className="gw-btn-primary"
                    style={{ display: "flex", justifyContent: "center", gap: 8 }}
                  >
                    Get In Touch
                    <span style={{ display: "inline-flex" }}>{Icons.arrowUpRight}</span>
                  </Link>
                </div>
              </div>{/* /overview-card */}

            </div>{/* /split-left */}

            {/* ══ RIGHT COLUMN: Full-height Title + Description ═════════════ */}
            <div className="split-right" style={{ animation: "gw-fade-up 0.5s ease both 0.15s" }}>

              {/* Chip + status row */}
              <div style={{
                display: "flex", alignItems: "center",
                gap: 10, flexWrap: "wrap", marginBottom: 18,
              }}>
                <div className="gw-chip">Project Details</div>
                {status && <StatusBadge status={status} />}
              </div>

              {/* Title */}
              <h1 className="right-col-title">{project.name}</h1>

              {/* Meta pills row */}
              {(year || project.client || project.funded_by) && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 28 }}>
                  {year && (
                    <div className="meta-pill">
                      <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.calendar}</span>
                      <strong>{year}</strong>
                    </div>
                  )}
                  {project.client && (
                    <div className="meta-pill">
                      <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.building}</span>
                      <strong>{project.client}</strong>
                    </div>
                  )}
                  {project.funded_by && (
                    <div className="meta-pill">
                      <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.money}</span>
                      <strong>{project.funded_by}</strong>
                    </div>
                  )}
                </div>
              )}

              {/* Sectors */}
              {sectorNames.length > 0 && (
                <div style={{ marginBottom: 28 }}>
                  <p className="section-label">Sectors</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {sectorNames.map((name, i) => (
                      <span key={i} className="sector-tag">{name}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Divider */}
              <div className="gw-divider" />

              {/* Description — fills remaining height */}
              <div className="right-col-body">
                {hasDesc ? (
                  <div>
                    <p className="section-label">About This Project</p>
                    {/<[a-z][\s\S]*>/i.test(project.description) ? (
                      <div
                        className="proj-description"
                        dangerouslySetInnerHTML={{ __html: project.description }}
                      />
                    ) : (
                      <div className="proj-description">
                        {project.description.split("\n").map((para, i) =>
                          para.trim() ? <p key={i}>{para}</p> : null
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: 15, color: T.textMuted, fontStyle: "italic" }}>
                    No description available.
                  </p>
                )}

                {/* CTA buttons */}
                <div style={{
                  marginTop: "clamp(36px,5vw,52px)",
                  display: "flex", gap: 14, flexWrap: "wrap",
                }}>
                  <Link to="/projects" className="gw-btn-ghost">← All Projects</Link>
                  <Link to="/contact" className="gw-btn-primary">
                    Discuss This Project
                    <span style={{ display: "inline-flex" }}>{Icons.arrowRight}</span>
                  </Link>
                </div>
              </div>{/* /right-col-body */}

            </div>{/* /split-right */}

          </div>{/* /split-layout */}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────── */}
      <CtaSection />
    </>
  );
}