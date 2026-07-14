/**
 * UpcomingTraining.jsx  (frontend public page — route: /next-training)
 *
 * Fetches upcoming training data from:
 *   GET /api/public/upcoming-trainings?per_page=50&sort_field=start_date&sort_order=asc
 *
 * The original HTML (GPAD-upcoming-training.html) renders a DataTable with columns:
 *   Title | Description | Trainer | Course Fee | Start Date
 *
 * This page replaces that with a card-based grid that matches the Home.jsx design system,
 * while also including a search box so users can filter on the frontend side.
 *
 * Updated: All emoji icons replaced with SVG icons (stroke width 1.5).
 */

import { useState, useEffect, useCallback, useRef } from "react";

/* ─── Config ─────────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens ───────────────────────────────────────────────────────── */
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

/* ─── SVG Icons (stroke width 1.5) ──────────────────────────────────────── */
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
  flag: (
    <IconContext>
      <path d="M4 21V3l16 6-5 3 5 3-16 6z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
    </IconContext>
  ),
  user: (
    <IconContext>
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  mail: (
    <IconContext>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  money: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M12 6v4M12 14v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M9 9c0-1.1.9-2 2-2h2c1.1 0 2 .9 2 2s-.9 2-2 2h-2c-1.1 0-2 .9-2 2s.9 2 2 2h2c1.1 0 2-.9 2-2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  alert: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12" cy="16" r="1" fill="currentColor"/>
    </IconContext>
  ),
  graduation: (
    <IconContext>
      <path d="M12 3L2 9L12 15L22 9L12 3Z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
      <path d="M5 12V17L12 21L19 17V12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
      <path d="M12 21V15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  search: (
    <IconContext>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="15" y1="15" x2="21" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
};

/* ─── Reveal hook ────────────────────────────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Page-scoped styles ─────────────────────────────────────────────────── */
const PageStyles = () => (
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
      overflow-x: hidden;
    }
    img { max-width: 100%; display: block; }
    a   { color: inherit; text-decoration: none; }

    .gw-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes gw-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position:  400px 0; }
    }

    /* Modal animations */
    @keyframes gw-modal-backdrop-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    @keyframes gw-modal-in {
      from { opacity: 0; transform: translateY(28px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes gw-modal-out {
      from { opacity: 1; transform: translateY(0) scale(1); }
      to   { opacity: 0; transform: translateY(16px) scale(0.97); }
    }

    .gw-reveal {
      opacity: 0;
      transform: translateY(24px);
      transition: opacity 0.6s ease, transform 0.6s ease;
    }
    .gw-reveal.visible { opacity: 1; transform: translateY(0); }

    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }
    .gw-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
      cursor: pointer;
    }
    .gw-card:hover {
      border-color: rgba(31,138,76,0.3);
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(15,42,30,0.08);
    }

    /* Search input */
    .ut-search {
      width: 100%;
      max-width: 460px;
      padding: 12px 18px 12px 42px;
      font-family: ${T.fontDisplay};
      font-size: 14px;
      color: ${T.textPrimary};
      background: #fff;
      border: 1px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%237a8a82' stroke-width='1.5' stroke-linecap='round'%3E%3Ccircle cx='10' cy='10' r='7'/%3E%3Cline x1='15' y1='15' x2='21' y2='21'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: 16px center;
    }
    .ut-search:focus {
      border-color: ${T.accent};
      box-shadow: 0 0 0 3px rgba(31,138,76,0.12);
    }
    .ut-search::placeholder { color: ${T.textMuted}; }

    /* Grid */
    .ut-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 22px;
    }
    @media (max-width: 600px) {
      .ut-grid { grid-template-columns: 1fr; }
    }

    /* ── Modal ── */
    .ut-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(10, 28, 18, 0.55);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      z-index: 9000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(12px, 4vw, 32px);
      animation: gw-modal-backdrop-in 0.22s ease forwards;
    }
    .ut-modal-backdrop.closing {
      animation: none;
      opacity: 0;
      transition: opacity 0.22s ease;
    }

    .ut-modal {
      background: #fff;
      border-radius: ${T.radiusLg};
      width: 100%;
      max-width: 740px;
      max-height: 90vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 32px 80px rgba(10,28,18,0.22), 0 0 0 1px rgba(31,138,76,0.12);
      animation: gw-modal-in 0.28s cubic-bezier(0.22,1,0.36,1) forwards;
    }
    .ut-modal.closing {
      animation: gw-modal-out 0.22s ease forwards;
    }

    .ut-modal-header {
      position: sticky;
      top: 0;
      z-index: 10;
      background: #fff;
      border-bottom: 1px solid ${T.border};
      padding: 20px 24px 18px;
      display: flex;
      align-items: flex-start;
      gap: 16px;
      flex-shrink: 0;
    }

    .ut-modal-body {
      overflow-y: auto;
      flex: 1;
      padding: 28px 24px 32px;
      scroll-behavior: smooth;
    }
    .ut-modal-body::-webkit-scrollbar { width: 5px; }
    .ut-modal-body::-webkit-scrollbar-track { background: ${T.surfaceHigh}; }
    .ut-modal-body::-webkit-scrollbar-thumb { background: rgba(31,138,76,0.3); border-radius: 99px; }

    .ut-modal-close {
      flex-shrink: 0;
      width: 34px;
      height: 34px;
      border-radius: 99px;
      border: 1px solid ${T.borderMid};
      background: ${T.surfaceHigh};
      color: ${T.textSec};
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      line-height: 1;
      transition: background 0.18s, color 0.18s, border-color 0.18s;
      margin-left: auto;
    }
    .ut-modal-close:hover {
      background: rgba(31,138,76,0.1);
      border-color: rgba(31,138,76,0.3);
      color: ${T.accentDim};
    }

    .ut-info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px 24px;
    }
    @media (max-width: 500px) {
      .ut-info-grid { grid-template-columns: 1fr; }
      .ut-modal-header { padding: 16px 18px 14px; }
      .ut-modal-body { padding: 20px 18px 28px; }
    }

    .ut-view-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 16px;
      border-radius: ${T.radiusSm};
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.2);
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.18s, border-color 0.18s, transform 0.15s;
    }
    .ut-view-btn:hover {
      background: rgba(31,138,76,0.14);
      border-color: rgba(31,138,76,0.36);
      transform: translateY(-1px);
    }

    .ut-modal-section {
      margin-top: 24px;
      padding-top: 22px;
      border-top: 1px solid ${T.border};
    }
    .ut-modal-section-title {
      font-family: ${T.fontDisplay};
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${T.textMuted};
      margin-bottom: 14px;
    }

    .ut-html-content {
      font-size: 14px;
      color: ${T.textSec};
      line-height: 1.75;
    }
    .ut-html-content p  { margin-bottom: 10px; }
    .ut-html-content ul,
    .ut-html-content ol { padding-left: 20px; margin-bottom: 10px; }
    .ut-html-content li { margin-bottom: 4px; }
    .ut-html-content strong { color: ${T.textPrimary}; }
    .ut-html-content h1,
    .ut-html-content h2,
    .ut-html-content h3 {
      font-family: ${T.fontDisplay};
      color: ${T.textPrimary};
      margin: 14px 0 8px;
      font-weight: 700;
    }
  `}</style>
);

/* ─── Date formatter ─────────────────────────────────────────────────────── */
function formatDate(dateStr) {
  if (!dateStr) return "TBD";
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

/* ─── Strip HTML helper ──────────────────────────────────────────────────── */
function stripHtml(html, maxLen = 160) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  const text = (div.textContent || div.innerText || "").trim();
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

/* ─── Days label helper ──────────────────────────────────────────────────── */
function getDaysLabel(startDate) {
  if (!startDate) return null;
  const diff = Math.ceil((new Date(startDate) - new Date()) / (1000 * 60 * 60 * 24));
  if (diff > 0)  return { text: `Starts in ${diff}d`, color: T.accentDim, bg: T.accentSubtle };
  if (diff === 0) return { text: "Starting Today",    color: "#b45309",   bg: "#fef3c7" };
  return              { text: "Session Completed",    color: T.textMuted, bg: T.surfaceHigh };
}

/* ─── Training Details Modal (updated with SVG icons) ────────────────────── */
function TrainingModal({ training, onClose }) {
  const [closing, setClosing] = useState(false);
  const backdropRef = useRef(null);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 210);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") handleClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [handleClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const onBackdropClick = (e) => {
    if (e.target === backdropRef.current) handleClose();
  };

  if (!training) return null;

  const daysLabel   = getDaysLabel(training.start_date);
  const trainer     = training.trainer?.name ?? null;
  const trainerEmail = training.trainer?.email ?? null;
  const fee         = training.course_fee ?? null;
  const startDate   = formatDate(training.start_date);
  const endDate     = training.end_date ? formatDate(training.end_date) : null;
  const hasDesc     = !!training.description;

  return (
    <div
      ref={backdropRef}
      className={`ut-modal-backdrop${closing ? " closing" : ""}`}
      onClick={onBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label={training.title}
    >
      <div className={`ut-modal${closing ? " closing" : ""}`}>

        <div className="ut-modal-header">
          <div style={{
            position: "absolute",
            top: 0, left: 0, right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${T.accent}, ${T.accentDim})`,
            borderRadius: `${T.radiusLg} ${T.radiusLg} 0 0`,
          }} />

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
              {daysLabel && (
                <span style={{
                  padding: "2px 10px",
                  borderRadius: 100,
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: T.fontDisplay,
                  color: daysLabel.color,
                  background: daysLabel.bg,
                  letterSpacing: "0.3px",
                  flexShrink: 0,
                }}>
                  {daysLabel.text}
                </span>
              )}
            </div>
            <h2 style={{
              fontFamily: T.fontDisplay,
              fontWeight: 800,
              fontSize: "clamp(16px,2.5vw,20px)",
              color: T.textPrimary,
              lineHeight: 1.3,
            }}>
              {training.title}
            </h2>
          </div>

          <button
            className="ut-modal-close"
            onClick={handleClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div className="ut-modal-body">

          {hasDesc && (
            <p style={{
              fontSize: 14.5,
              color: T.textSec,
              lineHeight: 1.75,
              marginBottom: 0,
            }}>
              {stripHtml(training.description, 280)}
            </p>
          )}

          <div className="ut-modal-section">
            <p className="ut-modal-section-title">Training Details</p>
            <div className="ut-info-grid">
              <ModalInfoItem icon={Icons.calendar} label="Start Date"  value={startDate} />
              {endDate   && <ModalInfoItem icon={Icons.flag} label="End Date"    value={endDate} />}
              {trainer   && <ModalInfoItem icon={Icons.user} label="Trainer"     value={trainer} />}
              {trainerEmail && <ModalInfoItem icon={Icons.mail} label="Trainer Email" value={trainerEmail} />}
              {fee       && <ModalInfoItem icon={Icons.money} label="Course Fee"  value={fee} />}
            </div>
          </div>

          {hasDesc && (
            <div className="ut-modal-section">
              <p className="ut-modal-section-title">About This Training</p>
              <div
                className="ut-html-content"
                dangerouslySetInnerHTML={{ __html: training.description }}
              />
            </div>
          )}

          <div className="ut-modal-section" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <a
              href="/registration"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 26px",
                borderRadius: T.radiusSm,
                background: `linear-gradient(135deg, ${T.accent}, ${T.accentDim})`,
                color: "#fff",
                fontFamily: T.fontDisplay,
                fontWeight: 700,
                fontSize: 14,
                letterSpacing: "0.01em",
                boxShadow: "0 4px 14px rgba(31,138,76,0.28)",
                transition: "opacity 0.18s, transform 0.18s",
                textDecoration: "none",
              }}
              onMouseEnter={e => { e.currentTarget.style.opacity = "0.9"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.opacity = "1";   e.currentTarget.style.transform = "translateY(0)"; }}
            >
              Register Now →
            </a>
            <button
              onClick={handleClose}
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "11px 22px",
                borderRadius: T.radiusSm,
                background: "transparent",
                border: `1px solid ${T.borderMid}`,
                color: T.textSec,
                fontFamily: T.fontDisplay,
                fontWeight: 600,
                fontSize: 13.5,
                cursor: "pointer",
                transition: "border-color 0.18s, background 0.18s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = T.surfaceHigh; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Modal info item (icons now SVG) ────────────────────────────────────── */
function ModalInfoItem({ icon, label, value }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      gap: 3,
      padding: "12px 14px",
      background: T.surfaceHigh,
      borderRadius: T.radiusSm,
      border: `1px solid ${T.border}`,
    }}>
      <span style={{
        fontSize: 11,
        fontWeight: 700,
        fontFamily: T.fontDisplay,
        color: T.textMuted,
        textTransform: "uppercase",
        letterSpacing: "0.06em",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
      }}>
        <span style={{ display: "inline-flex", color: T.accentDim }}>{icon}</span>
        {label}
      </span>
      <span style={{
        fontSize: 14,
        fontWeight: 600,
        color: T.textPrimary,
        fontFamily: T.fontDisplay,
      }}>
        {value}
      </span>
    </div>
  );
}

/* ─── Training Card (updated with SVG icons) ─────────────────────────────── */
function TrainingCard({ training, onOpen }) {
  const description = stripHtml(training.description, 140);
  const trainer     = training.trainer?.name ?? null;
  const fee         = training.course_fee   ?? null;
  const startDate   = formatDate(training.start_date);
  const daysLabel   = getDaysLabel(training.start_date);

  return (
    <div
      className="gw-card"
      style={{ display: "flex", flexDirection: "column" }}
      onClick={() => onOpen(training)}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${training.title}`}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") onOpen(training); }}
    >
      <div style={{
        height: 4,
        background: `linear-gradient(90deg, ${T.accent}, ${T.accentDim})`,
      }} />

      <div style={{ padding: "clamp(20px,3vw,26px)", flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <h3 style={{
            fontFamily: T.fontDisplay,
            fontWeight: 700,
            fontSize: "clamp(14px,1.5vw,16px)",
            color: T.textPrimary,
            lineHeight: 1.4,
            flex: 1,
          }}>
            {training.title}
          </h3>
          {daysLabel && (
            <span style={{
              flexShrink: 0,
              padding: "3px 10px",
              borderRadius: 100,
              fontSize: 11,
              fontWeight: 700,
              fontFamily: T.fontDisplay,
              color: daysLabel.color,
              background: daysLabel.bg,
              letterSpacing: "0.3px",
            }}>
              {daysLabel.text}
            </span>
          )}
        </div>

        {description && (
          <p style={{ fontSize: 13.5, color: T.textSec, lineHeight: 1.7, flex: 1 }}>
            {description}
          </p>
        )}

        <div style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          paddingTop: 14,
          borderTop: `1px solid ${T.border}`,
        }}>
          <MetaRow icon={Icons.calendar} label="Start Date"  value={startDate} />
          {trainer && <MetaRow icon={Icons.user} label="Trainer"    value={trainer}    />}
          {fee     && <MetaRow icon={Icons.money} label="Course Fee" value={fee}        />}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
          <a
            href="/registration"
            onClick={e => e.stopPropagation()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: T.accentDim,
              fontSize: 13,
              fontFamily: T.fontDisplay,
              fontWeight: 600,
            }}
          >
            Register Now <span>→</span>
          </a>
          <button
            className="ut-view-btn"
            onClick={e => { e.stopPropagation(); onOpen(training); }}
            aria-label={`View details for ${training.title}`}
          >
            View Details
          </button>
        </div>
      </div>
    </div>
  );
}

function MetaRow({ icon, label, value }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 14, display: "inline-flex", color: T.accentDim }}>{icon}</span>
      <span style={{ fontSize: 12, color: T.textMuted, fontFamily: T.fontDisplay, fontWeight: 600, minWidth: 70 }}>{label}:</span>
      <span style={{ fontSize: 13, color: T.textSec }}>{value}</span>
    </div>
  );
}

/* ─── Skeleton loaders ───────────────────────────────────────────────────── */
function CardSkeleton() {
  return (
    <div className="gw-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="gw-skeleton" style={{ height: 22, width: "80%" }} />
      <div className="gw-skeleton" style={{ height: 14, width: "100%" }} />
      <div className="gw-skeleton" style={{ height: 14, width: "90%" }} />
      <div className="gw-skeleton" style={{ height: 14, width: "70%" }} />
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────────── */
export default function UpcomingTrainingPage() {
  const [data,           setData]           = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [search,         setSearch]         = useState("");
  const [selectedTraining, setSelectedTraining] = useState(null);
  const headerRef = useReveal();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}/public/upcoming-trainings?per_page=50&sort_field=start_date&sort_order=asc`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(Array.isArray(json) ? json : (json.data ?? []));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = data.filter(t => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.title?.toLowerCase().includes(q) ||
      t.description?.toLowerCase().includes(q) ||
      t.trainer?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <PageStyles />

      {selectedTraining && (
        <TrainingModal
          training={selectedTraining}
          onClose={() => setSelectedTraining(null)}
        />
      )}

      <section style={{ padding: "clamp(80px,10vw,140px) 0", background: T.bg }}>
        <div className="gw-container">

          <div className="gw-reveal" ref={headerRef} style={{ marginBottom: "clamp(40px,5vw,60px)" }}>
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 24,
            }}>
              <div>
                <h2 style={{
                  fontFamily: T.fontDisplay, fontWeight: 800,
                  fontSize: "clamp(26px,3.8vw,46px)",
                  lineHeight: 1.1, letterSpacing: "-0.025em",
                  color: T.textPrimary,
                }}>
                  Next <span style={{ color: T.accentDim }}>Training</span> Schedule
                </h2>
              </div>
              <input
                type="search"
                className="ut-search"
                placeholder="Search by title, description or trainer…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search trainings"
              />
            </div>
          </div>

          {loading && (
            <div className="ut-grid">
              {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          )}

          {!loading && error && (
            <div style={{ textAlign: "center", padding: "60px 16px", color: T.textMuted }}>
              <div style={{ fontSize: 36, marginBottom: 14, display: "inline-flex", color: "#dc2626" }}>{Icons.alert}</div>
              <p style={{ fontSize: 15, marginBottom: 18 }}>Could not load upcoming trainings.</p>
              <button
                onClick={load}
                style={{
                  padding: "10px 24px", borderRadius: T.radiusSm,
                  background: T.accentSubtle, border: `1px solid rgba(31,138,76,0.2)`,
                  color: T.accentDim, fontFamily: T.fontDisplay,
                  fontWeight: 600, fontSize: 13, cursor: "pointer",
                }}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div style={{
              textAlign: "center", padding: "80px 16px",
              background: "#fff",
              borderRadius: T.radiusLg,
              border: `1px solid ${T.border}`,
            }}>
              <div style={{ fontSize: 48, marginBottom: 16, display: "inline-flex", color: T.accentDim }}>{Icons.graduation}</div>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 20, color: T.textPrimary, marginBottom: 10 }}>
                {search ? "No trainings match your search" : "No upcoming trainings at the moment"}
              </h3>
              <p style={{ fontSize: 14, color: T.textMuted, maxWidth: 380, margin: "0 auto" }}>
                {search
                  ? "Try adjusting your search terms."
                  : "Check back soon — new training programmes are added regularly."}
              </p>
            </div>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="ut-grid">
              {filtered.map(t => (
                <TrainingCard
                  key={t.id}
                  training={t}
                  onOpen={setSelectedTraining}
                />
              ))}
            </div>
          )}

          {!loading && !error && filtered.length > 0 && search && (
            <p style={{ marginTop: 24, fontSize: 13, color: T.textMuted, textAlign: "center" }}>
              Showing {filtered.length} result{filtered.length !== 1 ? "s" : ""} for "{search}"
            </p>
          )}
        </div>
      </section>
    </>
  );
}