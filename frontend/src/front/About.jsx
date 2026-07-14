/**
 * KUBAA — About Page (Refined)
 * Design system: identical tokens and conventions as Home.jsx.
 * Sections: About KUBAA → Objectives → Journey → Values → CTA
 * 
 * Updated: blurred background image in hero section, emoji icons replaced with SVG.
 */

import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import aboutImg from "../assets/images/about.png"; // reused from Home.jsx

// ─── Design Tokens (mirrored from Home.jsx) ───────────────────────────
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",

  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243, 156, 18, 0.25)",

  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39, 174, 96, 0.20)",

  blue: "#3498db",
  blueDim: "#2e86c1",
  blueGlow: "rgba(52, 152, 219, 0.20)",

  textPrimary: "#1e293b",
  textSec: "#475569",
  textMuted: "#94a3b8",

  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
};

// ─── Scroll-reveal hook ────────────────────────────────────────────────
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

// ─── SVG Icons: Mission / Vision ───────────────────────────────────────
const MissionIcon = (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <path d="M20 3l4.5 9.2L34.8 14l-7.4 7.2L29.2 31 20 26.1 10.8 31l1.8-9.8L5.2 14l10.3-1.8L20 3z" stroke="#f39c12" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="20" cy="18.5" r="3.4" stroke="#f39c12" strokeWidth="1.8" />
  </svg>
);
const VisionIcon = (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <circle cx="20" cy="20" r="15" stroke="#27ae60" strokeWidth="1.8" />
    <circle cx="20" cy="20" r="9" stroke="#27ae60" strokeWidth="1.8" />
    <circle cx="20" cy="20" r="3" fill="#27ae60" />
    <path d="M20 2v6M20 32v6M2 20h6M32 20h6" stroke="#27ae60" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// ─── SVG Icons for Mission/Vision Objectives (10 items) ───────────────
const MVIcons = {
  link: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M10.5 15.5l5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11.8 8.3l1.5-1.5a4 4 0 0 1 5.7 5.7l-1.5 1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14.2 17.7l-1.5 1.5a4 4 0 0 1-5.7-5.7l1.5-1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  flask: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M10 3h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11 3v7.2L5.6 19a2 2 0 0 0 1.7 3h11.4a2 2 0 0 0 1.7-3L15 10.2V3" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.2 16.5h9.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  workshop: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <rect x="3" y="6" width="20" height="13" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 10.5h20" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="7" cy="8.3" r="0.9" fill="currentColor" />
      <path d="M9.5 19v3M16.5 19v3M7 22h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  publication: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M4 5.5A2 2 0 0 1 6 4h6.5v18H6a2 2 0 0 1-2-2V5.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M22 5.5A2 2 0 0 0 20 4h-6.5v18H20a2 2 0 0 0 2-2V5.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 9h3M8 13h3M15 9h3M15 13h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  culture: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M13 3c2.5 2.7 4 6 4 9.5 0 4.7-1.8 8.6-4 10.5-2.2-1.9-4-5.8-4-10.5 0-3.5 1.5-6.8 4-9.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M3.5 13c2.2 1.6 4.8 2.5 7.5 2.7M22.5 13c-2.2 1.6-4.8 2.5-7.5 2.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  scholarshipMV: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M13 3L2 9l11 6 11-6-11-6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M6 11.5v5.5l7 4 7-4v-5.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M22 9v6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  welfare: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M13 22s-9-5.6-9-12.4A5.1 5.1 0 0 1 13 6.4 5.1 5.1 0 0 1 22 9.6C22 16.4 13 22 13 22z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  globe: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <circle cx="13" cy="13" r="10" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 13h20M13 3c2.6 2.7 4 6.3 4 10s-1.4 7.3-4 10c-2.6-2.7-4-6.3-4-10s1.4-7.3 4-10z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  microscope: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M9 22h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11 22c-1.5-3.5-1-7 1.5-9.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 9.5l5.5-3.3a1.6 1.6 0 0 1 2.2.6l.4.7a1.6 1.6 0 0 1-.6 2.2L14 12.7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="10.3" cy="11" r="2.6" stroke="currentColor" strokeWidth="1.8" />
      <path d="M17.5 5l1.5-1.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  shield: (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <path d="M13 3l9 3.5v6c0 6-4 9.6-9 11-5-1.4-9-5-9-11v-6L13 3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 13l3 3 5.5-5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

// ─── SVG Icons: Community & Social Presence ────────────────────────────
const ConnectIcons = {
  facebook: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  ),
  facebookGroup: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9" cy="8.2" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.2 19c0-2.98 2.6-5.4 5.8-5.4s5.8 2.42 5.8 5.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M15.5 6.4a2.9 2.9 0 0 1 0 5.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 13.9c2.4.4 4.2 2.2 4.2 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  linkedin: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.15 1.45-2.15 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
    </svg>
  ),
  youtube: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M22 12s0-3.4-.44-5.02a2.78 2.78 0 0 0-1.96-1.97C17.98 4.6 12 4.6 12 4.6s-5.98 0-7.6.4a2.78 2.78 0 0 0-1.96 1.98C2 8.6 2 12 2 12s0 3.4.44 5.02a2.78 2.78 0 0 0 1.96 1.97c1.62.41 7.6.41 7.6.41s5.98 0 7.6-.4a2.78 2.78 0 0 0 1.96-1.98C22 15.4 22 12 22 12z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 9.6l5 2.4-5 2.4V9.6z" fill="currentColor" />
    </svg>
  ),
  whatsapp: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12.02 2.5A9.44 9.44 0 0 0 2.6 11.9c0 1.68.44 3.3 1.28 4.73L2.5 21.5l4.98-1.3a9.4 9.4 0 0 0 4.53 1.16h.01a9.44 9.44 0 0 0 9.42-9.4 9.4 9.4 0 0 0-9.42-9.46z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9.1 7.6c-.22-.5-.4-.5-.6-.51h-.5a.98.98 0 0 0-.7.33c-.25.26-.94.92-.94 2.24s.96 2.6 1.1 2.78c.13.18 1.86 2.98 4.6 4.06 2.28.9 2.74.72 3.24.68.5-.05 1.6-.65 1.83-1.29.22-.63.22-1.17.16-1.29-.07-.12-.25-.19-.5-.32-.27-.13-1.6-.79-1.85-.88-.25-.09-.43-.13-.6.13-.19.26-.7.88-.86 1.06-.16.19-.31.2-.58.07-.27-.13-1.13-.42-2.15-1.33-.8-.7-1.33-1.57-1.49-1.83-.15-.26-.02-.4.11-.53.12-.12.27-.31.4-.47.13-.16.18-.26.27-.44.09-.19.05-.35-.02-.48-.07-.13-.58-1.44-.82-1.98z" fill="currentColor" />
    </svg>
  ),
};

const ExternalLinkGlyph = (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M7 17L17 7M9 7h8v8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ─── Data: Community & Social Presence links ──────────────────────────
const communityLinks = [
  {
    key: "fb-page",
    title: "Follow on Facebook",
    desc: "Official KUBAA announcements, alumni stories, events, and updates.",
    href: "https://www.facebook.com/kubaa.org/",
    color: "#1877F2",
    cta: "Visit Page",
    icon: ConnectIcons.facebook,
    ariaLabel: "Follow KUBAA on Facebook, opens in a new tab",
  },
  {
    key: "fb-group",
    title: "Join Facebook Group",
    desc: "Connect with alumni, participate in discussions, and share opportunities.",
    href: "https://www.facebook.com/groups/bge.ku/",
    color: "#0A5DC2",
    cta: "Join Group",
    icon: ConnectIcons.facebookGroup,
    ariaLabel: "Join the KUBAA Facebook Group, opens in a new tab",
  },
  {
    key: "linkedin",
    title: "Follow on LinkedIn",
    desc: "Professional networking, career opportunities, research collaborations, and alumni achievements.",
    href: "https://linkedin.com/company/kubaa-khulna-biotech/",
    color: "#0A66C2",
    cta: "Follow",
    icon: ConnectIcons.linkedin,
    ariaLabel: "Follow KUBAA on LinkedIn, opens in a new tab",
  },
  {
    key: "youtube",
    title: "Subscribe on YouTube",
    desc: "Watch seminars, alumni talks, reunions, and event highlights.",
    href: "https://www.youtube.com/@BGEKU",
    color: "#FF0000",
    cta: "Subscribe",
    icon: ConnectIcons.youtube,
    ariaLabel: "Subscribe to KUBAA on YouTube, opens in a new tab",
  },
  {
    key: "whatsapp",
    title: "Join WhatsApp Community",
    desc: "Stay informed through instant announcements and alumni communication.",
    href: "https://chat.whatsapp.com/LWgb81nTyfzC0MaTHFbdBH",
    color: "#25D366",
    cta: "Join Community",
    icon: ConnectIcons.whatsapp,
    ariaLabel: "Join the KUBAA WhatsApp Community, opens in a new tab",
  },
];

// ─── Page-scoped styles ───────────────────────────────────────────────
const AboutStyles = () => (
  <style>{`
    .ab-container {
      width: 100%;
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }
    .ab-reveal {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.55s ease, transform 0.55s ease;
    }
    .ab-reveal.visible {
      opacity: 1;
      transform: translateY(0);
    }

    /* ── Hero background ────────────────────────────────────────────── */
    .ab-hero-bg {
      position: absolute;
      inset: 0;
      z-index: 0;
      background: url(${aboutImg}) center/cover no-repeat;
      filter: blur(10px) brightness(0.65);
      transform: scale(1.1); /* avoid edge artifacts */
    }
    .ab-hero-overlay {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: linear-gradient(
        135deg,
        rgba(15, 42, 30, 0.70) 0%,
        rgba(15, 42, 30, 0.50) 50%,
        rgba(15, 42, 30, 0.30) 100%
      );
    }
    .ab-hero-content {
      position: relative;
      z-index: 2;
    }

    /* ── Buttons ──────────────────────────────────────────────────────── */
    .ab-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 22px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-weight: 700; font-size: 14px;
      border-radius: ${T.radiusSm}; transition: all 0.22s cubic-bezier(.4,0,.2,1);
      letter-spacing: 0.3px; white-space: nowrap; text-decoration: none;
      box-shadow: 0 2px 12px ${T.accentGlow};
    }
    .ab-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 8px 22px ${T.accentGlow};
    }
    .ab-btn-ghost {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 22px;
      background: #fff; border: 1.5px solid ${T.borderMid};
      color: ${T.textPrimary}; font-family: ${T.fontDisplay}; font-weight: 700; font-size: 14px;
      border-radius: ${T.radiusSm}; transition: all 0.22s cubic-bezier(.4,0,.2,1);
      white-space: nowrap; text-decoration: none;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .ab-btn-ghost:hover {
      background: ${T.surfaceHigh};
      border-color: ${T.accent};
      color: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(0,0,0,0.08);
    }
    /* ── Section label ────────────────────────────────────────────────── */
    .ab-eyebrow {
      display: flex; align-items: center; gap: 10px; margin-bottom: 12px;
    }
    .ab-eyebrow-bar {
      display: inline-block; width: 22px; height: 2px; border-radius: 2px;
    }
    .ab-eyebrow-text {
      font-size: 10px; font-weight: 800; letter-spacing: 1.2px;
      text-transform: uppercase; font-family: ${T.fontDisplay};
    }

    /* ── Two-col layout ───────────────────────────────────────────────── */
    .ab-two-col {
      display: grid;
      grid-template-columns: 1fr 400px;
      gap: clamp(40px, 6vw, 80px);
      align-items: start;
    }
    .ab-two-col-even {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(40px, 6vw, 80px);
      align-items: start;
    }

    /* ── Objectives grid ──────────────────────────────────────────────── */
    .ab-obj-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }

    /* ── Mission / Vision layout ──────────────────────────────────────── */
    .ab-mv-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(18px, 2.5vw, 24px);
    }
    .ab-mv-card {
      position: relative;
      overflow: hidden;
      padding: clamp(26px, 3vw, 36px);
    }
    .ab-mv-icon-wrap {
      width: 68px; height: 68px; border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; margin-bottom: 20px;
    }
    /* ── New objectives grid (2-column, icon-left card) ─────────────────── */
    .ab-mv-obj-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }
    .ab-mv-obj-card {
      display: flex;
      gap: 14px;
      align-items: flex-start;
      padding: clamp(18px, 2vw, 22px);
    }
    .ab-mv-obj-icon {
      width: 46px; height: 46px; border-radius: 12px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }

    /* ── Values grid ──────────────────────────────────────────────────── */
    .ab-values-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }

    /* ── CTA banner ───────────────────────────────────────────────────── */
    .ab-cta {
      background: linear-gradient(135deg, #0f2318 0%, #1a3a28 50%, #0d2035 100%);
      border-radius: ${T.radiusLg};
      padding: clamp(40px, 5vw, 64px);
      text-align: center; color: #fff;
      position: relative; overflow: hidden;
    }
    .ab-cta::before {
      content: ''; position: absolute; inset: 0;
      background: radial-gradient(ellipse at 70% 50%, rgba(243,156,18,0.13) 0%, transparent 60%),
                  radial-gradient(ellipse at 20% 80%, rgba(39,174,96,0.10) 0%, transparent 50%);
      pointer-events: none;
    }

    /* ── Card hover ───────────────────────────────────────────────────── */
    .ab-card {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s;
    }
    .ab-card:hover {
      border-color: rgba(243,156,18,0.3);
      transform: translateY(-3px);
      box-shadow: 0 12px 32px rgba(0,0,0,0.07);
    }

    /* ── Timeline ─────────────────────────────────────────────────────── */
    .ab-timeline { display: flex; flex-direction: column; }
    .ab-tl-item {
      display: grid;
      grid-template-columns: 72px 1fr;
      gap: 0 20px;
      position: relative;
    }
    .ab-tl-line {
      position: absolute; left: 35px; top: 40px; bottom: -4px;
      width: 2px; background: ${T.border};
    }

    /* ── Connect With KUBAA (standalone community section) ──────────────── */
    .ab-connect-grid {
      --cg: 20px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--cg);
      align-items: stretch;
    }
    .ab-connect-last-row {
      grid-column: 1 / -1;
      display: flex;
      justify-content: center;
    }
    .ab-connect-last-row .ab-connect-card {
      width: calc(50% - (var(--cg) / 2));
    }
    .ab-connect-card {
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: clamp(20px, 2.2vw, 26px);
      border-radius: ${T.radius};
      border: 1px solid ${T.border};
      background: ${T.bgDeep};
      text-decoration: none;
      transition: transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s, border-color 0.28s;
    }
    .ab-connect-card::before {
      content: '';
      position: absolute; inset: 0;
      background: linear-gradient(135deg, var(--cc-color, ${T.accent}) 0%, transparent 75%);
      opacity: 0.05;
      transition: opacity 0.28s ease;
      pointer-events: none;
    }
    .ab-connect-card:hover,
    .ab-connect-card:focus-visible {
      transform: translateY(-4px);
      box-shadow: 0 14px 34px rgba(0,0,0,0.10);
      border-color: var(--cc-color-30, ${T.borderMid});
    }
    .ab-connect-card:hover::before,
    .ab-connect-card:focus-visible::before {
      opacity: 0.12;
    }
    .ab-connect-card:focus-visible {
      outline: 2px solid var(--cc-color, ${T.accent});
      outline-offset: 2px;
    }
    .ab-connect-icon-wrap {
      position: relative; z-index: 1;
      width: 48px; height: 48px; border-radius: 13px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      background: var(--cc-color-14, rgba(0,0,0,0.06));
      color: var(--cc-color, ${T.accent});
      transition: transform 0.28s cubic-bezier(.4,0,.2,1);
    }
    .ab-connect-card:hover .ab-connect-icon-wrap {
      transform: scale(1.1);
    }
    .ab-connect-body {
      position: relative; z-index: 1;
      min-width: 0;
      flex: 1;
    }
    .ab-connect-title {
      display: flex; align-items: center; gap: 6px;
      font-family: ${T.fontDisplay}; font-weight: 700;
      font-size: clamp(14px,1.15vw,15.5px);
      color: ${T.textPrimary}; margin-bottom: 5px; line-height: 1.3;
    }
    .ab-connect-title svg { flex-shrink: 0; opacity: 0.45; }
    .ab-connect-desc {
      font-size: clamp(12.5px,1vw,13.5px); color: ${T.textSec}; line-height: 1.6;
      margin: 0 0 12px;
    }
    .ab-connect-cta {
      display: inline-flex; align-items: center; gap: 5px;
      font-family: ${T.fontDisplay}; font-weight: 700; font-size: 13px;
      color: var(--cc-color, ${T.accent});
      transition: gap 0.22s ease;
    }
    .ab-connect-card:hover .ab-connect-cta { gap: 9px; }

    /* ── Responsive ───────────────────────────────────────────────────── */

    /* Tablet: ≤1000px — two-col with fixed 400px right becomes single col */
    @media (max-width: 1000px) {
      .ab-two-col {
        grid-template-columns: 1fr !important;
      }
    }

    /* Tablet: ≤860px — even two-cols, obj grid, mv grid all stack */
    @media (max-width: 860px) {
      .ab-two-col-even {
        grid-template-columns: 1fr !important;
      }
      .ab-obj-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }
      .ab-mv-grid {
        grid-template-columns: 1fr !important;
      }
      .ab-mv-obj-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }
      .ab-connect-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }
      /* Reduce section vertical padding on tablet */
      .ab-cta {
        padding: clamp(32px, 5vw, 48px) clamp(24px, 4vw, 48px) !important;
      }
    }

    /* Mobile: ≤640px — single column everything, tighten spacing */
    @media (max-width: 640px) {
      /* Prevent any section from producing horizontal scroll */
      main, section { overflow-x: hidden; max-width: 100vw; }

      .ab-obj-grid {
        grid-template-columns: 1fr !important;
      }
      .ab-values-grid {
        grid-template-columns: 1fr !important;
      }
      .ab-mv-obj-grid {
        grid-template-columns: 1fr !important;
      }
      .ab-connect-grid {
        grid-template-columns: 1fr !important;
      }
      .ab-connect-last-row .ab-connect-card {
        width: 100% !important;
      }

      /* Timeline: tighter dot column */
      .ab-tl-item {
        grid-template-columns: 44px 1fr;
        gap: 0 12px;
      }
      .ab-tl-line {
        left: 21px;
      }

      /* Buttons: full-width stack on very small screens */
      .ab-btn-primary, .ab-btn-ghost {
        padding: 10px 18px;
        font-size: 13px;
        width: 100%;
        justify-content: center;
        box-sizing: border-box;
      }

      /* CTA button row: stack vertically */
      .ab-cta-btns {
        flex-direction: column !important;
        align-items: stretch !important;
      }

      /* CTA card padding */
      .ab-cta {
        padding: clamp(28px, 6vw, 40px) clamp(20px, 5vw, 32px) !important;
        border-radius: ${T.radius} !important;
      }

      /* Quick-facts card: reduce row padding */
      .ab-two-col > div:last-child [style*="padding: 11px 22px"],
      .ab-two-col > div:last-child div[style] {
        padding-left: 16px !important;
        padding-right: 16px !important;
      }

      /* Mission/Vision orb decorations: clip tightly */
      .ab-mv-card { overflow: hidden !important; }

      /* Objective icon stays a fixed size but card is full-width */
      .ab-mv-obj-card {
        gap: 12px !important;
        padding: 16px !important;
      }
      .ab-mv-obj-icon {
        width: 40px !important;
        height: 40px !important;
        flex-shrink: 0 !important;
      }
    }

    /* Very small: ≤400px */
    @media (max-width: 400px) {
      .ab-tl-item {
        grid-template-columns: 38px 1fr;
        gap: 0 10px;
      }
      .ab-tl-line { left: 18px; }
    }

    @media (prefers-reduced-motion: reduce) {
      .ab-reveal { transition: none; }
    }
  `}</style>
);

// ─── Gradient text helper ─────────────────────────────────────────────
function GradText({ children, from = T.accent, to = T.green }) {
  return (
    <span
      style={{
        background: `linear-gradient(135deg, ${from}, ${to})`,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
      }}
    >
      {children}
    </span>
  );
}

// ─── Section heading helper ───────────────────────────────────────────
function SectionLabel({ color = T.accent, barColor, children }) {
  return (
    <div className="ab-eyebrow">
      <span className="ab-eyebrow-bar" style={{ background: barColor || color }} />
      <span className="ab-eyebrow-text" style={{ color }}>{children}</span>
    </div>
  );
}

// ─── Section: About KUBAA (with blurred background) ──────────────────
function AboutKubaa() {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(80px,10vw,126px) 0 clamp(40px,5vw,48px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}`, position: "relative", overflow: "hidden" }}>
      {/* Blurred background image */}
      <div className="ab-hero-bg" />
      <div className="ab-hero-overlay" />

      <div className="ab-container ab-hero-content">
        <div className="ab-two-col ab-reveal" ref={ref}>

          {/* Left: narrative */}
          <div>
            <SectionLabel color={T.accentDim}>Our Story</SectionLabel>
            <h2
              style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(24px,3.2vw,42px)",
                lineHeight: 1.1, letterSpacing: "-0.025em",
                color: "#fff", marginBottom: 20,
              }}
            >
              About <GradText>KUBAA</GradText>
            </h2>

            <p style={{ color: "rgba(255,255,255,0.85)", lineHeight: 1.80, marginBottom: 16 }}>
              KUBAA – Khulna University Biotechnology &amp; Genetic Engineering Alumni Association – is the long-awaited organisation for over 20 years of graduates from the BGE Discipline. It was formally established on{" "}
              <strong style={{ color: "#fff", fontWeight: 600 }}>09 June 2017</strong> at a get-together of graduates from every batch in Dhaka, following years of informal discussions about the need for such a body.
            </p>

            <p style={{ color: "rgba(255,255,255,0.85)", lineHeight: 1.80, marginBottom: 24 }}>
              KUBAA is a platform for every graduate, teacher, and student to share ideas, scientific discussions, higher study opportunities, and career guidance. Supporting current students through scholarships and contributing to the development of the BGE discipline and Khulna University remain core to its mission. KUBAA is a{" "}
              <strong style={{ color: "#fff", fontWeight: 600 }}>non-political and non-profit organisation</strong>.
            </p>

            <div className="ab-cta-btns" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link to="/member/register" className="ab-btn-primary">Join KUBAA ↗</Link>
              <Link to="/contact" className="ab-btn-ghost">Get in Touch →</Link>
            </div>
          </div>

          {/* Right: quick facts */}
          <div
            style={{
              background: "rgba(255,255,255,0.92)",
              backdropFilter: "blur(12px)",
              border: `1px solid rgba(255,255,255,0.2)`,
              borderRadius: T.radiusLg,
              overflow: "hidden",
              boxShadow: "0 16px 48px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, rgba(243,156,18,0.12) 0%, rgba(39,174,96,0.12) 100%)",
                borderBottom: `1px solid ${T.border}`,
                padding: "16px 22px",
              }}
            >
              <span style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 11, letterSpacing: "1px", textTransform: "uppercase", color: T.accentDim }}>
                Quick Facts
              </span>
            </div>

            {[
              { label: "Full Name",   value: "Khulna University Biotechnology & Genetic Engineering Alumni Association" },
              { label: "Short Name",  value: "KUBAA" },
              { label: "Founded",     value: "09 June 2017, Dhaka" },
              { label: "Type",        value: "Non-political, Non-profit" },
              { label: "University",  value: "Khulna University, Bangladesh" },
              { label: "Discipline",  value: "Biotechnology & Genetic Engineering" },
              { label: "Contact",     value: "info@kubaa.org" },
            ].map((fact, i, arr) => (
              <div
                key={i}
                style={{
                  display: "grid", gridTemplateColumns: "minmax(90px,110px) 1fr", gap: 10,
                  padding: "11px 22px",
                  borderBottom: i < arr.length - 1 ? `1px solid ${T.border}` : "none",
                  alignItems: "start",
                }}
              >
                <span style={{ fontFamily: T.fontDisplay, fontSize: 11.5, fontWeight: 600, color: T.textMuted, paddingTop: 1 }}>
                  {fact.label}
                </span>
                <span style={{ fontFamily: T.fontBody, fontSize: 13, color: T.textPrimary, fontWeight: 500, lineHeight: 1.5, wordBreak: "break-word", overflowWrap: "anywhere" }}>
                  {fact.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Small helper: a single community/social card ─────────────────────
function ConnectCard({ link }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={link.ariaLabel}
      className="ab-connect-card"
      style={{
        "--cc-color": link.color,
        "--cc-color-14": `${link.color}24`,
        "--cc-color-30": `${link.color}4D`,
      }}
    >
      <span className="ab-connect-icon-wrap">{link.icon}</span>
      <span className="ab-connect-body">
        <span className="ab-connect-title">
          {link.title}
          {ExternalLinkGlyph}
        </span>
        <span className="ab-connect-desc" style={{ display: "block" }}>
          {link.desc}
        </span>
        <span className="ab-connect-cta">
          {link.cta} →
        </span>
      </span>
    </a>
  );
}

// ─── Section: Connect With KUBAA (standalone) ─────────────────────────
function ConnectSection() {
  const headRef = useReveal();
  const gridRef = useReveal();

  const gridLinks = communityLinks.slice(0, 4);
  const lastLink = communityLinks[4];

  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="ab-container">

        <div className="ab-reveal" ref={headRef} style={{ marginBottom: "clamp(28px,3.5vw,44px)" }}>
          <SectionLabel color={T.blueDim}>Stay In Touch</SectionLabel>
          <h2
            style={{
              fontFamily: T.fontDisplay, fontWeight: 800,
              fontSize: "clamp(22px,2.8vw,38px)",
              lineHeight: 1.1, letterSpacing: "-0.025em", color: T.textPrimary,
              marginBottom: 12,
            }}
          >
            Connect With <GradText from={T.blue} to={T.green}>KUBAA</GradText>
          </h2>
          <p style={{ fontSize: "clamp(13.5px,1.1vw,15px)", color: T.textSec, lineHeight: 1.75, maxWidth: 620 }}>
            Join thousands of BGE graduates across our online communities — follow announcements, take part in discussions, and stay in the loop wherever you already spend your time.
          </p>
        </div>

        <div className="ab-connect-grid ab-reveal" ref={gridRef}>
          {gridLinks.map((link) => (
            <ConnectCard key={link.key} link={link} />
          ))}
          {lastLink && (
            <div className="ab-connect-last-row">
              <ConnectCard link={lastLink} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Section: Mission, Vision & Objectives ────────────────────────────
function MissionVisionObjectivesSection() {
  const headRef = useReveal();
  const mvRef = useReveal();
  const objHeadRef = useReveal();
  const objRef = useReveal();

  const objectives = [
    { icon: MVIcons.link,          title: "Lifelong Alumni Ties",     desc: "Establish lifelong relationship and communication between the Association and the Discipline." },
    { icon: MVIcons.flask,         title: "Research & Business",      desc: "Promote and support research and business activities of alumni and the discipline." },
    { icon: MVIcons.workshop,      title: "Learning Events",          desc: "Organize seminars, symposiums, workshops, training, debates, and developmental activities." },
    { icon: MVIcons.publication,   title: "Publications",             desc: "Publish magazines, newsletters, journals, and other relevant publications." },
    { icon: MVIcons.culture,       title: "Cultural & Social Bonds",  desc: "Build relationships through cultural, social, and welfare programmes." },
    { icon: MVIcons.scholarshipMV, title: "Scholarships & Loans",     desc: "Arrange scholarship and loan programmes for students." },
    { icon: MVIcons.welfare,       title: "Member Welfare",           desc: "Support the welfare of association members." },
    { icon: MVIcons.globe,         title: "Global Connections",       desc: "Connect with alumni, professional organizations, academic institutes, and business organizations globally." },
    { icon: MVIcons.microscope,    title: "Biotech in Bangladesh",    desc: "Promote Biotechnology research and business across Bangladesh." },
    { icon: MVIcons.shield,        title: "Social Support",           desc: "Organize supporting activities for social welfare and emergency situations." },
  ];

  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="ab-container">

        {/* Heading */}
        <div className="ab-reveal" ref={headRef} style={{ marginBottom: "clamp(28px,3.5vw,44px)" }}>
          <SectionLabel color={T.greenDim}>What Drives Us</SectionLabel>
          <h2
            style={{
              fontFamily: T.fontDisplay, fontWeight: 800,
              fontSize: "clamp(22px,2.8vw,38px)",
              lineHeight: 1.1, letterSpacing: "-0.025em", color: T.textPrimary,
            }}
          >
            Mission, <GradText from={T.accent} to={T.green}>Vision</GradText> &amp; Objectives
          </h2>
        </div>

        {/* Mission + Vision */}
        <div className="ab-mv-grid ab-reveal" ref={mvRef} style={{ marginBottom: "clamp(36px,4vw,52px)" }}>

          {/* Mission card */}
          <div
            className="ab-card ab-mv-card"
            style={{ background: "linear-gradient(160deg, #fffaf0 0%, #ffffff 60%)" }}
          >
            <div
              className="ab-mv-icon-wrap"
              style={{
                background: "linear-gradient(135deg, rgba(243,156,18,0.12), rgba(243,156,18,0.22))",
                border: "1px solid rgba(243,156,18,0.25)",
              }}
            >
              {MissionIcon}
            </div>
            <span style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 11, letterSpacing: "1.2px", textTransform: "uppercase", color: T.accentDim, display: "block", marginBottom: 10 }}>
              Mission
            </span>
            <p style={{ fontSize: "clamp(13.5px,1.05vw,14.5px)", color: T.textSec, lineHeight: 1.78, marginBottom: 14 }}>
              KUBAA is a <strong style={{ color: T.textPrimary, fontWeight: 600 }}>non-profitable and non-political organization</strong> dedicated to the progress and prosperity of the Biotechnology &amp; Genetic Engineering Discipline, Khulna University, and its Alumni.
            </p>
            <p style={{ fontSize: "clamp(13.5px,1.05vw,14.5px)", color: T.textSec, lineHeight: 1.78, margin: 0 }}>
              We develop and strengthen ties between our Alumni and the Department of BGE — offering career services, networking opportunities, special events and lectures, and the chance to connect with and inspire students and graduates, so every member feels welcome and valued in the Khulna University BGE family.
            </p>
            <div style={{ position: "absolute", right: -40, top: -40, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, rgba(243,156,18,0.16), transparent 70%)", pointerEvents: "none" }} />
          </div>

          {/* Vision card */}
          <div
            className="ab-card ab-mv-card"
            style={{ background: "linear-gradient(160deg, #f3fbf3 0%, #ffffff 60%)" }}
          >
            <div
              className="ab-mv-icon-wrap"
              style={{
                background: "linear-gradient(135deg, rgba(39,174,96,0.12), rgba(39,174,96,0.22))",
                border: "1px solid rgba(39,174,96,0.25)",
              }}
            >
              {VisionIcon}
            </div>
            <span style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 11, letterSpacing: "1.2px", textTransform: "uppercase", color: T.greenDim, display: "block", marginBottom: 10 }}>
              Vision
            </span>
            <p style={{ fontSize: "clamp(13.5px,1.05vw,14.5px)", color: T.textSec, lineHeight: 1.78, margin: 0 }}>
              KUBAA aspires to be the <strong style={{ color: T.textPrimary, fontWeight: 600 }}>primary linkage</strong> between the discipline and its family of alumni across the globe — committing them to lifelong learning, discovery, and engagement, and drawing them toward continued discipline and alumni service. Through strong collaboration, shared knowledge, and meaningful initiatives, KUBAA aims to create a sustainable platform where alumni, students, and the discipline can grow together. The association envisions building a global network that inspires innovation, supports professional development, and contributes to the advancement of Biotechnology and Genetic Engineering.
            </p>
            <div style={{ position: "absolute", right: -40, top: -40, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, rgba(39,174,96,0.16), transparent 70%)", pointerEvents: "none" }} />
          </div>
        </div>

        {/* Objectives sub-heading */}
        <div className="ab-reveal" ref={objHeadRef} style={{ marginBottom: "clamp(20px,2.5vw,28px)" }}>
          <h3
            style={{
              fontFamily: T.fontDisplay, fontWeight: 700,
              fontSize: "clamp(17px,1.8vw,22px)",
              lineHeight: 1.2, letterSpacing: "-0.01em", color: T.textPrimary, marginBottom: 8,
            }}
          >
            Our Objectives
          </h3>
          <p style={{ fontSize: "clamp(13px,1vw,14.5px)", color: T.textSec, lineHeight: 1.7, maxWidth: 640, margin: 0 }}>
            Ten commitments that turn our mission and vision into action across the BGE alumni community.
          </p>
        </div>

        {/* Objectives grid */}
        <div className="ab-mv-obj-grid ab-reveal" ref={objRef}>
          {objectives.map((obj, i) => (
            <div key={i} className="ab-card ab-mv-obj-card">
              <div
                className="ab-mv-obj-icon"
                style={{
                  background: "linear-gradient(135deg, rgba(243,156,18,0.10), rgba(39,174,96,0.10))",
                  border: "1px solid rgba(243,156,18,0.15)",
                  color: i % 2 === 0 ? T.accentDim : T.greenDim,
                }}
              >
                {obj.icon}
              </div>
              <div>
                <h4 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: "clamp(13.5px,1.05vw,14.5px)", color: T.textPrimary, lineHeight: 1.3, marginBottom: 6 }}>
                  {obj.title}
                </h4>
                <p style={{ fontSize: "clamp(12.5px,0.95vw,13.5px)", color: T.textSec, lineHeight: 1.65, margin: 0 }}>
                  {obj.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Section: Journey / Timeline ─────────────────────────────────────
function JourneySection() {
  const ref = useReveal();
  const milestones = [
    { year: "1995",  title: "BGE Discipline Founded",  color: T.accent, desc: "Biotechnology & Genetic Engineering Discipline established at Khulna University — the first of its kind in Bangladesh for a 4-year B.Sc. degree in Biotechnology." },
    { year: "2015",  title: "First Collective Meet",   color: T.green,  desc: "Graduates from Batch'95 to Batch'10 gathered at KU Reunion 2015 on 25 December and agreed an alumni association should take shape." },
    { year: "2017",  title: "KUBAA Founded",           color: T.blue,   desc: "KUBAA was formally established on 09 June 2017 in Dhaka at a get-together of graduates from every batch. An adhoc working committee was formed." },
    { year: "2018",  title: "First Reunion",           color: T.accent, desc: "KUBAA organised its inaugural Reunion at Khulna University campus on 26 January 2018, bringing hundreds of alumni together." },
    { year: "Today", title: "Growing Stronger",        color: T.green,  desc: "500+ alumni across academia, industry, research, and entrepreneurship — connected through KUBAA's community, events, and scholarship programmes." },
  ];

  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}` }}>
      <div className="ab-container">
        <div className="ab-two-col-even ab-reveal" ref={ref}>

          {/* Left: heading + intro */}
          <div>
            <SectionLabel color={T.blueDim} barColor={T.blue}>History</SectionLabel>
            <h2
              style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(22px,2.8vw,40px)",
                lineHeight: 1.08, letterSpacing: "-0.025em",
                color: T.textPrimary, marginBottom: 16,
              }}
            >
              Our <GradText from={T.blue} to={T.green}>Journey</GradText>
            </h2>
            <p style={{ fontSize: "clamp(14px,1.2vw,15px)", color: T.textSec, lineHeight: 1.78, marginBottom: 28 }}>
              From a few friends who dreamed of staying connected — to a thriving alumni association spanning the globe. KUBAA's journey reflects the spirit of the BGE discipline: starting from nothing and building something remarkable together.
            </p>
            <Link to="/members" className="ab-btn-ghost">Meet Our Members →</Link>
          </div>

          {/* Right: timeline */}
          <div className="ab-timeline">
            {milestones.map((m, i) => (
              <div
                key={i}
                className="ab-tl-item"
                style={{ paddingBottom: i < milestones.length - 1 ? 24 : 0 }}
              >
                {i < milestones.length - 1 && <div className="ab-tl-line" />}

                {/* Dot */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 4 }}>
                  <div
                    style={{
                      width: 36, height: 36, borderRadius: "50%",
                      background: `linear-gradient(135deg, ${m.color}20, ${m.color}40)`,
                      border: `2px solid ${m.color}55`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0, zIndex: 1, position: "relative",
                    }}
                  >
                    <div style={{ width: 9, height: 9, borderRadius: "50%", background: m.color }} />
                  </div>
                </div>

                {/* Content */}
                <div>
                  <span style={{ fontFamily: T.fontDisplay, fontSize: 10.5, fontWeight: 800, letterSpacing: "1px", color: m.color, textTransform: "uppercase", display: "block", marginBottom: 3 }}>
                    {m.year}
                  </span>
                  <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: "clamp(13px,1.1vw,14.5px)", color: T.textPrimary, lineHeight: 1.3, marginBottom: 5 }}>
                    {m.title}
                  </h3>
                  <p style={{ fontSize: "clamp(12.5px,1vw,13.5px)", color: T.textSec, lineHeight: 1.65, margin: 0 }}>
                    {m.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section: Values (already using SVG, no changes needed) ─────────
function ValuesSection() {
  const ref = useReveal();
  const values = [
    {
      title: "Unity",
      color: T.accent,
      desc: "Bringing together every graduate irrespective of professional engagement — no one is excluded from the KUBAA family.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <circle cx="9" cy="7" r="3" stroke="currentColor" strokeWidth="1.8"/>
          <circle cx="15" cy="7" r="3" stroke="currentColor" strokeWidth="1.8"/>
          <path d="M3 19c0-3.314 2.686-6 6-6h6c3.314 0 6 2.686 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
      ),
    },
    {
      title: "Excellence",
      color: T.green,
      desc: "Upholding the highest standards in academic achievement, professional conduct, and service to the community.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
        </svg>
      ),
    },
    {
      title: "Service",
      color: T.blue,
      desc: "Actively contributing to the betterment of BGE Discipline, Khulna University, and Bangladesh through meaningful initiatives.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
    },
    {
      title: "Growth",
      color: T.accentDim,
      desc: "Fostering personal and professional development among members through mentorship, networking, and knowledge sharing.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <polyline points="17 6 23 6 23 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
    },
  ];

  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="ab-container">
        <div className="ab-reveal" ref={ref} style={{ marginBottom: "clamp(28px,3.5vw,44px)" }}>
          <SectionLabel color={T.accentDim}>Our Principles</SectionLabel>
          <h2
            style={{
              fontFamily: T.fontDisplay, fontWeight: 800,
              fontSize: "clamp(22px,2.8vw,38px)",
              lineHeight: 1.1, letterSpacing: "-0.025em", color: T.textPrimary,
            }}
          >
            What We <GradText>Stand For</GradText>
          </h2>
        </div>

        <div className="ab-values-grid ab-reveal" ref={useReveal()}>
          {values.map((v, i) => (
            <div
              key={i}
              className="ab-card"
              style={{
                padding: "clamp(20px,2.5vw,28px)",
                display: "flex", gap: 16, alignItems: "flex-start",
              }}
            >
              <div
                style={{
                  width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                  background: `linear-gradient(135deg, ${v.color}18, ${v.color}30)`,
                  border: `1px solid ${v.color}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: v.color,
                }}
              >
                {v.icon}
              </div>
              <div>
                <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: "clamp(14px,1.2vw,15.5px)", color: T.textPrimary, marginBottom: 6, lineHeight: 1.25 }}>
                  {v.title}
                </h3>
                <p style={{ fontSize: "clamp(13px,1vw,14px)", color: T.textSec, lineHeight: 1.70, margin: 0 }}>
                  {v.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Section: CTA ────────────────────────────────────────────────────
function AboutCTA() {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}` }}>
      <div className="ab-container">
        <div className="ab-cta ab-reveal" ref={ref}>
          <div style={{ position: "relative", zIndex: 1 }}>
            {/* Closing quote */}
            <p
              style={{
                fontFamily: T.fontBody, fontSize: "clamp(13.5px,1.1vw,15px)",
                lineHeight: 1.78, color: "rgba(255,255,255,0.72)",
                maxWidth: 620, margin: "0 auto 32px",
                fontStyle: "italic",
              }}
            >
              "We extend our heartfelt gratitude to the hard work of our graduates and the encouragement given by our respected teachers. KUBAA is a non-political, non-profit organisation that will always work for the development and betterment of our alumni, BGE Discipline, and our beloved Khulna University."
            </p>
            <p style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 12.5, color: "rgba(255,255,255,0.50)", letterSpacing: "0.5px", marginBottom: 36 }}>
              — KUBAA Founding Committee
            </p>

            <h2
              style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(22px,3vw,38px)",
                letterSpacing: "-0.02em", color: "#fff", marginBottom: 14,
              }}
            >
              Join the KUBAA Community
            </h2>
            <p style={{ fontSize: "clamp(13.5px,1.1vw,15px)", color: "rgba(255,255,255,0.72)", maxWidth: 520, margin: "0 auto 28px", lineHeight: 1.70 }}>
              Whether you are a graduate, a current student, or a faculty member — KUBAA is your home. Connect, contribute, and grow with the BGE family.
            </p>

            <div className="ab-cta-btns" style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/member/register" className="ab-btn-primary">Become a Member ↗</Link>
              <Link to="/donations" className="ab-btn-ghost" style={{ background: "rgba(255,255,255,0.10)", borderColor: "rgba(255,255,255,0.25)", color: "#fff" }}>Support KUBAA</Link>
              <Link to="/contact" className="ab-btn-ghost" style={{ background: "rgba(255,255,255,0.10)", borderColor: "rgba(255,255,255,0.25)", color: "#fff" }}>Get in Touch</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────
export default function AboutPage() {
  return (
    <>
      <AboutStyles />
      <main>
        <AboutKubaa />
        <ConnectSection />
        <MissionVisionObjectivesSection />
        <JourneySection />
        <ValuesSection />
        <AboutCTA />
      </main>
    </>
  );
}