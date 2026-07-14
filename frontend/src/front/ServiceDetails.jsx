/**
 * ServiceDetails.jsx  (now displays Sector data)
 *
 * Sector details page — reuses the existing ServiceDetails layout verbatim.
 * Route: /services/:id  (or whatever route this is mounted on)
 *
 * API: GET /api/public/sectors/:id
 * Fields: name, description (HTML), image_url, created_at, updated_at
 *
 * All SVG icons, CSS, layout, skeleton, and error states are unchanged.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useParams } from "react-router-dom";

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
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─── SVG Icons (stroke width 1.5) ──────────────────────────────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  sector: (
    <IconContext>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="9 22 9 12 15 12 15 22" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  calendar: (
    <IconContext>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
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
  arrowUpRight: (
    <IconContext>
      <line x1="7" y1="17" x2="17" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <polyline points="7 7 17 7 17 17" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
};

/* ─── Page Styles (unchanged from ServiceDetails.jsx) ────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

    *, *::before, *::after { box-sizing: border-box; }
    html { overflow-x: hidden; scroll-behavior: smooth; }
    body { overflow-x: hidden; font-family: ${T.fontDisplay}; margin: 0; }
    img  { max-width: 100%; display: block; }
    a    { color: inherit; text-decoration: none; }

    .gw-container {
      width: 100%; max-width: 1280px;
      margin: 2.5rem auto;
      padding: 0 clamp(16px, 4vw, 48px);
    }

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
    @keyframes gw-fade-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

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

    .gw-reveal {
      opacity: 0; transform: translateY(20px);
      transition: opacity 0.55s ease, transform 0.55s ease;
    }
    .gw-reveal.visible { opacity: 1; transform: none; }

    .gw-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-weight: 600;
      font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s; min-height: 44px; white-space: nowrap;
      box-shadow: 0 2px 6px rgba(31,138,76,0.18);
      border: none; cursor: pointer;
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
      font-family: ${T.fontDisplay}; font-weight: 600;
      font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s; min-height: 44px; white-space: nowrap;
      cursor: pointer;
    }
    .gw-btn-ghost:hover {
      background: ${T.surfaceHigh}; border-color: ${T.accent};
      color: ${T.accentDim}; transform: translateY(-1px);
    }

    .meta-pill {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 8px 16px; border-radius: 100px;
      background: ${T.surfaceHigh}; border: 1px solid ${T.border};
      font-size: 13px; color: ${T.textSec}; font-weight: 500;
      white-space: nowrap;
    }
    .meta-pill strong { color: ${T.textPrimary}; font-weight: 700; }

    .svc-description {
      font-size: clamp(14px, 1.5vw, 16px);
      color: ${T.textSec};
      line-height: 1.85;
    }
    .svc-description p  { margin: 0 0 1.2em; }
    .svc-description ul,
    .svc-description ol { padding-left: 1.5em; margin: 0 0 1.2em; }
    .svc-description h2,
    .svc-description h3 { color: ${T.textPrimary}; margin: 1.4em 0 0.6em; }

    .gw-divider {
      height: 1px;
      background: ${T.border};
      margin: 0 0 16px;
    }

    /* ── 50/50 Split Layout ── */
    .sd-page { background: ${T.bg}; min-height: 60vh; }

    .sd-split {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(16px, 2vw, 28px);
      align-items: start;
    }

    .sd-image-col {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: clamp(12px, 1.5vw, 16px);
    }

    .sd-image-frame {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      box-shadow: 0 1px 3px rgba(15,42,30,0.06), 0 8px 32px rgba(15,42,30,0.07);
      overflow: hidden;
      position: relative;
    }
    .sd-image-frame::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 3px;
      background: linear-gradient(90deg, ${T.accent}, ${T.accentDim});
      border-radius: ${T.radiusLg} ${T.radiusLg} 0 0;
      z-index: 1;
    }
    .banner-wrap {
      padding: clamp(14px, 2vw, 22px);
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${T.surfaceHigh};
      min-height: clamp(180px, 22vw, 320px);
      overflow: hidden;
    }
    .banner-wrap img {
      width: 100%;
      height: auto;
      max-height: clamp(160px, 22vw, 300px);
      object-fit: contain;
      border-radius: ${T.radius};
      display: block;
      transition: transform 0.45s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    }
    @media (hover: hover) {
      .sd-image-frame:hover .banner-wrap img { transform: scale(1.025); }
    }

    .sd-overview-card {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(14px, 1.8vw, 20px);
      box-shadow: 0 1px 3px rgba(15,42,30,0.05);
    }
    .sd-overview-label {
      font-size: 10px; font-weight: 800;
      text-transform: uppercase; letter-spacing: 1.2px;
      color: ${T.accent}; margin: 0 0 6px;
    }

    .sd-content-col { min-width: 0; }
    .sd-content-body {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(15,42,30,0.06), 0 4px 16px rgba(15,42,30,0.06);
    }
    .sd-details-header {
      padding: clamp(14px, 1.8vw, 20px);
      background: linear-gradient(135deg, ${T.accentSubtle} 0%, rgba(238,244,240,0.3) 100%);
      border-bottom: 1px solid ${T.border};
    }
    .sd-details-body { padding: clamp(14px, 1.8vw, 20px); }

    .info-row {
      display: flex; flex-direction: column; gap: 2px;
      padding: 8px 0;
      border-bottom: 1px solid ${T.border};
    }
    .info-row:last-of-type { border-bottom: none; padding-bottom: 0; }
    .info-row:first-of-type { padding-top: 0; }
    .info-label {
      font-size: 10px; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.9px;
      color: ${T.textMuted};
    }
    .info-value { font-size: 13px; font-weight: 600; color: ${T.textPrimary}; line-height: 1.4; }

    .sd-sidebar-ctas {
      display: flex; flex-direction: column; gap: 8px; margin-top: 14px;
    }
    .sd-sidebar-ctas .gw-btn-primary,
    .sd-sidebar-ctas .gw-btn-ghost {
      display: flex; justify-content: center; width: 100%;
    }

    @media (max-width: 1023px) and (min-width: 768px) {
      .sd-split { grid-template-columns: 55fr 45fr; gap: clamp(14px, 2vw, 20px); }
      .banner-wrap { min-height: clamp(160px, 22vw, 280px); }
      .banner-wrap img { max-height: clamp(140px, 22vw, 260px); }
    }
    @media (max-width: 767px) {
      .sd-split { grid-template-columns: 1fr; gap: 12px; }
      .banner-wrap { min-height: clamp(160px, 46vw, 260px); padding: clamp(10px, 3.5vw, 18px); }
      .banner-wrap img { max-height: clamp(140px, 48vw, 240px); }
      .sd-overview-card { padding: clamp(12px, 4vw, 18px); }
      .sd-details-header, .sd-details-body { padding: clamp(12px, 4vw, 18px); }
    }
    @media (max-width: 400px) {
      .banner-wrap img { max-height: clamp(120px, 52vw, 200px); }
    }
  `}</style>
);

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function truncateHtml(html, maxLength = 130) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  const text = div.textContent || div.innerText || "";
  return text.length <= maxLength ? text : text.slice(0, maxLength).trim() + "…";
}

function formatDate(str) {
  if (!str) return null;
  try {
    return new Date(str).toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric",
    });
  } catch { return str; }
}

/* ─── Reveal hook ────────────────────────────────────────────────────────── */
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

/* ─── Loading Skeleton (unchanged) ──────────────────────────────────────── */
function LoadingSkeleton() {
  return (
    <>
      <section style={{
        background: T.bg,
        padding: "clamp(64px,8vw,96px) 0 clamp(44px,5.5vw,68px)",
        borderBottom: `1px solid ${T.border}`,
      }}>
        <div className="gw-container">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 22 }}>
            <div className="gw-skeleton" style={{ width: 34, height: 14, borderRadius: 4 }} />
            <div className="gw-skeleton" style={{ width: 8,  height: 14, borderRadius: 4 }} />
            <div className="gw-skeleton" style={{ width: 68, height: 14, borderRadius: 4 }} />
            <div className="gw-skeleton" style={{ width: 8,  height: 14, borderRadius: 4 }} />
            <div className="gw-skeleton" style={{ width: 180, height: 14, borderRadius: 4 }} />
          </div>
          <div className="gw-skeleton" style={{ width: 130, height: 26, borderRadius: 100, marginBottom: 18 }} />
          <div className="gw-skeleton" style={{ width: "clamp(220px,55%,520px)", height: 44, marginBottom: 12 }} />
          <div className="gw-skeleton" style={{ width: "clamp(160px,35%,320px)", height: 44, marginBottom: 28 }} />
          <div className="gw-skeleton" style={{ width: 148, height: 44, borderRadius: T.radiusSm }} />
        </div>
      </section>

      <section style={{ background: T.bg, padding: "clamp(20px,3vw,36px) 0 clamp(36px,5vw,60px)" }}>
        <div className="gw-container">
          <div className="sd-split">
            <div className="sd-image-col">
              <div className="sd-image-frame">
                <div className="banner-wrap" style={{ background: T.surfaceHigh }}>
                  <div className="gw-skeleton" style={{ width: "100%", height: "clamp(200px, 26vw, 360px)", borderRadius: T.radius }} />
                </div>
              </div>
              <div className="sd-overview-card">
                <div className="gw-skeleton" style={{ width: 120, height: 22, borderRadius: 100, marginBottom: 14 }} />
                <div className="gw-skeleton" style={{ width: "80%", height: 22, marginBottom: 8 }} />
                <div className="gw-skeleton" style={{ width: "55%", height: 22, marginBottom: 16 }} />
                <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                  <div className="gw-skeleton" style={{ width: 100, height: 28, borderRadius: 100 }} />
                  <div className="gw-skeleton" style={{ width: 110, height: 28, borderRadius: 100 }} />
                </div>
                {[100, 92, 85].map((pct, i) => (
                  <div key={i} className="gw-skeleton" style={{ width: `${pct}%`, height: 13, marginBottom: 9, borderRadius: 6 }} />
                ))}
              </div>
            </div>
            <div className="sd-content-col">
              <div className="sd-content-body">
                <div className="sd-details-header">
                  <div className="gw-skeleton" style={{ width: 90, height: 11, borderRadius: 4, marginBottom: 12 }} />
                  <div className="gw-skeleton" style={{ width: "85%", height: 20, marginBottom: 8 }} />
                  <div className="gw-skeleton" style={{ width: "60%", height: 20, marginBottom: 14 }} />
                  <div className="gw-skeleton" style={{ width: 80, height: 24, borderRadius: 100 }} />
                </div>
                <div className="sd-details-body">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{ paddingBottom: 14, marginBottom: 14, borderBottom: `1px solid ${T.border}` }}>
                      <div className="gw-skeleton" style={{ width: 55, height: 9, marginBottom: 7, borderRadius: 4 }} />
                      <div className="gw-skeleton" style={{ width: "75%", height: 14, borderRadius: 5 }} />
                    </div>
                  ))}
                  <div className="gw-skeleton" style={{ width: "100%", height: 1, marginBottom: 16 }} />
                  {[100, 94, 97, 90, 88].map((pct, i) => (
                    <div key={i} className="gw-skeleton" style={{ width: `${pct}%`, height: 13, marginBottom: 9, borderRadius: 6 }} />
                  ))}
                  <div className="gw-skeleton" style={{ width: "100%", height: 44, borderRadius: T.radiusSm, marginTop: 20 }} />
                  <div className="gw-skeleton" style={{ width: "100%", height: 44, borderRadius: T.radiusSm, marginTop: 10 }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ─── Error / Not-found state ────────────────────────────────────────────── */
function ErrorState({ message, onRetry }) {
  const is404 = String(message).includes("404");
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
          {is404 ? "Service Not Found" : "Something Went Wrong"}
        </h2>
        <p style={{ fontSize: 15, color: T.textSec, maxWidth: 400, margin: "0 auto 28px", lineHeight: 1.6 }}>
          {is404
            ? "The service you're looking for doesn't exist or has been removed."
            : "We couldn't load this service. Please check your connection and try again."}
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {!is404 && onRetry && (
            <button onClick={onRetry} className="gw-btn-ghost">Try Again</button>
          )}
          <Link to="/services" className="gw-btn-ghost">← Back to Services</Link>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN EXPORT — Service Details page (mounted at /services/:id)
   ═══════════════════════════════════════════════════════════════════════════ */
export default function ServiceDetails() {
  const { id } = useParams();

  const [sector,    setSector]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  const fetchSector = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSector(null);
    setImgFailed(false);
    try {
      const res = await fetch(`${API_BASE}/public/sectors/${id}`, {
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) throw new Error("404");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setSector(json.data ?? json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchSector(); }, [fetchSector]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [id]);

  const displayTitle = sector?.name ?? (sector ? `Sector #${sector.id}` : "");
  const hasDesc = !!(sector?.description?.trim());
  const isHtml  = hasDesc && /<[a-z][\s\S]*>/i.test(sector.description);

  if (loading) {
    return (
      <>
        <PageStyles />
        <LoadingSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageStyles />
        <ErrorState message={error} onRetry={fetchSector} />
      </>
    );
  }

  if (!sector) return null;

  return (
    <>
      <PageStyles />

      <section className="sd-page" style={{
        padding: "clamp(20px,3vw,36px) 0 clamp(36px,5vw,60px)",
      }}>
        <div className="gw-container" style={{ marginTop: '5rem' }}>

          <div className="sd-split">

            {/* ── LEFT: Image + Service Overview (50%) ───────────────────── */}
            <div className="sd-image-col" style={{ animation: "gw-fade-up 0.5s ease both" }}>

              <div className="sd-image-frame">
                {sector.image_url && !imgFailed ? (
                  <div className="banner-wrap">
                    <img
                      src={sector.image_url}
                      alt={displayTitle}
                      onError={() => setImgFailed(true)}
                    />
                  </div>
                ) : (
                  <div className="banner-wrap" style={{ fontSize: 72, color: T.textMuted, display: "flex", justifyContent: "center", alignItems: "center" }}>
                    {Icons.sector}
                  </div>
                )}
              </div>

              <div className="sd-overview-card">
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div className="gw-chip">Service Overview</div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                  {sector.created_at && (
                    <div className="meta-pill">
                      <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.calendar}</span>
                      <strong>{formatDate(sector.created_at)}</strong>
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 10 }}>
                  {sector.created_at && (
                    <div className="info-row">
                      <span className="info-label">Added</span>
                      <span className="info-value">{formatDate(sector.created_at)}</span>
                    </div>
                  )}
                  {sector.updated_at && sector.updated_at !== sector.created_at && (
                    <div className="info-row">
                      <span className="info-label">Last Updated</span>
                      <span className="info-value">{formatDate(sector.updated_at)}</span>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* ── RIGHT: Full Service Details (50%) ──────────────────────── */}
            <div className="sd-content-col">
              <div className="sd-content-body" style={{ animation: "gw-fade-up 0.5s ease both 0.2s" }}>

                <div className="sd-details-header">
                  <p className="sd-overview-label">Service Details</p>
                </div>

                <div className="sd-details-body">

                  <div className="gw-divider" style={{ marginTop: 0, marginBottom: 14 }} />

                  {hasDesc ? (
                    <div>
                      <p style={{
                        fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                        letterSpacing: "0.8px", color: T.textMuted, marginBottom: 10,
                      }}>
                        About This Service
                      </p>
                      {isHtml ? (
                        <div
                          className="svc-description"
                          dangerouslySetInnerHTML={{ __html: sector.description }}
                        />
                      ) : (
                        <div className="svc-description">
                          {sector.description.split("\n").map((para, i) =>
                            para.trim() ? <p key={i}>{para}</p> : null
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p style={{ fontSize: 15, color: T.textMuted, fontStyle: "italic" }}>
                      No description available for this service.
                    </p>
                  )}

                  <div className="sd-sidebar-ctas">
                    <Link to="/contact" className="gw-btn-primary">
                      Inquire About This Service
                      <span style={{ display: "inline-flex" }}>{Icons.arrowUpRight}</span>
                    </Link>
                    <Link to="/services" className="gw-btn-ghost">
                      ← All Services
                    </Link>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      </section>
    </>
  );
}