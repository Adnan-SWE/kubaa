/**
 * KUBAA — Home page
 * Combined color palette: light orange, light green, light blue
 * with linear gradients for a vibrant university feel.
 * Font: 'Ubuntu Sans' for a modern, approachable look.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { getPublicSlider } from "../api/sliderApi";
import { getPublicNews } from "../api/newsApi";
import { messageApi } from "../api/messageApi";
import logo from "../assets/images/logo.png";
import aboutImg from "../assets/images/about.png";
import sliderOne from "../assets/images/slider-bg-1.jpg";
import sliderTwo from "../assets/images/slider-bg-2.jpg";
import sliderThree from "../assets/images/slider-bg-3.jpg";
import ActivitiesSection from "./ActivitiesSection";
import NewsletterSection from "./NewsletterSection";

// ─── Icons ────────────────────

function CompletedProjectsIcon() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
      <path d="M7 31L17 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 31l4-2-1-4 4-1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 9l16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M29 25l2 4-4 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 12l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="27" cy="11" r="4" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path d="M27 8v1.5M27 13.5V15M24 11h1.5M29.5 11H31" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function HappyClientsIcon() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
      <circle cx="19" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" fill="none" />
      <path d="M11 31c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      <circle cx="9" cy="14" r="3" stroke="currentColor" strokeWidth="1.7" fill="none" />
      <path d="M3 31c0-3.314 2.686-6 6-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      <circle cx="29" cy="14" r="3" stroke="currentColor" strokeWidth="1.7" fill="none" />
      <path d="M35 31c0-3.314-2.686-6-6-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function ServiceSectorsIcon() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
      <circle cx="19" cy="19" r="5" stroke="currentColor" strokeWidth="1.9" fill="none" />
      <path d="M19 6v3M19 29v3M6 19h3M29 19h3M9.93 9.93l2.12 2.12M25.95 25.95l2.12 2.12M9.93 28.07l2.12-2.12M25.95 12.05l2.12-2.12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M19 3l2.5 4.5h-5L19 3zM19 35l-2.5-4.5h5L19 35zM3 19l4.5-2.5v5L3 19zM35 19l-4.5 2.5v-5L35 19z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function YearsIcon() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
      <circle cx="19" cy="19" r="12" stroke="currentColor" strokeWidth="1.9" fill="none" />
      <circle cx="19" cy="19" r="7.5" stroke="currentColor" strokeWidth="1.6" fill="none" />
      <path d="M19 7v2M19 29v2M7 19h2M29 19h2M10.64 10.64l1.41 1.41M25.95 25.95l1.41 1.41M10.64 27.36l1.41-1.41M25.95 12.05l1.41-1.41" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M19 24v-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M19 20c0 0-3-2-3-5 0 0 3 0 3 5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none" />
      <path d="M19 20c0 0 3-2 3-5 0 0-3 0-3 5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

// ─── Hero Loader ──────────────────────────────────────────────────────

function HeroLoader({ isReady }) {
  return (
    <div className={`gw-hero-loader${isReady ? " is-ready" : ""}`}>
      <style>{`
        @keyframes gw-loader-spin { to { transform: rotate(360deg); } }
        @keyframes gw-loader-fade-in { from { opacity:0; } to { opacity:1; } }
        @keyframes gw-loader-fade-out { from { opacity:1; } to { opacity:0; } }
        .gw-hero-loader {
          position: relative;
          height: 60svh;
          min-height: 360px;
          max-height: 580px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #fef9e7 0%, #d5f5e3 50%, #ebf5fb 100%);
          animation: gw-loader-fade-in 0.2s ease forwards;
        }
        .gw-hero-loader.is-ready {
          animation: gw-loader-fade-out 0.5s ease forwards;
          pointer-events: none;
        }
        .gw-loader-ring {
          position: absolute;
          width: clamp(110px, 14vw, 150px);
          height: clamp(110px, 14vw, 150px);
          border-radius: 50%;
          border: 2px solid rgba(243, 156, 18, 0.15);
          border-top-color: #f39c12;
          animation: gw-loader-spin 1.1s linear infinite;
        }
        .gw-loader-logo-img {
          width: clamp(64px, 8vw, 88px);
          height: clamp(64px, 8vw, 88px);
          object-fit: contain;
          display: block;
          position: relative;
          z-index: 1;
          flex-shrink: 0;
        }
        @media (prefers-reduced-motion: reduce) {
          .gw-loader-ring { animation: none; }
        }
      `}</style>
      <div className="gw-loader-ring" />
      <img src={logo} alt="KUBAA" className="gw-loader-logo-img" />
    </div>
  );
}

// ─── Hooks & Helpers ──────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

function useFetch(endpoint, params = "") {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}${endpoint}${params ? `?${params}` : ""}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, params]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, loading, error, retry: load };
}

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) el.classList.add("visible");
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function truncateHtml(html, max = 110) {
  if (!html) return "";
  const d = document.createElement("div");
  d.innerHTML = html;
  const t = d.textContent || d.innerText || "";
  return t.length <= max ? t : t.slice(0, max).trim() + "…";
}

function stripHtmlTags(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.innerHTML = str;
  const plain = div.textContent || div.innerText || "";
  return plain.replace(/\s+/g, " ").trim();
}

function useSubtitleSlider(subtitles, active) {
  const [visibleText, setVisibleText] = useState("");
  const [phase, setPhase] = useState("idle");
  const prevActive = useRef(-1);

  useEffect(() => {
    if (!subtitles.length) return;
    const next = subtitles[active] ?? "";
    if (prevActive.current === -1) {
      setVisibleText(next);
      setPhase("enter");
      prevActive.current = active;
      return;
    }
    if (prevActive.current === active) return;
    setPhase("exit");
    const swapTimer = setTimeout(() => {
      setVisibleText(next);
      setPhase("enter");
      prevActive.current = active;
    }, 420);
    return () => clearTimeout(swapTimer);
  }, [active, subtitles]);

  return { visibleText, phase };
}

// ─── Combined Color Tokens ──────────────────────────────────────────

const T = {
  bg: "#f8fafc",                        // very light gray
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",

  // Primary: light orange
  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243, 156, 18, 0.25)",

  // Secondary: light green
  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39, 174, 96, 0.20)",

  // Accent: light blue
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

// ─── Font & Global Styles ────────────────────────────────────────────

const FontImport = () => (
  <style>{`@import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');`}</style>
);

const GlobalStyles = () => (
  <style>{`
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: hidden; }
    body {
      font-family: ${T.fontBody}; font-optical-sizing: auto; font-style: normal;
      background: ${T.bg}; color: ${T.textPrimary};
      line-height: 1.6; -webkit-font-smoothing: antialiased; overflow-x: hidden;
    }
    img { max-width: 100%; display: block; }
    a { color: inherit; text-decoration: none; }
    ul { list-style: none; }
    button { cursor: pointer; border: none; background: none; font-family: inherit; }
    ::selection { background: ${T.accent}; color: #fff; }

    .gw-container { width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 clamp(20px,5vw,64px); }
    main { margin-top: var(--header-h, clamp(56px, 8vw, 80px)); }
    @media (max-width: 1024px) { main { margin-top: var(--header-h, clamp(56px, 8vw, 72px)); } }
    @media (max-width: 640px) { main { margin-top: var(--header-h, 56px); } }

    /* Animations (unchanged) */
    @keyframes gw-fade-up   { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
    @keyframes gw-fade-in   { from { opacity:0; } to { opacity:1; } }
    @keyframes gw-marquee   { 0% { transform:translateX(0); } 100% { transform:translateX(-50%); } }
    @keyframes gw-float     { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-6px); } }
    @keyframes gw-shimmer   { 0% { background-position:-400px 0; } 100% { background-position:400px 0; } }
    @keyframes gw-pulse-dot { 0%,100% { transform:scale(1); opacity:0.7; } 50% { transform:scale(1.4); opacity:1; } }
    @keyframes gw-kenburns  { 0% { transform:scale(1); } 100% { transform:scale(1.08); } }
    @keyframes gw-count-up  { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
    @keyframes gw-hero-reveal { from { opacity:0; } to { opacity:1; } }
    @keyframes gw-sub-in  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
    @keyframes gw-sub-out { from { opacity:1; transform:translateY(0);    } to { opacity:0; transform:translateY(-8px); } }
    @keyframes gw-grad-drift {
      0%   { background-position: 0% 50%; }
      50%  { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    @keyframes gw-orb-drift-a {
      0%,100% { transform: translate(0px,  0px)  scale(1);    opacity: 0.55; }
      33%     { transform: translate(18px, -14px) scale(1.08); opacity: 0.70; }
      66%     { transform: translate(-12px, 10px) scale(0.95); opacity: 0.48; }
    }
    @keyframes gw-orb-drift-b {
      0%,100% { transform: translate(0px,   0px) scale(1);    opacity: 0.45; }
      40%     { transform: translate(-20px, 12px) scale(1.1);  opacity: 0.62; }
      75%     { transform: translate(14px, -10px) scale(0.92); opacity: 0.38; }
    }
    @keyframes gw-orb-drift-c {
      0%,100% { transform: translate(0px, 0px)   scale(1);    opacity: 0.35; }
      50%     { transform: translate(10px, 16px)  scale(1.06); opacity: 0.50; }
    }
    @keyframes gw-shimmer-sweep {
      0%   { transform: translateX(-110%) skewX(-18deg); }
      100% { transform: translateX(220%)  skewX(-18deg); }
    }
    @keyframes gw-icon-breathe {
      0%,100% { filter: drop-shadow(0 0 0px rgba(255,255,255,0));    }
      50%     { filter: drop-shadow(0 0 6px rgba(255,255,255,0.38)); }
    }
    @keyframes gw-item-enter {
      from { opacity:0; transform: translateY(16px); }
      to   { opacity:1; transform: translateY(0);    }
    }
    @keyframes gw-shimmer-hero {
      0%   { background-position: -800px 0; }
      100% { background-position:  800px 0; }
    }
    .gw-reveal { opacity:0; transform:translateY(20px); transition:opacity 0.55s ease, transform 0.55s ease; }
    .gw-reveal.visible { opacity:1; transform:translateY(0); }
    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }
    .gw-hero-img-skeleton {
      position: absolute; inset: 0; z-index: 0;
      background: linear-gradient(110deg, #ddeae0 20%, #c5d9cb 40%, #d0e3d6 55%, #ddeae0 75%);
      background-size: 200% 100%;
      animation: gw-shimmer-hero 2s ease-in-out infinite;
    }
    .gw-hero-ready { animation: gw-hero-reveal 0.65s ease forwards; }

    /* ── Buttons ────────────────────────────────────────────────────── */
    .gw-btn-primary {
      display:inline-flex; align-items:center; gap:8px;
      padding: 5px 10px;
      background: ${T.accent}; color:#fff;
      font-family:${T.fontDisplay}; font-weight:700; font-size:14px;
      border-radius:${T.radiusSm}; transition:all 0.22s cubic-bezier(.4,0,.2,1);
      letter-spacing:0.3px; white-space:nowrap;
      box-shadow: 0 2px 12px ${T.accentGlow};
    }
    .gw-btn-primary:hover { background:${T.accentDim}; transform:translateY(-2px); box-shadow:0 8px 22px ${T.accentGlow}; }
    .gw-btn-primary:active { transform:translateY(0); box-shadow:0 2px 8px ${T.accentGlow}; }
    .gw-btn-secondary {
      display:inline-flex; align-items:center; gap:8px;
      padding: 5px 10px;
      background: ${T.green}; color:#fff;
      font-family:${T.fontDisplay}; font-weight:700; font-size:14px;
      border-radius:${T.radiusSm}; transition:all 0.22s cubic-bezier(.4,0,.2,1);
      letter-spacing:0.3px; white-space:nowrap;
      box-shadow: 0 2px 12px ${T.greenGlow};
    }
    .gw-btn-secondary:hover { background:${T.greenDim}; transform:translateY(-2px); box-shadow:0 8px 22px ${T.greenGlow}; }
    .gw-btn-secondary:active { transform:translateY(0); }
    .gw-btn-ghost {
      display:inline-flex; align-items:center; gap:8px;
      padding: 5px 10px;
      background:#fff; border:1.5px solid ${T.borderMid};
      color:${T.textPrimary}; font-family:${T.fontDisplay}; font-weight:700; font-size:14px;
      border-radius:${T.radiusSm}; transition:all 0.22s cubic-bezier(.4,0,.2,1); white-space:nowrap;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .gw-btn-ghost:hover {
      background:${T.surfaceHigh}; border-color:${T.accent}; color:${T.accentDim};
      transform:translateY(-2px); box-shadow:0 6px 18px rgba(0,0,0,0.08);
    }
    .gw-btn-ghost:active { transform:translateY(0); }

    /* ── Hero CTA buttons ───────────────────────────────────────────── */
    @keyframes gw-hero-shimmer {
      0%   { transform: translateX(-110%) skewX(-18deg); }
      100% { transform: translateX(220%)  skewX(-18deg); }
    }
    .gw-hero-btn-primary {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: clamp(11px,1.2vw,14px) clamp(22px,2.2vw,32px);
      background: ${T.accent};
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(13px,1.15vw,15px);
      border-radius: ${T.radiusSm};
      letter-spacing: 0.35px;
      white-space: nowrap;
      overflow: hidden;
      border: none;
      cursor: pointer;
      text-decoration: none;
      box-shadow: 0 4px 18px rgba(243,156,18,0.45), 0 1px 4px rgba(0,0,0,0.18);
      transition: background 0.22s cubic-bezier(.4,0,.2,1),
                  transform  0.22s cubic-bezier(.4,0,.2,1),
                  box-shadow 0.22s cubic-bezier(.4,0,.2,1);
    }
    .gw-hero-btn-primary::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 45%;
      background: rgba(255,255,255,0.22);
      transform: translateX(-110%) skewX(-18deg);
      pointer-events: none;
    }
    .gw-hero-btn-primary:hover::before {
      animation: gw-hero-shimmer 0.55s ease forwards;
    }
    .gw-hero-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 10px 28px rgba(243,156,18,0.55), 0 3px 8px rgba(0,0,0,0.18);
    }
    .gw-hero-btn-primary:active {
      transform: translateY(0);
      box-shadow: 0 3px 10px rgba(243,156,18,0.38);
    }
    .gw-hero-btn-primary:focus-visible {
      outline: 2.5px solid #fff;
      outline-offset: 3px;
    }

    .gw-hero-btn-secondary {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: clamp(11px,1.2vw,14px) clamp(22px,2.2vw,32px);
      background: rgba(255,255,255,0.12);
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(13px,1.15vw,15px);
      border-radius: ${T.radiusSm};
      letter-spacing: 0.35px;
      white-space: nowrap;
      overflow: hidden;
      cursor: pointer;
      text-decoration: none;
      border: 1.5px solid rgba(255,255,255,0.42);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.15), 0 3px 10px rgba(0,0,0,0.18);
      transition: background 0.22s cubic-bezier(.4,0,.2,1),
                  border-color 0.22s cubic-bezier(.4,0,.2,1),
                  transform    0.22s cubic-bezier(.4,0,.2,1),
                  box-shadow   0.22s cubic-bezier(.4,0,.2,1);
    }
    .gw-hero-btn-secondary:hover {
      background: rgba(255,255,255,0.22);
      border-color: rgba(255,255,255,0.70);
      transform: translateY(-2px);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.25), 0 8px 22px rgba(0,0,0,0.22);
    }
    .gw-hero-btn-secondary:active {
      transform: translateY(0);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 2px 6px rgba(0,0,0,0.15);
    }
    .gw-hero-btn-secondary:focus-visible {
      outline: 2.5px solid rgba(255,255,255,0.85);
      outline-offset: 3px;
    }

    @media (max-width: 640px) {
      .gw-hero-btn-primary,
      .gw-hero-btn-secondary {
        padding: 11px 20px !important;
        font-size: 13px !important;
        min-height: 42px !important;
      }
    }
    @media (max-width: 400px) {
      .gw-hero-btn-primary,
      .gw-hero-btn-secondary {
        padding: 10px 16px !important;
        font-size: 12.5px !important;
      }
    }

    /* ── About section CTA ──────────────────────────────────────────── */
    .gw-about-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      margin-top: 32px;
      padding: clamp(11px,1.1vw,13px) clamp(24px,2.2vw,32px);
      background: ${T.accent};
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(13px,1.1vw,14.5px);
      border-radius: ${T.radiusSm};
      letter-spacing: 0.35px;
      white-space: nowrap;
      overflow: hidden;
      border: none;
      cursor: pointer;
      text-decoration: none;
      box-shadow: 0 4px 16px rgba(243,156,18,0.38), 0 1px 4px rgba(0,0,0,0.10);
      transition: background 0.22s cubic-bezier(.4,0,.2,1),
                  transform  0.22s cubic-bezier(.4,0,.2,1),
                  box-shadow 0.22s cubic-bezier(.4,0,.2,1);
    }
    .gw-about-btn::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 45%;
      background: rgba(255,255,255,0.22);
      transform: translateX(-110%) skewX(-18deg);
      pointer-events: none;
    }
    .gw-about-btn:hover::before {
      animation: gw-hero-shimmer 0.55s ease forwards;
    }
    .gw-about-btn:hover {
      background: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 10px 26px rgba(243,156,18,0.48), 0 2px 8px rgba(0,0,0,0.12);
    }
    .gw-about-btn:active {
      transform: translateY(0);
      box-shadow: 0 3px 10px rgba(243,156,18,0.32);
    }
    .gw-about-btn:focus-visible {
      outline: 2.5px solid ${T.accent};
      outline-offset: 3px;
    }
    @media (max-width: 640px) {
      .gw-about-btn {
        padding: 11px 20px !important;
        font-size: 13px !important;
        min-height: 42px !important;
      }
    }

    .gw-card {
      background:#fff; border:1px solid ${T.border}; border-radius:${T.radiusLg};
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s; overflow:hidden;
    }
    .gw-card:hover {
      border-color:${T.accentGlow}; transform:translateY(-4px);
      box-shadow: 0 16px 36px rgba(0,0,0,0.08);
    }

    /* ── Hero subtitle ────────────────────────────────────────────── */
    .gw-hero-subtitle-wrap { margin-top: 6px; margin-bottom: 14px; }
    .gw-hero-subtitle {
      font-family: ${T.fontBody};
      font-size: clamp(13px, 1.25vw, 15.5px);
      line-height: 1.55;
      color: rgba(255,255,255,0.85);
      font-weight: 400;
      letter-spacing: 0.01em;
      text-shadow: 0 1px 8px rgba(0,0,0,0.25);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
    }
    .gw-hero-subtitle.sub-enter {
      animation: gw-sub-in 0.55s cubic-bezier(.4,0,.2,1) forwards;
      pointer-events: auto;
    }
    .gw-hero-subtitle.sub-exit {
      animation: gw-sub-out 0.40s cubic-bezier(.4,0,.2,1) forwards;
    }
    .gw-hero-subtitle-wrap:hover ~ * { pointer-events: none; }
    @media (max-width: 640px) {
      .gw-hero-subtitle { font-size: 13px !important; -webkit-line-clamp: 3; line-height: 1.5; }
      .gw-hero-subtitle-wrap { margin-top: 5px; margin-bottom: 12px; }
    }
    @media (max-width: 400px) { .gw-hero-subtitle { font-size: 12.5px !important; } }

    /* ── Responsive overrides ────────────────────────────────────── */
    @media (max-width: 1024px) {
      .gw-hero-grid { grid-template-columns:1fr !important; }
      .gw-hero-visual { display:none !important; }
      .gw-about-grid { grid-template-columns:1fr !important; gap:clamp(24px,4vw,36px) !important; }
      .gw-projects-header { padding: 0 !important; }
    }
    @media (max-width: 860px) {
      .gw-hero-grid { padding-top: 0 !important; }
      .gp-svc-header {
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 12px !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
      }
      .gp-svc-header > div:first-child { flex: 1 1 0; min-width: 0; }
      .gp-svc-header h2 { font-size: clamp(18px,3vw,28px) !important; }
      .gw-projects-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 12px !important;
        padding: 0 !important;
      }
      .gw-projects-header-left { flex: 1 1 0; min-width: 0; }
      .gw-projects-header-left h2 { font-size: clamp(18px,3vw,28px) !important; }
    }
    @media (max-width: 640px) {
      .gw-btn-primary, .gw-btn-secondary, .gw-btn-ghost {
        padding: 10px 18px !important;
        font-size: 13px !important;
        min-height: 42px !important;
      }
      .gw-hero-grid { padding-top: 0 !important; }
      .gw-about-corner-tl, .gw-about-corner-br { display: none; }
      .gp-svc-header {
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: clamp(16px,3.5vw,24px) !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        transform: none !important;
      }
      .gp-svc-header > div:first-child { flex: 1 1 0; min-width: 0; }
      .gp-svc-header h2 {
        font-size: clamp(16px,5vw,22px) !important;
        white-space: normal !important;
        line-height: 1.2 !important;
      }
      .gp-svc-header > div:last-child { flex-shrink: 0; }
      .gp-svc-header .gw-btn-ghost {
        padding: 9px 12px !important;
        font-size: 12px !important;
        min-height: 38px !important;
        white-space: nowrap !important;
      }
      .gp-svc-dots { display: flex !important; }
      .gp-proj-dots { display: flex !important; }
      .gw-projects-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 8px !important;
        margin-bottom: clamp(16px,4vw,28px) !important;
        padding: 0 !important;
      }
      .gw-projects-header-left { flex: 1 1 0; min-width: 0; }
      .gw-projects-header-left h2 {
        font-size: clamp(16px,5vw,22px) !important;
        line-height: 1.2 !important;
      }
      .gw-projects-header-btn {
        flex-shrink: 0 !important;
        padding: 9px 12px !important;
        font-size: 12px !important;
        min-height: 38px !important;
        white-space: nowrap !important;
        gap: 4px !important;
      }
      .gw-domains-section-header {
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        text-align: left !important;
        margin-bottom: clamp(16px,3.5vw,24px) !important;
      }
      .gw-domains-section-header h2 {
        font-size: clamp(16px,5vw,22px) !important;
        text-align: left !important;
      }
      .gw-services-grid { grid-template-columns:1fr !important; }
    }
    @media (max-width: 768px) {
      .gw-projects-grid { grid-template-columns:1fr !important; }
      .gw-message-grid { grid-template-columns:1fr !important; gap:28px !important; }
    }
    @media (max-width: 560px) {
      .gw-sectors-grid { grid-template-columns:repeat(2,1fr) !important; }
    }
    @media (max-width: 400px) {
      .gw-sectors-grid { grid-template-columns:1fr !important; }
    }

    /* ── Activities Section: prevent overflow on small screens ──────── */
    /* ActivitiesSection is an imported component wrapped in             */
    /* .gw-activities-outer for containment. These rules prevent any     */
    /* internal carousel track or fixed-width card from spilling outside */
    /* the viewport on tablet and mobile devices.                        */
    @media (max-width: 768px) {
      .gw-activities-outer {
        overflow-x: hidden !important;
        max-width: 100% !important;
        width: 100% !important;
      }
      .gw-activities-outer > * {
        overflow-x: hidden !important;
        max-width: 100% !important;
      }
      /* Contain any carousel track-wrap inside the activities component */
      .gw-activities-outer [class*="track-wrap"],
      .gw-activities-outer [class*="trackWrap"],
      .gw-activities-outer [class*="carousel"] {
        overflow: hidden !important;
        max-width: 100% !important;
      }
      /* Cards should not overflow their container */
      .gw-activities-outer [class*="card"],
      .gw-activities-outer [class*="Card"] {
        box-sizing: border-box !important;
        max-width: 100% !important;
        min-width: 0 !important;
      }
    }

    /* ── News & Announcements: full width on mobile ──────────────────── */
    @media (max-width: 768px) {
      .gw-news-grid {
        grid-template-columns: 1fr !important;
        gap: clamp(16px, 4vw, 24px) !important;
      }
    }

    /* ── Contact Us: stack below News on mobile, full width ─────────── */
    /* On desktop the news grid is "1fr 1fr" (news panel | contact card). */
    /* On mobile we already collapse to 1fr above, so both cells stack.   */
    /* The rules below ensure the contact card takes full width and has   */
    /* correct spacing after stacking.                                    */
    @media (max-width: 768px) {
      .gw-news-grid > *:last-child {
        width: 100% !important;
        min-height: 200px !important;
      }
    }
  `}</style>
);

// ─── Hero Section ──────────────────────────────────────────────────────

function Hero() {
  // Fallback slides — used until the API responds, and as a safety net if
  // the Slider module returns no data or the request fails. This is the
  // only change versus before: the slider now comes from the backend.
  const FALLBACK_SLIDES = [
    {
      title: "We Are Proud",
      description: "Students of Khulna University Biotechnology & Genetic Engineering",
      image_url: sliderOne,
    },
    {
      title: "KUBAA – A Community of Excellence",
      description: "Connecting alumni, fostering growth, and giving back to the university.",
      image_url: sliderTwo,
    },
    {
      title: "Together We Make a Difference",
      description: "Supporting students, organizing impactful events, and strengthening our alumni network.",
      image_url: sliderThree,
    },
  ];

  const [slides, setSlides] = useState(FALLBACK_SLIDES);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await getPublicSlider({
          per_page: 10,
          sort_field: "created_at",
          sort_order: "asc",
        });
        const list = res?.data ?? res ?? [];

        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setSlides(
            list.map((s) => ({
              title: s.title,
              description: s.description,
              image_url: s.image_url || sliderOne,
            }))
          );
        }
      } catch {
        // Keep the fallback slides — the hero must never break.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const [active, setActive] = useState(0);
  useEffect(() => {
    setActive(0);
  }, [slides.length]);
  const timerRef = useRef(null);
  const [heroReady, setHeroReady] = useState(true);
  const [loaderVisible, setLoaderVisible] = useState(false);

  const subtitles = slides.map((s) => s.description);
  const { visibleText: subText, phase: subPhase } = useSubtitleSlider(subtitles, active);

  const goTo = useCallback(
    (idx) => {
      setActive((_) => (idx + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    if (slides.length < 2) return;
    timerRef.current = setInterval(() => setActive((p) => (p + 1) % slides.length), 5500);
    return () => clearInterval(timerRef.current);
  }, [slides.length]);

  return (
    <div style={{ position: "relative" }}>
    <section
      className="gw-hero-ready"
      style={{
        position: "relative",
        height: "60svh",
        minHeight: 360,
        maxHeight: 580,
        overflow: "hidden",
        background: T.bg,
      }}
    >
      {slides.map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            opacity: i === active ? 1 : 0,
            transition: "opacity 1.2s ease",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundImage: `url(${s.image_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }}
          />
        </div>
      ))}

      {/* Left-side gradient scrim — like project cards, dark on left → transparent on right */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          pointerEvents: "none",
          background:
            "linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.55) 35%, rgba(0,0,0,0.15) 65%, transparent 85%)",
        }}
      />

      {/* Subtle dot pattern overlay (light, for depth) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          opacity: 0.06,
          pointerEvents: "none",
          backgroundImage: `radial-gradient(rgba(255,255,255,0.4) 1px,transparent 1px)`,
          backgroundSize: "28px 28px",
        }}
      />

      <div
        className="gw-container"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          display: "flex",
          alignItems: "center",
          padding: "0 clamp(20px,5vw,64px)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr",
            alignItems: "center",
            width: "100%",
          }}
        >
          {/* Content wrapper — no glassmorphism panel, just clean text over the scrim */}
          <div style={{ position: "relative", maxWidth: 660 }}>
            <div style={{ position: "relative" }}>
              {slides.map((s, i) => (
                <h1
                  key={i}
                  style={{
                    fontFamily: T.fontDisplay,
                    fontWeight: 800,
                    fontSize: "clamp(20px,2.6vw,38px)",
                    lineHeight: 1.12,
                    letterSpacing: "-0.03em",
                    color: "#ffffff",
                    marginBottom: 0,
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                    textShadow: "0 2px 16px rgba(0,0,0,0.6)",
                    position: i === active ? "relative" : "absolute",
                    top: i === active ? "auto" : 0,
                    left: i === active ? "auto" : 0,
                    right: i === active ? "auto" : 0,
                    opacity: i === active ? 1 : 0,
                    transition: "opacity 0.7s ease",
                    pointerEvents: i === active ? "auto" : "none",
                  }}
                >
                  {s.title}
                </h1>
              ))}
            </div>

            <div className="gw-hero-subtitle-wrap" aria-live="polite" aria-atomic="true">
              <p
                className={`gw-hero-subtitle${
                  subPhase === "enter" ? " sub-enter" : subPhase === "exit" ? " sub-exit" : ""
                }`}
                key={subText}
                style={{ textShadow: "0 2px 12px rgba(0,0,0,0.7)" }}
              >
                {subText}
              </p>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <Link to="/member/register" className="gw-hero-btn-primary">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M8 1a3.5 3.5 0 1 1 0 7A3.5 3.5 0 0 1 8 1zM2 13.5C2 11 4.686 9 8 9s6 2 6 4.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 6l1.5 1.5L16 5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Become a Member
              </Link>
              <Link to="/events" className="gw-hero-btn-secondary">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <rect x="1" y="2.5" width="13" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M1 6h13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M4.5 1v3M10.5 1v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M4.5 9.5h2M8.5 9.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Upcoming Events
              </Link>
            </div>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div
          style={{
            position: "absolute",
            bottom: "clamp(48px,6vw,60px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 3,
            display: "flex",
            gap: 8,
            alignItems: "center",
          }}
        >
          {slides.map((_, i) => (
            <button
              key={i}
              className="gw-slider-dot"
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              style={{
                width: i === active ? 24 : 8,
                height: 8,
                borderRadius: 4,
                background: i === active ? "#fff" : "rgba(255,255,255,0.35)",
              }}
            />
          ))}
        </div>
      )}

      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          opacity: 0.5,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            fontSize: 9.5,
            color: "#fff",
            letterSpacing: "2.5px",
            textTransform: "uppercase",
            fontFamily: T.fontDisplay,
            fontWeight: 700,
          }}
        >
          Scroll
        </div>
        <div style={{ width: 1, height: 36, background: `linear-gradient(#fff,transparent)` }} />
      </div>
    </section>

    {/* ── Floating Donate CTA — half inside / half outside the hero slider ── */}
    <Link
      to="/donations"
      style={{
        position: "absolute",
        bottom: 0,
        left: "60%",
        transform: "translateX(-50%) translateY(50%)",
        zIndex: 10,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
        padding: "14px 42px",
        minWidth: 230,
        background: `linear-gradient(135deg, ${T.accent} 0%, ${T.green} 50%, ${T.blue} 100%)`,
        backgroundSize: "200% 200%",
        color: "#fff",
        fontFamily: T.fontDisplay,
        fontWeight: 700,
        fontSize: "clamp(13px,1.2vw,15px)",
        borderRadius: T.radiusSm,
        letterSpacing: "0.3px",
        whiteSpace: "nowrap",
        textDecoration: "none",
        boxShadow: `0 8px 28px rgba(243,156,18,0.40), 0 2px 8px rgba(0,0,0,0.15)`,
        transition: "transform 0.22s cubic-bezier(.4,0,.2,1), box-shadow 0.22s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateX(-50%) translateY(50%) translateY(-3px)";
        e.currentTarget.style.boxShadow = `0 14px 36px rgba(243,156,18,0.55), 0 4px 12px rgba(0,0,0,0.18)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateX(-50%) translateY(50%)";
        e.currentTarget.style.boxShadow = `0 8px 28px rgba(243,156,18,0.40), 0 2px 8px rgba(0,0,0,0.15)`;
      }}
    >
      {/* Heart / donate icon */}
      <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
        <path
          d="M8.5 14.5S2 10.5 2 6a3.5 3.5 0 0 1 6.5-1.8A3.5 3.5 0 0 1 15 6c0 4.5-6.5 8.5-6.5 8.5z"
          fill="currentColor"
          opacity="0.9"
        />
      </svg>
      Donate Now
    </Link>
    </div>
  );
}

// ─── About Section ─────────────────────────────────────────────────────

function About() {
  const ref = useReveal();
  return (
    <section
      id="about"
      style={{
        padding: "clamp(40px,4.5vw,64px) 0",
        background: T.bgDeep,
        borderTop: `1px solid ${T.border}`,
        overflow: "hidden",
      }}
    >
      <div className="gw-container">
        <div
          className="gw-about-grid gw-reveal"
          ref={ref}
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "clamp(40px,7vw,90px)",
            alignItems: "center",
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: T.fontDisplay,
                fontWeight: 800,
                fontSize: "clamp(26px,3.8vw,46px)",
                lineHeight: 1.08,
                letterSpacing: "-0.025em",
                color: T.textPrimary,
                marginBottom: 20,
              }}
            >
              Welcome to <br />
              <span style={{ background: "linear-gradient(135deg, #f39c12, #27ae60)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                KUBAA
              </span>
            </h2>
            <p
              style={{
                fontSize: "clamp(14.5px,1.35vw,16px)",
                color: T.textSec,
                lineHeight: 1.78,
                marginBottom: 14,
              }}
            >
              Khulna University Biotechnology &amp; Genetic Engineering Alumni
              Association (KUBAA) brings together graduates of the BGE discipline
              to foster a lifelong connection with the university and each other.
            </p>
            <p
              style={{
                fontSize: "clamp(14.5px,1.35vw,16px)",
                color: T.textSec,
                lineHeight: 1.78,
                marginBottom: 28,
              }}
            >
              Our mission is to support academic excellence, professional
              development, and social responsibility, while contributing to the
              advancement of biotechnology and genetic engineering in Bangladesh.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              {[
                "Community of 500+ alumni",
                "Scholarships and research support",
                "Professional networking opportunities",
                "Annual reunions and events",
              ].map((f) => (
                <div key={f} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      background: "rgba(243,156,18,0.10)",
                      border: "1px solid rgba(243,156,18,0.25)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <svg width="11" height="9" viewBox="0 0 10 8" fill="none">
                      <path
                        d="M1 4L4 7L9 1"
                        stroke="#f39c12"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span style={{ fontSize: 14.5, color: T.textSec }}>{f}</span>
                </div>
              ))}
            </div>
            <Link to="/about" className="gw-about-btn">
              Learn More
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
                <path d="M2.5 7.5h10M8 3l4.5 4.5L8 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>

          <div style={{ position: "relative" }}>
            <div
              style={{
                borderRadius: T.radiusLg,
                overflow: "hidden",
                aspectRatio: "4/3",
                boxShadow: "0 16px 40px rgba(0,0,0,0.10)",
              }}
            >
              <img
                src={aboutImg}
                alt="About KUBAA"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
            <div
              className="gw-about-corner-tl"
              style={{
                position: "absolute",
                top: -14,
                left: -14,
                width: 56,
                height: 56,
                border: `2px solid ${T.accent}`,
                borderRight: "none",
                borderBottom: "none",
                borderRadius: "10px 0 0 0",
                opacity: 0.6,
              }}
            />
            <div
              className="gw-about-corner-br"
              style={{
                position: "absolute",
                bottom: -14,
                right: -14,
                width: 56,
                height: 56,
                border: `2px solid ${T.blue}`,
                borderLeft: "none",
                borderTop: "none",
                borderRadius: "0 0 10px 0",
                opacity: 0.6,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Shared Full-Width Slider Styles (Events + Activities) ────────────

const FullSliderStyles = () => (
  <style>{`
    /* ── Section header ─────────────────────────────────── */
    .gfs-header {
      display: flex;
      align-items: center;
      gap: clamp(16px,3vw,48px);
      margin-bottom: clamp(28px,3.5vw,40px);
      flex-wrap: nowrap;
      justify-content: space-between;
    }
    .gfs-header > div:first-child { flex: 1 1 0; min-width: 0; }
    .gfs-header > div:last-child  { flex-shrink: 0; }

    /* ── Outer wrapper ──────────────────────────────────── */
    .gfs-outer {
      position: relative;
    }

    /* ── Track ──────────────────────────────────────────── */
    .gfs-track-wrap {
      overflow: hidden;
      border-radius: ${T.radiusLg};
    }
    .gfs-track {
      display: flex;
      transition: transform 0.52s cubic-bezier(.4,0,.2,1);
      will-change: transform;
      user-select: none;
      -webkit-user-select: none;
    }

    /* ── Single slide ───────────────────────────────────── */
    .gfs-slide {
      flex: 0 0 100%;
      width: 92%;
      max-width: 1020px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 320px;
      background: #fff;
      border: 1px solid rgba(0,0,0,0.07);
      border-radius: ${T.radiusLg};
      overflow: hidden;
      box-sizing: border-box;
    }
    @media (max-width: 768px) {
      .gfs-slide {
        grid-template-columns: 1fr;
        min-height: unset;
        width: 100%;
        max-width: 100%;
      }
    }

    /* ── Image side ─────────────────────────────────────── */
    .gfs-img-side {
      position: relative;
      overflow: hidden;
      min-height: unset;
    }
    .gfs-img-side img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
      transition: transform 0.6s ease;
    }
    .gfs-slide:hover .gfs-img-side img { transform: scale(1.03); }
    .gfs-img-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, rgba(243,156,18,0.08) 0%, rgba(39,174,96,0.08) 50%, rgba(52,152,219,0.08) 100%);
    }
    @media (max-width: 768px) {
      .gfs-img-side { height: 220px; }
    }

    /* ── Content side ───────────────────────────────────── */
    .gfs-content-side {
      padding: clamp(20px,2.6vw,36px) clamp(20px,2.4vw,34px);
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 0;
      background: linear-gradient(160deg, #f39c12 0%, #27ae60 55%, #3498db 100%);
      position: relative;
      overflow: hidden;
    }
    .gfs-content-side::before {
      content: '';
      position: absolute;
      top: -60px;
      right: -60px;
      width: 220px;
      height: 220px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255,255,255,0.10) 0%, transparent 70%);
      pointer-events: none;
    }
    .gfs-content-side::after {
      content: '';
      position: absolute;
      bottom: -40px;
      left: -30px;
      width: 160px;
      height: 160px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255,255,255,0.07) 0%, transparent 70%);
      pointer-events: none;
    }

    /* ── Countdown ──────────────────────────────────────── */
    .gfs-countdown {
      display: flex;
      align-items: center;
      gap: clamp(5px,0.8vw,10px);
      margin-bottom: clamp(12px,1.6vw,18px);
      flex-wrap: wrap;
      position: relative;
      z-index: 1;
    }
    .gfs-countdown-unit {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }
    .gfs-countdown-val {
      background: rgba(0,0,0,0.30);
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(16px,2vw,26px);
      line-height: 1;
      min-width: clamp(40px,4.6vw,56px);
      height: clamp(40px,4.6vw,56px);
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 9px;
      letter-spacing: 1px;
    }
    .gfs-countdown-label {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(9px,0.8vw,11px);
      color: rgba(255,255,255,0.75);
      text-transform: uppercase;
      letter-spacing: 1.5px;
    }
    .gfs-countdown-sep {
      color: rgba(255,255,255,0.60);
      font-weight: 800;
      font-size: clamp(18px,2vw,26px);
      line-height: 1;
      align-self: flex-start;
      margin-top: clamp(10px,1.5vw,18px);
    }
    .gfs-remaining-label {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(11px,0.9vw,13px);
      color: rgba(255,255,255,0.80);
      letter-spacing: 0.5px;
      align-self: flex-end;
      margin-bottom: 4px;
    }

    /* ── Event/Activity info ─────────────────────────────── */
    .gfs-label {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(9px,0.75vw,11px);
      letter-spacing: 2px;
      text-transform: uppercase;
      color: rgba(255,255,255,0.75);
      margin-bottom: 8px;
      position: relative;
      z-index: 1;
    }
    .gfs-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(16px,1.9vw,24px);
      line-height: 1.18;
      letter-spacing: -0.02em;
      color: #fff;
      margin-bottom: clamp(8px,1vw,12px);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      position: relative;
      z-index: 1;
    }
    .gfs-description {
      font-size: clamp(12.5px,1vw,14px);
      color: rgba(255,255,255,0.85);
      line-height: 1.6;
      margin-bottom: clamp(10px,1.4vw,18px);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      position: relative;
      z-index: 1;
    }
    .gfs-meta {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-bottom: clamp(12px,1.6vw,18px);
      position: relative;
      z-index: 1;
    }
    .gfs-meta-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: ${T.fontDisplay};
      font-weight: 600;
      font-size: clamp(12px,1vw,13.5px);
      color: rgba(255,255,255,0.88);
    }
    .gfs-meta-row svg { flex-shrink: 0; opacity: 0.85; }
    .gfs-cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 26px;
      background: rgba(255,255,255,0.95);
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(12px,1vw,14px);
      border-radius: ${T.radiusSm};
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: all 0.22s cubic-bezier(.4,0,.2,1);
      box-shadow: 0 4px 16px rgba(0,0,0,0.18);
      align-self: flex-start;
      white-space: nowrap;
      position: relative;
      z-index: 1;
    }
    .gfs-cta-btn:hover {
      background: #fff;
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.22);
      color: ${T.accentDim};
    }

    /* ── Navigation arrows ──────────────────────────────── */
    .gfs-arrow {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 40px; height: 40px;
      border-radius: 50%;
      background: #fff;
      border: 1.5px solid rgba(0,0,0,0.10);
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      z-index: 10;
      transition: all 0.2s;
      box-shadow: 0 2px 10px rgba(0,0,0,0.08);
      color: ${T.textPrimary};
    }
    .gfs-arrow:hover {
      background: ${T.accent};
      border-color: ${T.accent};
      color: #fff;
      box-shadow: 0 6px 20px ${T.accentGlow};
      transform: translateY(-50%) scale(1.08);
    }
    .gfs-arrow:disabled { opacity: 0.28; pointer-events: none; }
    .gfs-arrow-prev { left: calc(4% - 20px); }
    .gfs-arrow-next { right: calc(4% - 20px); }
    @media (max-width: 860px) {
      .gfs-arrow-prev { left: -12px; }
      .gfs-arrow-next { right: -12px; }
    }
    @media (max-width: 600px) { .gfs-arrow { display: none; } }

    /* ── Dots ───────────────────────────────────────────── */
    .gfs-dots {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      margin-top: clamp(16px,2.5vw,24px);
    }
    .gfs-dot {
      border: none; padding: 0; cursor: pointer;
      border-radius: 100px;
      background: rgba(0,0,0,0.15);
      height: 7px;
      transition: all 0.32s cubic-bezier(.4,0,.2,1);
    }
    .gfs-dot.active {
      background: ${T.accent};
      width: 28px !important;
    }

    /* ── Skeleton ───────────────────────────────────────── */
    .gfs-skeleton-slide {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 320px;
      max-width: 1020px;
      width: 92%;
      margin: 0 auto;
      border-radius: ${T.radiusLg};
      overflow: hidden;
      border: 1px solid rgba(0,0,0,0.07);
    }
    @media (max-width: 768px) {
      .gfs-skeleton-slide { grid-template-columns: 1fr; width: 100%; max-width: 100%; }
    }

    /* ── Mobile header overrides ─────────────────────────── */
    @media (max-width: 860px) {
      .gfs-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 12px !important;
      }
      .gfs-header h2 { font-size: clamp(18px,3vw,28px) !important; }
    }
    @media (max-width: 640px) {
      .gfs-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: clamp(16px,3.5vw,24px) !important;
      }
      .gfs-header h2 { font-size: clamp(16px,5vw,22px) !important; white-space: normal !important; line-height: 1.2 !important; }
      .gfs-header .gw-btn-ghost { padding: 9px 12px !important; font-size: 12px !important; min-height: 38px !important; white-space: nowrap !important; }
    }
  `}</style>
);

// ─── Countdown Hook ───────────────────────────────────────────────────

function useCountdown(targetDate) {
  const calcTime = useCallback(() => {
    if (!targetDate) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    const diff = new Date(targetDate).getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    const days    = Math.floor(diff / 86400000);
    const hours   = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { days, hours, minutes, seconds, expired: false };
  }, [targetDate]);

  const [time, setTime] = useState(calcTime);

  useEffect(() => {
    const id = setInterval(() => setTime(calcTime()), 1000);
    return () => clearInterval(id);
  }, [calcTime]);

  return time;
}

function pad(n) { return String(n).padStart(2, "0"); }

function fmtEventDate(d) {
  if (!d) return "TBA";
  try {
    return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  } catch { return d; }
}

// ─── Countdown Display ────────────────────────────────────────────────

function CountdownTimer({ targetDate, startDate, endDate }) {
  const { days, hours, minutes, seconds, expired } = useCountdown(targetDate);

  if (expired) {
    return (
      <div className="gfs-countdown">
        <div style={{ display: "flex", alignItems: "center", gap: "inherit" }}>
          <div className="gfs-countdown-unit">
            <span className="gfs-countdown-val">{fmtEventDate(startDate ?? targetDate)}</span>
            <span className="gfs-countdown-label">Start Date</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "inherit" }}>
          <span className="gfs-countdown-sep">–</span>
          <div className="gfs-countdown-unit">
            <span className="gfs-countdown-val">{fmtEventDate(endDate)}</span>
            <span className="gfs-countdown-label">End Date</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gfs-countdown">
      {[
        { val: pad(days),    label: "Days" },
        { val: pad(hours),   label: "Hr",  sep: true },
        { val: pad(minutes), label: "Min", sep: true },
        { val: pad(seconds), label: "Sec", sep: true },
      ].map(({ val, label, sep }, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: "inherit" }}>
          {sep && <span className="gfs-countdown-sep">:</span>}
          <div className="gfs-countdown-unit">
            <span className="gfs-countdown-val">{val}</span>
            <span className="gfs-countdown-label">{label}</span>
          </div>
        </div>
      ))}
      <span className="gfs-remaining-label">Remaining</span>
    </div>
  );
}

// ─── Full-Width Slide (shared by Events & Activities) ─────────────────

function FullSlide({ imageUrl, imagePlaceholder, label, title, description, date, endDate, location, ctaLink, ctaLabel = "View Details" }) {
  const fmt = (d) => {
    if (!d) return null;
    try {
      return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    } catch { return d; }
  };

  return (
    <div className="gfs-slide">
      {/* ── Left: Image ── */}
      <div className="gfs-img-side">
        {imageUrl ? (
          <img src={imageUrl} alt={title} loading="lazy" />
        ) : (
          <div className="gfs-img-placeholder">
            {imagePlaceholder || (
              <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                <rect x="12" y="12" width="56" height="56" rx="12" stroke="#f39c12" strokeWidth="2" fill="none" />
                <path d="M28 40h24M40 28v24" stroke="#27ae60" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            )}
          </div>
        )}
      </div>

      {/* ── Right: Content ── */}
      <div className="gfs-content-side">
        {label && <div className="gfs-label">{label}</div>}

        {/* Countdown — only meaningful when we have a date */}
        <CountdownTimer targetDate={date} startDate={date} endDate={endDate} />

        <h3 className="gfs-title">{title}</h3>

        {description && (
          <p className="gfs-description">{truncateHtml(description, 160)}</p>
        )}

        <div className="gfs-meta">
          {date && (
            <div className="gfs-meta-row">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="2" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none" />
                <path d="M1 5.5h12M4.5 1v2M9.5 1v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              {fmt(date)}
            </div>
          )}
          {location && (
            <div className="gfs-meta-row">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1.5C4.79 1.5 3 3.29 3 5.5c0 3.25 4 7 4 7s4-3.75 4-7c0-2.21-1.79-4-4-4z" stroke="currentColor" strokeWidth="1.5" fill="none" />
                <circle cx="7" cy="5.5" r="1.5" stroke="currentColor" strokeWidth="1.3" fill="none" />
              </svg>
              {location}
            </div>
          )}
        </div>

        {ctaLink && (
          <Link to={ctaLink} className="gfs-cta-btn">
            {ctaLabel}
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M2 6.5h9M6.5 2l4.5 4.5L6.5 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        )}
      </div>
    </div>
  );
}

// ─── Full-Width Slider Skeleton ───────────────────────────────────────

function FullSliderSkeleton() {
  return (
    <div className="gfs-skeleton-slide">
      <div className="gw-skeleton" style={{ minHeight: 280 }} />
      <div style={{ padding: "clamp(28px,3.5vw,48px) clamp(24px,3vw,44px)", display: "flex", flexDirection: "column", gap: 14, background: "rgba(243,156,18,0.04)" }}>
        <div className="gw-skeleton" style={{ width: "40%", height: 11, borderRadius: 6 }} />
        <div style={{ display: "flex", gap: 8 }}>
          {[1,2,3,4].map(i => <div key={i} className="gw-skeleton" style={{ width: 60, height: 60, borderRadius: 10 }} />)}
        </div>
        <div className="gw-skeleton" style={{ width: "80%", height: 22, borderRadius: 7 }} />
        <div className="gw-skeleton" style={{ width: "95%", height: 13, borderRadius: 6 }} />
        <div className="gw-skeleton" style={{ width: "70%", height: 13, borderRadius: 6 }} />
        <div className="gw-skeleton" style={{ width: "50%", height: 13, borderRadius: 6 }} />
        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
          <div className="gw-skeleton" style={{ width: 140, height: 16, borderRadius: 6 }} />
        </div>
      </div>
    </div>
  );
}

// ─── Generic Full-Width Slider Component ─────────────────────────────

function FullWidthSlider({ items, loading, error, emptyMsg, errorMsg, renderSlide }) {
  const [active, setActive] = useState(0);
  const trackRef  = useRef(null);
  const autoRef   = useRef(null);
  const dragRef   = useRef({ active: false, startX: 0, startActive: 0 });
  const total     = items.length;

  const goTo = useCallback((idx) => {
    setActive((idx + total) % total);
  }, [total]);

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  const resetAuto = useCallback(() => {
    clearInterval(autoRef.current);
    if (total > 1) autoRef.current = setInterval(next, 6000);
  }, [total, next]);

  useEffect(() => {
    resetAuto();
    return () => clearInterval(autoRef.current);
  }, [resetAuto]);

  // Keep active in range when items change
  useEffect(() => {
    if (total > 0) setActive((a) => Math.min(a, total - 1));
  }, [total]);

  const onPointerDown = (e) => {
    dragRef.current = { active: true, startX: e.clientX, startActive: active };
    if (trackRef.current) trackRef.current.style.transition = "none";
    clearInterval(autoRef.current);
  };
  const onPointerUp = (e) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (trackRef.current) trackRef.current.style.transition = "";
    const delta = dragRef.current.startX - e.clientX;
    if (Math.abs(delta) > 50) goTo(dragRef.current.startActive + (delta > 0 ? 1 : -1));
    resetAuto();
  };

  if (loading) {
    return <FullSliderSkeleton />;
  }

  if (items.length === 0) {
    return (
      <div style={{ padding: "48px 16px", textAlign: "center", color: T.textSec, fontSize: "clamp(13px,1.1vw,14px)" }}>
        {error ? errorMsg : emptyMsg}
      </div>
    );
  }

  return (
    <div className="gfs-outer">
      {total > 1 && (
        <button className="gfs-arrow gfs-arrow-prev" onClick={() => { prev(); resetAuto(); }} aria-label="Previous">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      <div className="gfs-track-wrap">
        <div
          ref={trackRef}
          className="gfs-track"
          style={{ transform: `translateX(-${active * 100}%)` }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          {items.map((item, i) => (
            <div key={item.id ?? i} style={{ flex: "0 0 100%", width: "100%" }}>
              {renderSlide(item)}
            </div>
          ))}
        </div>
      </div>

      {total > 1 && (
        <button className="gfs-arrow gfs-arrow-next" onClick={() => { next(); resetAuto(); }} aria-label="Next">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      {total > 1 && (
        <div className="gfs-dots">
          {items.map((_, i) => (
            <button
              key={i}
              className={`gfs-dot${i === active ? " active" : ""}`}
              style={{ width: i === active ? 28 : 7 }}
              onClick={() => { goTo(i); resetAuto(); }}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Events Section ───────────────────────────────────────────────────

function Events() {
  const ref = useReveal();

  // Homepage slider must only ever show events flagged event_onhomepage = 1.
  // That filtering is applied server-side (Event::scopeHomepage, toggled via
  // the `homepage` query param in EventController::index) — not client-side —
  // so events with event_onhomepage = 0 are never fetched in the first place.
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setEventsLoading(true);
      setEventsError(false);
      try {
        const res = await fetch(
          `${API_BASE}/public/events?homepage=1&per_page=12&sort_field=event_date&sort_order=desc`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const items = Array.isArray(json.data) ? json.data : [];

        if (!cancelled) {
          setEvents(
            items.map((e) => ({
              id: e.event_id,
              name: e.event_title ?? "",
              description: e.event_detail ?? "",
              date: e.event_date ?? null,
              endDate: e.event_end_date ?? null,
              location: e.event_location ?? null,
              // Appended by Event::getImageUrlAttribute() — null when the
              // event has no uploaded image, so the slide falls back to
              // the placeholder SVG.
              imageUrl: e.image_url ?? null,
            }))
          );
        }
      } catch {
        if (!cancelled) setEventsError(true);
      } finally {
        if (!cancelled) setEventsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  return (
    <section
      id="events"
      style={{
        padding: "clamp(40px,4.5vw,64px) 0",
        background: T.bgDeep,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <FullSliderStyles />
      <div className="gw-container">
        <div className="gfs-header gw-reveal" ref={ref}>
          <div style={{ flex: 1 }}>
            <h2
              style={{
                fontFamily: T.fontDisplay,
                fontWeight: 600,
                fontSize: "clamp(22px,3vw,35px)",
                lineHeight: 1.1,
                letterSpacing: "-0.025em",
                color: T.textPrimary,
                margin: 0,
              }}
            >
              {/* Upcoming{" "} */}
              <span style={{ background: "linear-gradient(135deg, #f39c12, #27ae60)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Events
              </span>
            </h2>
          </div>
          <div style={{ flexShrink: 0 }}>
            <Link to="/events" className="gw-btn-ghost gw-projects-header-btn">
              View All Events ↗
            </Link>
          </div>
        </div>

        <FullWidthSlider
          items={events}
          loading={eventsLoading}
          error={eventsError}
          emptyMsg="No upcoming events to display right now."
          errorMsg="Unable to load events right now. Please try again later."
          renderSlide={(event) => {
            const isOngoing = event.date && new Date(event.date).getTime() <= Date.now();
            return (
              <FullSlide
                key={event.id}
                label={isOngoing ? undefined : "Upcoming Event"}
                imageUrl={event.imageUrl}
                title={event.name}
                description={event.description}
                date={event.date}
                endDate={event.endDate}
                location={event.location}
                ctaLink={`/events/${event.id}`}
                ctaLabel="View Event Details"
              />
            );
          }}
        />
      </div>
    </section>
  );
}
// ─── Events Section ───────────────────────────────────────────────────

// ─── Donation CTA (with gradient) ─────────────────────────────────────

function DonationCTA() {
  const ref = useReveal();
  return (
    <section
      style={{
        padding: "clamp(40px,4.5vw,64px) 0",
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
        borderBottom: `1px solid ${T.border}`,
      }}
    >
      <div className="gw-container">
        <div
          className="gw-reveal"
          ref={ref}
          style={{
            background: "linear-gradient(135deg, #f39c12 0%, #27ae60 50%, #3498db 100%)",
            borderRadius: T.radiusLg,
            padding: "clamp(36px,5vw,60px)",
            textAlign: "center",
            color: "#fff",
            boxShadow: "0 8px 32px rgba(243,156,18,0.25)",
          }}
        >
          <h2
            style={{
              fontFamily: T.fontDisplay,
              fontWeight: 700,
              fontSize: "clamp(24px,3.5vw,42px)",
              letterSpacing: "-0.02em",
              marginBottom: 16,
            }}
          >
            Support Our Mission
          </h2>
          <p
            style={{
              fontSize: "clamp(14px,1.2vw,16px)",
              opacity: 0.9,
              maxWidth: 600,
              margin: "0 auto 28px",
              lineHeight: 1.7,
            }}
          >
            Your donations help fund scholarships, research, and community
            initiatives that empower the next generation of biotechnologists.
          </p>
          <div
            className="donation-cta-buttons"
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              flexWrap: "wrap", // default – wraps on large screens if needed
            }}
          >
            <Link to="/donations" className="gw-btn-secondary" style={{ background: "#fff", color: T.greenDim }}>
              Donate Now
            </Link>
            <Link
              to="/member/register"
              className="gw-btn-ghost"
              style={{
                background: "rgba(255,255,255,0.15)",
                borderColor: "rgba(255,255,255,0.3)",
                color: "#fff",
              }}
            >
              Become a Member
            </Link>
          </div>
        </div>
      </div>
      {/* Inline CSS to target small devices only */}
      <style>{`
        @media (max-width: 600px) {
          .donation-cta-buttons {
            flex-wrap: nowrap !important;
          }
        }
      `}</style>
    </section>
  );
}

// ─── Messages Slider Styles (gp-svc-* classes used by LeadershipMessages) ────

const MessagesSliderStyles = () => (
  <style>{`
    .gp-svc-outer {
      position: relative;
      padding: 0;
    }
    .gp-svc-track-wrap { overflow: hidden; border-radius: 4px; }
    .gp-svc-track {
      display: flex;
      transition: transform 0.48s cubic-bezier(.4,0,.2,1);
      will-change: transform;
      user-select: none;
      -webkit-user-select: none;
    }
    .gp-svc-page {
      flex: 0 0 100%;
      width: 100%;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      box-sizing: border-box;
    }
    @media (max-width: 768px) {
      .gp-svc-page { grid-template-columns: 1fr; }
    }
    .gp-svc-arrow {
      width: 40px; height: 40px;
      border-radius: 50%;
      background: #fff;
      border: 1.5px solid rgba(0,0,0,0.10);
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 2px 10px rgba(0,0,0,0.06);
      color: ${T.textPrimary};
    }
    .gp-svc-arrow:hover {
      background: ${T.accent};
      border-color: ${T.accent};
      color: #fff;
      box-shadow: 0 6px 20px ${T.accentGlow};
    }
    .gp-svc-arrow:disabled { opacity: 0.30; pointer-events: none; }
    .gp-svc-dots {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      margin-top: clamp(18px,2.5vw,28px);
    }
    .gp-svc-dot {
      border: none; padding: 0; cursor: pointer;
      border-radius: 100px;
      background: rgba(0,0,0,0.15);
      height: 7px;
      transition: all 0.32s cubic-bezier(.4,0,.2,1);
    }
    .gp-svc-dot.active {
      background: ${T.accent};
      width: 28px !important;
    }
  `}</style>
);

// ─── Leadership Messages Slider ────────────────────────────────

function LeadershipMessages() {
  const ref = useReveal();

  // Fallback messages — shown while the API loads or if it fails.
  const FALLBACK_MESSAGES = [
    {
      id: 1,
      name: "Mohammad Fayek Uzzaman",
      faculty: "Administration",
      institute: "Khulna University",
      message: "It gives me immense pleasure to know that Biotechnology and Genetic Engineering (BGE) Discipline of Khulna University is going to arrange its reunion for the first time and form KUBAA on this festive moment.",
      image_url: null,
    },
    {
      id: 2,
      name: "Prof. Dr. Morsaline Billah",
      faculty: "BGE",
      institute: "Khulna University",
      message: "It is my deepest pleasure, utmost joy and absolute pride to write some words on the eve of such auspicious occasion. Our graduates are conquering the whole world.",
      image_url: null,
    },
    {
      id: 3,
      name: "Professor Md. Raihan Ali, PhD",
      faculty: "BGE",
      institute: "Khulna University",
      message: "I am very much delighted to know that KUBAA is going to organize First Reunion-2018. It is a need of the time to have a strong and active alumni association.",
      image_url: null,
    },
  ];

  const [messages, setMessages] = useState(FALLBACK_MESSAGES);
  const [apiLoading, setApiLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await messageApi.getPublic({
          per_page: 10,
          sort_field: "created_at",
          sort_order: "desc",
        });
        const list = res?.data?.data ?? res?.data ?? [];

        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setMessages(
            list.map((m) => ({
              id: m.id,
              name: m.name,
              faculty: m.faculty,
              institute: m.institute,
              message: m.message,
              image_url: m.image_url ?? null,
            }))
          );
        }
      } catch {
        // Keep fallback messages — the section must never break.
      } finally {
        if (!cancelled) setApiLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const MSG_PER_SLIDE = 2;

  // Build pages: each page holds up to MSG_PER_SLIDE messages
  const msgPages = [];
  for (let i = 0; i < messages.length; i += MSG_PER_SLIDE) {
    msgPages.push(messages.slice(i, i + MSG_PER_SLIDE));
  }
  const totalPages = Math.max(1, msgPages.length);

  const [active, setActive] = useState(0);
  const timerRef = useRef(null);
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startPage: 0 });

  const goTo = useCallback(
    (idx) => {
      setActive((idx + totalPages) % totalPages);
    },
    [totalPages]
  );

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  const resetAuto = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 6000);
  }, [next]);

  useEffect(() => {
    resetAuto();
    return () => clearInterval(timerRef.current);
  }, [resetAuto]);

  // Pause auto on hover
  const pauseAuto = useCallback(() => clearInterval(timerRef.current), []);
  const resumeAuto = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 6000);
  }, [next]);

  // Touch drag
  const onPointerDown = (e) => {
    dragRef.current = { active: true, startX: e.clientX, startPage: active };
    if (trackRef.current) trackRef.current.style.transition = "none";
    pauseAuto();
  };
  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const delta = dragRef.current.startX - e.clientX;
    if (Math.abs(delta) > 20) {
      // allow drag
    }
  };
  const onPointerUp = (e) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (trackRef.current) trackRef.current.style.transition = "";
    const delta = dragRef.current.startX - e.clientX;
    if (Math.abs(delta) > 50) {
      if (delta > 0) next();
      else prev();
    }
    resumeAuto();
  };

  // Helper: get initials
  const getInitials = (name) => {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <section
      id="leadership-messages"
      style={{
        padding: "clamp(40px,4.5vw,64px) 0",
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
        borderBottom: `1px solid ${T.border}`,
      }}
    >
      <MessagesSliderStyles />
      <div className="gw-container">
        <div className="gw-reveal" ref={ref}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "clamp(16px,3vw,48px)",
              marginBottom: "clamp(28px,3.5vw,40px)",
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: 8,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: 22,
                    height: 2,
                    background: T.accent,
                    borderRadius: 2,
                  }}
                />
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: "1.2px",
                    textTransform: "uppercase",
                    color: T.accentDim,
                  }}
                >
                  From Our Leaders
                </span>
              </div>
              <h2
                style={{
                  fontFamily: T.fontDisplay,
                  fontWeight: 700,
                  fontSize: "clamp(22px,3vw,35px)",
                  lineHeight: 1.1,
                  letterSpacing: "-0.025em",
                  color: T.textPrimary,
                  margin: 0,
                }}
              >
                Messages from <span style={{ color: T.accentDim }}>KUBAA Leadership</span>
              </h2>
            </div>
            <div style={{ flexShrink: 0, display: "flex", gap: 8 }}>
              <button
                onClick={prev}
                className="gp-svc-arrow gp-svc-arrow-prev"
                style={{ position: "static", transform: "none", width: 40, height: 40 }}
                aria-label="Previous message"
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                onClick={next}
                className="gp-svc-arrow gp-svc-arrow-next"
                style={{ position: "static", transform: "none", width: 40, height: 40 }}
                aria-label="Next message"
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Slider track */}
          <div
            className="gp-svc-outer"
            style={{ padding: 0 }}
            onMouseEnter={pauseAuto}
            onMouseLeave={resumeAuto}
          >
            <div className="gp-svc-track-wrap">
              <div
                ref={trackRef}
                className="gp-svc-track"
                style={{ transform: `translateX(-${active * 100}%)` }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
              >
                {msgPages.map((pageItems, pi) => (
                  <div key={pi} className="gp-svc-page">
                    {pageItems.map((msg) => (
                      <div
                        key={msg.id}
                        style={{
                          background: "#fff",
                          border: `1px solid ${T.border}`,
                          borderRadius: T.radiusLg,
                          padding: "clamp(20px,2.5vw,28px)",
                          display: "flex",
                          gap: "clamp(16px,2vw,28px)",
                          alignItems: "flex-start",
                          boxShadow: "0 2px 14px rgba(0,0,0,0.04)",
                        }}
                      >
                        <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", minWidth: "clamp(80px,8vw,110px)" }}>
                          {/* Avatar: photo if available, else initials */}
                          <div
                            style={{
                              width: "clamp(72px, 7vw, 96px)",
                              height: "clamp(72px, 7vw, 96px)",
                              borderRadius: "50%",
                              border: `3px solid ${T.accent}`,
                              overflow: "hidden",
                              background: msg.image_url ? "transparent" : "linear-gradient(135deg, rgba(243,156,18,0.12) 0%, rgba(243,156,18,0.22) 100%)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "clamp(20px,2.5vw,30px)",
                              fontWeight: 700,
                              color: T.accentDim,
                              marginBottom: 10,
                              userSelect: "none",
                              flexShrink: 0,
                              boxShadow: "0 4px 14px rgba(243,156,18,0.18)",
                            }}
                          >
                            {msg.image_url ? (
                              <img
                                src={msg.image_url}
                                alt={msg.name}
                                loading="lazy"
                                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                              />
                            ) : (
                              getInitials(msg.name)
                            )}
                          </div>
                          <h4
                            style={{
                              fontFamily: T.fontDisplay,
                              fontWeight: 700,
                              fontSize: "clamp(12px,1.1vw,15px)",
                              color: T.textPrimary,
                              margin: 0,
                              lineHeight: 1.3,
                            }}
                          >
                            {msg.name}
                          </h4>
                          {msg.faculty && (
                            <p
                              style={{
                                fontSize: "clamp(10px,0.85vw,12px)",
                                color: T.accentDim,
                                marginTop: 3,
                                lineHeight: 1.35,
                                fontWeight: 600,
                              }}
                            >
                              {msg.faculty}
                            </p>
                          )}
                          {msg.institute && (
                            <p
                              style={{
                                fontSize: "clamp(10px,0.85vw,12px)",
                                color: T.textMuted,
                                marginTop: 2,
                                lineHeight: 1.35,
                              }}
                            >
                              {msg.institute}
                            </p>
                          )}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p
                            style={{
                              fontSize: "clamp(12px,1vw,14px)",
                              color: T.textSec,
                              lineHeight: 1.7,
                              margin: 0,
                              display: "-webkit-box",
                              WebkitLineClamp: 6,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {msg.message}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Dots */}
            {totalPages > 1 && (
              <div
                className="gp-svc-dots"
                style={{ display: "flex !important", marginTop: "clamp(18px,2.5vw,28px)" }}
              >
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    className={`gp-svc-dot${i === active ? " active" : ""}`}
                    style={{ width: i === active ? 28 : 7 }}
                    onClick={() => { goTo(i); resetAuto(); }}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>
            )}

            {/* View All Messages CTA */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: "clamp(24px,3vw,36px)",
              }}
            >
              <Link
                to="/messages"
                className="gw-btn-ghost"
                style={{
                  padding: "12px 28px",
                  fontSize: "14px",
                  fontWeight: 700,
                  borderColor: T.borderMid,
                  gap: 8,
                }}
              >
                View All Messages
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 7h10M7 2l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── News & Announcements ─────────────────────────────────────────────

function NewsSection() {
  const ref = useReveal();

  // Fallback items — used until the API responds, and as a safety net if
  // the News module returns no data or the request fails.
  const FALLBACK_NEWS = [
    {
      id: 1,
      slug: null,
      title: "KUBAA Newsletter April 2026",
      description: "Latest updates and events from the association.",
      image_url: null,
      created_at: "2026-04-01",
    },
    {
      id: 2,
      slug: null,
      title: "Scholarship Application Call",
      description: "Apply for the KUBAA Merit Scholarship 2026.",
      image_url: null,
      created_at: "2026-03-15",
    },
    {
      id: 3,
      slug: null,
      title: "Annual Reunion 2025 – Save the Date",
      description: "Join us on December 20, 2025 for the grand reunion.",
      image_url: null,
      created_at: "2025-12-01",
    },
  ];

  const [newsItems, setNewsItems] = useState(FALLBACK_NEWS);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await getPublicNews({
          per_page: 3,
          sort_field: "created_at",
          sort_order: "desc",
        });
        const list = res?.data ?? res ?? [];

        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setNewsItems(
            list.slice(0, 3).map((n) => ({
              id: n.id,
              slug: n.slug,
              title: n.title,
              description: stripHtmlTags(n.description),
              image_url: n.image_url,
              created_at: n.created_at,
            }))
          );
        }
      } catch {
        // Keep the fallback items — the section must never break.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const fmt = (d) => {
    try {
      return new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "";
    }
  };

  return (
    <section
      style={{
        padding: "clamp(40px,4.5vw,64px) 0",
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="gw-container">
        <div
          className="gw-news-grid gw-reveal"
          ref={ref}
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "clamp(16px,2.5vw,24px)",
            alignItems: "stretch",
          }}
        >
          <div
            style={{
              background: "#fff",
              border: `1px solid ${T.border}`,
              borderRadius: T.radiusLg,
              overflow: "hidden",
              boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{
                padding: "20px 20px 14px",
                borderBottom: `1px solid ${T.border}`,
              }}
            >
              <span
                style={{
                  fontFamily: T.fontDisplay,
                  fontWeight: 800,
                  fontSize: 13,
                  color: T.textPrimary,
                  letterSpacing: "1.2px",
                  textTransform: "uppercase",
                }}
              >
                News & Announcements
              </span>
            </div>
            {newsItems.map((n, i) => (
              <Link
                key={n.id}
                to={`/news/${n.slug || n.id}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "14px 20px",
                  borderBottom: i < newsItems.length - 1 ? `1px solid ${T.border}` : "none",
                  textDecoration: "none",
                  color: "inherit",
                  transition: "background 0.2s",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = T.bg)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div
                  style={{
                    width: 60,
                    height: 48,
                    borderRadius: 8,
                    overflow: "hidden",
                    flexShrink: 0,
                    background: T.surfaceHigh,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 18,
                  }}
                >
                  {n.image_url ? (
                    <img
                      src={n.image_url}
                      alt={n.title}
                      loading="lazy"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    "📰"
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: T.fontDisplay,
                      fontWeight: 700,
                      fontSize: 13,
                      color: T.textPrimary,
                      lineHeight: 1.38,
                      marginBottom: 4,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {n.title}
                  </div>
                  <div style={{ fontSize: 11, color: T.textMuted }}>{fmt(n.created_at)}</div>
                </div>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: "rgba(243,156,18,0.10)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    color: T.accentDim,
                    transition: "background 0.22s, transform 0.22s",
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6h8M6 2l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>

          <div
            style={{
              background: "linear-gradient(135deg, #f39c12 0%, #27ae60 50%, #3498db 100%)",
              borderRadius: T.radiusLg,
              padding: "clamp(24px,3vw,36px)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 8px 28px rgba(243,156,18,0.25)",
              position: "relative",
              overflow: "hidden",
              minHeight: 240,
            }}
          >
            <div
              style={{
                position: "absolute",
                right: -40,
                bottom: -40,
                height: 180,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: -30,
                right: 20,
                width: 120,
                height: 120,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <div style={{ position: "relative", zIndex: 1 }}>
              <h2
                style={{
                  fontFamily: T.fontDisplay,
                  fontWeight: 800,
                  fontSize: "clamp(20px,2.5vw,28px)",
                  color: "#fff",
                  lineHeight: 1.18,
                  letterSpacing: "-0.025em",
                }}
              >
                Stay Connected with KUBAA
              </h2>
              <p
                style={{
                  fontSize: 13.5,
                  color: "rgba(255,255,255,0.8)",
                  lineHeight: 1.65,
                  marginTop: 10,
                }}
              >
                Subscribe to our newsletter and never miss an update.
              </p>
            </div>
            <Link
              to="/contact"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 22px",
                background: "rgba(255,255,255,0.95)",
                color: T.accentDim,
                fontFamily: T.fontDisplay,
                fontWeight: 700,
                fontSize: 13,
                borderRadius: T.radiusSm,
                textDecoration: "none",
                marginTop: "clamp(20px,3vw,32px)",
                transition: "all 0.22s",
                boxShadow: "0 4px 14px rgba(0,0,0,0.15)",
                position: "relative",
                zIndex: 1,
                alignSelf: "flex-start",
              }}
            >
              Contact Us
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 7h10M7 2l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Lifetime Members Section ─────────────────────────────────────────

/** Reuse normalizeMember-compatible shape from the public API response */
function normalizePublicMember(raw, idx) {
  // API shape from MemberController::formatPublicMember:
  //   id, name, batch, degree, member_type, designation, organization,
  //   location, photo (Storage URL), membership_status
  return {
    id:           raw.id ?? raw.member_id ?? idx,
    name:         raw.name ?? raw.member_name ?? "KUBAA Member",
    // The public endpoint returns the key "photo" (not photo_url / image_url)
    photo:        raw.photo ?? raw.photo_url ?? raw.image_url ?? null,
    // designation = professionval1, organization = professionval2
    designation:  raw.designation ?? null,
    organization: raw.organization ?? null,
    batch:        raw.batch ?? raw.member_batch ?? null,
    degree:       raw.degree ?? raw.member_degree ?? null,
    member_type:  raw.member_type ?? null,
    membership_status: raw.membership_status ?? null,
  };
}

function getInitialsLM(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const LM_PALETTE = [
  { bg: "#fdf0e3", fg: "#b45f06" },
  { bg: "#e8f5ee", fg: "#1f8a4c" },
  { bg: "#e7f1fb", fg: "#1d6fa5" },
  { bg: "#f4ecf9", fg: "#7c3aed" },
  { bg: "#fdeceb", fg: "#b3261e" },
  { bg: "#eef4f0", fg: "#475a52" },
];
function lmPalette(name) {
  let h = 0;
  for (let i = 0; i < (name || "?").length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return LM_PALETTE[Math.abs(h) % LM_PALETTE.length];
}

const LifetimeMembersStyles = () => (
  <style>{`
    /* ── Section wrapper ─────────────────────────────────── */
    .lm-section {
      padding: clamp(40px,4.5vw,64px) 0;
      background: ${T.bgDeep};
      border-top: 1px solid ${T.border};
    }

    /* ── Slider outer ────────────────────────────────────── */
    .lm-outer {
      position: relative;
    }
    .lm-track-wrap {
      overflow: hidden;
      border-radius: 4px;
    }
    .lm-track {
      display: flex;
      transition: transform 0.48s cubic-bezier(.4,0,.2,1);
      will-change: transform;
      user-select: none;
      -webkit-user-select: none;
    }

    /* ── Slide page (holds N cards) ──────────────────────── */
    .lm-page {
      flex: 0 0 100%;
      width: 100%;
      display: grid;
      gap: clamp(12px,1.8vw,20px);
      box-sizing: border-box;
      /* Desktop: 5 cards */
      grid-template-columns: repeat(5, 1fr);
    }
    @media (max-width: 1180px) {
      /* Large tablet: 3 cards */
      .lm-page { grid-template-columns: repeat(3, 1fr); }
    }
    @media (max-width: 768px) {
      /* Tablet: 2 cards */
      .lm-page { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 480px) {
      /* Mobile: 1 card */
      .lm-page { grid-template-columns: 1fr; }
    }

    /* ── Member card ─────────────────────────────────────── */
    .lm-card {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(16px,2vw,24px) clamp(12px,1.5vw,20px);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 0;
      box-shadow: 0 2px 12px rgba(0,0,0,0.04);
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s;
      overflow: hidden;
      position: relative;
    }
    .lm-card::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 3px;
      background: linear-gradient(90deg, #f39c12, #27ae60, #3498db);
      opacity: 0;
      transition: opacity 0.28s;
    }
    .lm-card:hover {
      border-color: rgba(243,156,18,0.30);
      transform: translateY(-4px);
      box-shadow: 0 16px 36px rgba(0,0,0,0.09);
    }
    .lm-card:hover::before { opacity: 1; }

    /* ── Avatar ──────────────────────────────────────────── */
    .lm-avatar {
      width: clamp(64px,7vw,88px);
      height: clamp(64px,7vw,88px);
      border-radius: 50%;
      border: 3px solid ${T.accent};
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(18px,2.5vw,28px);
      margin-bottom: clamp(10px,1.4vw,14px);
      box-shadow: 0 4px 14px rgba(243,156,18,0.18);
      flex-shrink: 0;
    }
    .lm-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* ── Badge ───────────────────────────────────────────── */
    .lm-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: linear-gradient(135deg, rgba(243,156,18,0.12), rgba(243,156,18,0.06));
      border: 1px solid rgba(243,156,18,0.25);
      border-radius: 100px;
      padding: 3px 10px;
      font-family: ${T.fontDisplay};
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      color: ${T.accentDim};
      margin-bottom: 10px;
    }

    /* ── Name ────────────────────────────────────────────── */
    .lm-name {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(12.5px,1.1vw,15px);
      color: ${T.textPrimary};
      line-height: 1.3;
      margin-bottom: 5px;
    }

    /* ── Designation ─────────────────────────────────────── */
    .lm-designation {
      font-size: clamp(10.5px,0.9vw,12.5px);
      color: ${T.accentDim};
      font-weight: 600;
      line-height: 1.35;
      margin-bottom: 3px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* ── Organization ────────────────────────────────────── */
    .lm-org {
      font-size: clamp(10px,0.85vw,12px);
      color: ${T.textMuted};
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* ── Skeleton card ───────────────────────────────────── */
    .lm-skel-card {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(16px,2vw,24px) clamp(12px,1.5vw,20px);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: hidden;
    }
    .lm-skel-avatar {
      width: clamp(64px,7vw,88px);
      height: clamp(64px,7vw,88px);
      border-radius: 50%;
    }
    .lm-skel-line { height: 12px; border-radius: 6px; }

    /* ── Navigation arrows ───────────────────────────────── */
    .lm-arrow {
      display: none;
    }
    .lm-arrow:hover {
      background: ${T.accent};
      border-color: ${T.accent};
      color: #fff;
      box-shadow: 0 6px 20px ${T.accentGlow};
    }
    .lm-arrow:disabled { opacity: 0.30; pointer-events: none; }

    /* ── Dots ────────────────────────────────────────────── */
    .lm-dots {
      display: none;
    }
    .lm-dot {
      border: none; padding: 0; cursor: pointer;
      border-radius: 100px;
      background: rgba(0,0,0,0.15);
      height: 7px;
      transition: all 0.32s cubic-bezier(.4,0,.2,1);
    }
    .lm-dot.active {
      background: ${T.accent};
      width: 28px !important;
    }

    /* ── Section header responsive ───────────────────────── */
    @media (max-width: 860px) {
      .lm-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 12px !important;
      }
      .lm-header h2 { font-size: clamp(18px,3vw,28px) !important; }
    }
    @media (max-width: 640px) {
      .lm-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: clamp(16px,3.5vw,24px) !important;
      }
      .lm-header h2 { font-size: clamp(16px,5vw,22px) !important; white-space: normal !important; line-height: 1.2 !important; }
      .lm-header .gw-btn-ghost { padding: 9px 12px !important; font-size: 12px !important; min-height: 38px !important; white-space: nowrap !important; }
    }
  `}</style>
);

/** How many cards per page at each breakpoint, driven by CSS grid */
function useLmCardsPerPage() {
  const [perPage, setPerPage] = useState(5);
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w <= 480) setPerPage(1);
      else if (w <= 768) setPerPage(2);
      else if (w <= 1180) setPerPage(3);
      else setPerPage(5);
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);
  return perPage;
}

/** Generic silhouette shown whenever a lifetime member has no photo, or their photo URL is missing/broken. */
const LM_DEFAULT_AVATAR_SRC = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#E2E8F0"/>
    <circle cx="50" cy="38" r="18" fill="#94A3B8"/>
    <path d="M50 60c-23 0-40 15-40 38v2h80v-2c0-23-17-38-40-38z" fill="#94A3B8"/>
  </svg>`
);

/** Individual lifetime member card */
function LmCard({ member }) {
  const [errored, setErrored] = useState(false);
  const src = member.photo && !errored ? member.photo : LM_DEFAULT_AVATAR_SRC;
  return (
    <div className="lm-card">
      {/* Avatar */}
      <div className="lm-avatar" style={{ background: "transparent" }}>
        <img src={src} alt={member.name} loading="lazy" onError={() => setErrored(true)} />
      </div>

      {/* Lifetime badge */}
      <div className="lm-badge">
        <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
          <path d="M6 1l1.5 3 3.5.5-2.5 2.5.6 3.5L6 9 2.9 10.5l.6-3.5L1 4.5l3.5-.5z"
            stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none" />
        </svg>
        Lifetime Member
      </div>

      {/* Name */}
      <div className="lm-name">{member.name}</div>

      {/* Designation */}
      {member.designation && (
        <div className="lm-designation">{member.designation}</div>
      )}

      {/* Organization / description */}
      {member.organization && (
        <div className="lm-org">{member.organization}</div>
      )}
    </div>
  );
}

/** Skeleton row of cards while loading */
function LmSkeletons({ count }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="lm-skel-card">
          <div className="gw-skeleton lm-skel-avatar" />
          <div className="gw-skeleton lm-skel-line" style={{ width: "70%" }} />
          <div className="gw-skeleton lm-skel-line" style={{ width: "50%" }} />
          <div className="gw-skeleton lm-skel-line" style={{ width: "40%" }} />
        </div>
      ))}
    </>
  );
}

/** The full Lifetime Members section */
function LifetimeMembersSection() {
  const ref = useReveal();
  const perPage = useLmCardsPerPage();

  const [members, setMembers] = useState([]);
  const [apiLoading, setApiLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // Fetch only lifetime members (member_type=100) from the public endpoint.
        // The backend MemberController::indexPublic should support ?member_type=100
        // query param; if not, the full list is returned and we filter client-side —
        // but the param is always sent so the server can optimise when it supports it.
        const res = await fetch(
          `${API_BASE}/public/members?member_type=100&per_page=100`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        // Laravel paginator wraps items in json.data.data; the outer json.data
        // is the paginator object. Fall back gracefully for flat arrays too.
        const raw = Array.isArray(json?.data?.data)
          ? json.data.data
          : Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json)
              ? json
              : [];

        if (!cancelled) {
          // Server already filters to member_type=100, but we filter client-side
          // as a safety net in case an older backend ignores the query param.
          const lifetime = raw.filter(
            (m) =>
              m.member_type === 100 ||
              (m.membership_status ?? "").toLowerCase().includes("lifetime")
          );
          setMembers(lifetime.map(normalizePublicMember));
        }
      } catch {
        // Silent failure — section simply stays empty; rest of home page unaffected.
      } finally {
        if (!cancelled) setApiLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // Build pages based on responsive perPage
  const pages = [];
  for (let i = 0; i < members.length; i += perPage) {
    pages.push(members.slice(i, i + perPage));
  }
  const totalPages = Math.max(1, pages.length);

  const [active, setActive] = useState(0);
  const timerRef = useRef(null);
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startPage: 0 });

  const goTo = useCallback((idx) => {
    setActive((idx + totalPages) % totalPages);
  }, [totalPages]);

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  const resetAuto = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 5000);
  }, [next]);

  useEffect(() => {
    resetAuto();
    return () => clearInterval(timerRef.current);
  }, [resetAuto]);

  // Keep active index in range when perPage or members change
  useEffect(() => {
    setActive((a) => Math.min(a, Math.max(0, totalPages - 1)));
  }, [totalPages]);

  const pauseAuto = useCallback(() => clearInterval(timerRef.current), []);
  const resumeAuto = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 5000);
  }, [next]);

  // Touch / pointer drag
  const onPointerDown = (e) => {
    dragRef.current = { active: true, startX: e.clientX, startPage: active };
    if (trackRef.current) trackRef.current.style.transition = "none";
    pauseAuto();
  };
  const onPointerMove = () => {};
  const onPointerUp = (e) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (trackRef.current) trackRef.current.style.transition = "";
    const delta = dragRef.current.startX - e.clientX;
    if (Math.abs(delta) > 50) goTo(dragRef.current.startPage + (delta > 0 ? 1 : -1));
    resumeAuto();
  };

  // Don't render section at all if API returned nothing (and not loading)
  const showSection = apiLoading || members.length > 0;
  if (!showSection) return null;

  return (
    <section className="lm-section" id="lifetime-members" aria-labelledby="lm-heading">
      <LifetimeMembersStyles />
      <div className="gw-container">
        <div className="gw-reveal" ref={ref}>
          {/* Header */}
          <div
            className="lm-header"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "clamp(16px,3vw,48px)",
              marginBottom: "clamp(28px,3.5vw,40px)",
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <span style={{ display: "inline-block", width: 22, height: 2, background: T.accent, borderRadius: 2 }} />
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "1.2px", textTransform: "uppercase", color: T.accentDim }}>
                  Honoured Members
                </span>
              </div>
              <h2
                id="lm-heading"
                style={{
                  fontFamily: T.fontDisplay,
                  fontWeight: 700,
                  fontSize: "clamp(22px,3vw,35px)",
                  lineHeight: 1.1,
                  letterSpacing: "-0.025em",
                  color: T.textPrimary,
                  margin: 0,
                }}
              >
                Our{" "}
                <span style={{ background: "linear-gradient(135deg, #f39c12, #27ae60)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  Lifetime Members
                </span>
              </h2>
              <p style={{ margin: "8px 0 0", fontSize: "clamp(12.5px,1vw,14px)", color: T.textMuted, lineHeight: 1.6 }}>
                Celebrating the dedicated alumni who have committed to a lifetime of support and connection with KUBAA.
              </p>
            </div>

            {/* Prev / Next arrows in header */}
            {!apiLoading && totalPages > 1 && (
              <div style={{ flexShrink: 0, display: "flex", gap: 8 }}>
                <button
                  onClick={() => { prev(); resetAuto(); }}
                  className="lm-arrow"
                  aria-label="Previous lifetime members"
                >
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                    <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  onClick={() => { next(); resetAuto(); }}
                  className="lm-arrow"
                  aria-label="Next lifetime members"
                >
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                    <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {/* Slider */}
          {apiLoading ? (
            <div className="lm-page">
              <LmSkeletons count={perPage} />
            </div>
          ) : (
            <div
              className="lm-outer"
              onMouseEnter={pauseAuto}
              onMouseLeave={resumeAuto}
            >
              <div className="lm-track-wrap">
                <div
                  ref={trackRef}
                  className="lm-track"
                  style={{ transform: `translateX(-${active * 100}%)` }}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerLeave={onPointerUp}
                >
                  {pages.map((pageItems, pi) => (
                    <div key={pi} className="lm-page">
                      {pageItems.map((m) => (
                        <LmCard key={m.id} member={m} />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Dots */}
              {totalPages > 1 && (
                <div className="lm-dots">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      className={`lm-dot${i === active ? " active" : ""}`}
                      style={{ width: i === active ? 28 : 7 }}
                      onClick={() => { goTo(i); resetAuto(); }}
                      aria-label={`Go to page ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* View All CTA */}
          {!apiLoading && members.length > 0 && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: "clamp(24px,3vw,36px)" }}>
              <Link
                to="/members"
                className="gw-btn-ghost"
                style={{ padding: "12px 28px", fontSize: 14, fontWeight: 700, borderColor: T.borderMid, gap: 8 }}
              >
                View All Members
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 7h10M7 2l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── MAIN EXPORT ──────────────────────────────────────────────────────

export default function KUBAAHome() {
  return (
    <>
      <FontImport />
      <GlobalStyles />
      <main>
        <Hero />
        <About />
        <Events />
        <LifetimeMembersSection />
        <div className="gw-activities-outer">
          <ActivitiesSection />
        </div>
        <DonationCTA />
        <LeadershipMessages />
        <NewsletterSection />
        <NewsSection />
      </main>
    </>
  );
}