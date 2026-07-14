/**
 * Projects.jsx — Displays the list of projects with filtering, sorting, and search capabilities.
 * 
 */

import {
  useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect,
} from "react";

/* ─── Debounce hook ──────────────────────────────────────────────────────── */
function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
import { Link, useSearchParams } from "react-router-dom";
import heroImage from '../assets/images/project-hero.png';

/* ─── API base ───────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens (identical to Home.jsx / v3) ────────────────────────── */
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

/* ─── Year-card colour palette ───────────────────────────────────────────── */
const YEAR_VARIANTS = [
  { gradient: "linear-gradient(145deg, #1a7a42 0%, #0f5c2e 60%, #0a4522 100%)", glow: "rgba(31,138,76,0.35)",  border: "rgba(255,255,255,0.13)", text: "#fff", count: "#a7f3d0" },
  { gradient: "linear-gradient(145deg, #0c8a7a 0%, #076b5e 60%, #04524a 100%)", glow: "rgba(12,138,122,0.35)", border: "rgba(255,255,255,0.13)", text: "#fff", count: "#99f6e4"  },
  { gradient: "linear-gradient(145deg, #0284c7 0%, #0369a1 60%, #024e78 100%)", glow: "rgba(14,165,233,0.35)", border: "rgba(255,255,255,0.13)", text: "#fff", count: "#bae6fd" },
  { gradient: "linear-gradient(145deg, #6d28d9 0%, #5b21b6 60%, #4c1d95 100%)", glow: "rgba(124,58,237,0.35)", border: "rgba(255,255,255,0.13)", text: "#fff", count: "#ddd6fe" },
  { gradient: "linear-gradient(145deg, #b45309 0%, #92400e 60%, #78350f 100%)", glow: "rgba(217,119,6,0.35)",  border: "rgba(255,255,255,0.13)", text: "#fff", count: "#fde68a" },
  { gradient: "linear-gradient(145deg, #be123c 0%, #9f1239 60%, #881337 100%)", glow: "rgba(220,38,38,0.35)",  border: "rgba(255,255,255,0.13)", text: "#fff", count: "#fecdd3" },
];

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function truncateHtml(html, maxLen = 110) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  const t = div.textContent || div.innerText || "";
  return t.length <= maxLen ? t : t.slice(0, maxLen).trim() + "…";
}

function allSectors(p) {
  if (!p.projectsector_id) return [];
  return Array.isArray(p.projectsector_id) ? p.projectsector_id : [];
}

function sectorDisplayNames(p, sectorMap) {
  return allSectors(p).map(id => sectorMap[String(id)] ?? String(id));
}

function statusClass(status) {
  const s = (status ?? "").toLowerCase();
  if (s.includes("ongoing") || s.includes("active") || s.includes("progress")) return "ongoing";
  if (s.includes("complet") || s.includes("done") || s.includes("finish"))      return "completed";
  return "planned";
}

/** Parse comma-separated URL param into a Set<string> */
function paramToSet(raw) {
  if (!raw) return new Set();
  return new Set(raw.split(",").map(v => v.trim()).filter(Boolean));
}

/** Convert a Set to a comma-separated string for URL */
function setToParam(s) {
  return [...s].join(",");
}

/* ─── useFetch hook ──────────────────────────────────────────────────────── */
function useFetch(endpoint, params = "") {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const url = `${API_BASE}${endpoint}${params ? `?${params}` : ""}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) { setError(e.message); }
    finally      { setLoading(false); }
  }, [endpoint, params]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, retry: load };
}

/* ─── useReveal hook ─────────────────────────────────────────────────────── */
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

/* ─── useOutsideClick hook ───────────────────────────────────────────────── */
function useOutsideClick(ref, callback) {
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) callback();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [ref, callback]);
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGE STYLES
   ───────────────────────────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { overflow-x: hidden; scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
    body { overflow-x: hidden; font-family: ${T.fontDisplay}; }
    img  { max-width: 100%; display: block; }
    a    { color: inherit; text-decoration: none; }

    /* ─── Container ──────────────────────────────────────────────────────── */
    .gw-container {
      width: 100%; max-width: 1280px;
      margin-inline: auto;
      padding: 0 clamp(16px, 4vw, 48px);
    }

    /* ─── Animations ──────────────────────────────────────────────────────── */
    @keyframes gw-pulse-ring {
      0%   { transform: scale(1); opacity: 0.6; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    @keyframes gw-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position: 400px 0; }
    }
    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(16px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes gw-drawer-in {
      from { transform: translateX(-100%); }
      to   { transform: translateX(0); }
    }
    @keyframes gw-overlay-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    @keyframes gw-hero-img-in {
      from { opacity: 0; transform: translateX(40px) scale(0.97); }
      to   { opacity: 1; transform: translateX(0) scale(1); }
    }
    @keyframes gw-spin-slow {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }

    /* ─── Reveal ──────────────────────────────────────────────────────────── */
    .gw-reveal { opacity: 0; transform: translateY(20px); transition: opacity 0.55s ease, transform 0.55s ease; }
    .gw-reveal.visible { opacity: 1; transform: translateY(0); }

    /* ─── Skeleton ────────────────────────────────────────────────────────── */
    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    /* ─── Chip ────────────────────────────────────────────────────────────── */
    .gw-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 5px 13px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-size: 11px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase;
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

    /* ══════════════════════════════════════════════════════════════════════
       HERO SECTION — compact light background, ~40% shorter than original
       ══════════════════════════════════════════════════════════════════════ */
    .proj-hero {
      position: relative;
      background: #f9f8f6 !important;
      overflow: hidden;
      min-height: clamp(168px, 20vw, 240px);
      display: flex; align-items: center;
      border-bottom: 1px solid rgba(15,42,30,0.06);
    }
    .proj-hero::before {
      content: '';
      position: absolute; inset: 0;
      background-size: 24px 24px;
      pointer-events: none;
    }
    .proj-hero::after {
      content: '';
      position: absolute;
      top: -80px; right: 0;
      width: 400px; height: 320px;
      border-radius: 50%;
      pointer-events: none;
    }
    .proj-hero-inner {
      position: relative; z-index: 2;
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      gap: clamp(24px, 4vw, 64px);
      width: 100%;
      padding: 3rem 2rem 0 2rem;
    }
    .proj-hero-left {}
    .proj-hero-eyebrow {
      display: inline-flex; align-items: center; gap: 8px;
      font-size: 10px; font-weight: 800;
      letter-spacing: 2px; text-transform: uppercase;
      color: ${T.accentDim};
      margin-bottom: 10px;
    }
    .proj-hero-eyebrow-line {
      width: 20px; height: 2px;
      background: ${T.accent};
      border-radius: 2px;
      flex-shrink: 0;
    }
    .proj-hero-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(20px, 2.8vw, 36px);
      line-height: 1.15;
      letter-spacing: -0.022em;
      color: ${T.textPrimary};
      margin-bottom: 8px;
    }
    .proj-hero-title-accent {
      color: ${T.accent};
    }
    .proj-hero-sub {
      font-size: clamp(12px, 1.1vw, 13.5px);
      color: ${T.textSec};
      line-height: 1.6;
      max-width: 380px;
    }
    .proj-hero-right {
      position: relative;
      display: flex; align-items: center; justify-content: flex-end;
      overflow: hidden;
    }
    .proj-hero-img-frame {
      position: relative; z-index: 2;
      width: 100%;
      height: 100%;
      overflow: hidden;
      animation: gw-hero-img-in 0.9s cubic-bezier(0.22,1,0.36,1) 0.15s both;
    }
    .proj-hero-img-frame img {
      width: 100%; height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }
    .proj-hero-img-fallback {
      width: 100%; height: 100%;
      background: linear-gradient(155deg, #c8e0cd 0%, #a5ccb0 100%);
      display: flex; align-items: center; justify-content: center;
    }
    .proj-hero-birds {
      position: absolute;
      top: 12px; right: 16px;
      z-index: 3;
      pointer-events: none;
    }
    .proj-hero-badge {
      position: absolute;
      bottom: 12px; left: -10px;
      background: #fff;
      border-radius: 10px;
      padding: 8px 13px;
      box-shadow: 0 4px 18px rgba(15,42,30,0.13);
      display: flex; align-items: center; gap: 9px;
      z-index: 4;
      animation: gw-fade-up 0.7s ease 0.5s both;
    }
    .proj-hero-badge-icon {
      width: 32px; height: 32px; border-radius: 8px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.15);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .proj-hero-badge-num {
      font-weight: 800; font-size: 16px; color: ${T.textPrimary}; line-height: 1;
    }
    .proj-hero-badge-lbl {
      font-size: 9.5px; font-weight: 600; color: ${T.textMuted};
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .proj-hero-crane {
      position: absolute;
      bottom: 0; right: 6px; z-index: 3;
      pointer-events: none; opacity: 0.55;
    }

    /* ─── Cards ───────────────────────────────────────────────────────────── */
    .gw-card {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
      overflow: hidden;
    }
    @media (hover: hover) {
      .gw-card:hover {
        border-color: rgba(31,138,76,0.3);
        transform: translateY(-3px);
        box-shadow: 0 12px 28px rgba(15,42,30,0.09);
      }
      .gw-project-card:hover .gw-project-img { transform: scale(1.06); }
    }

    /* ─── Buttons ─────────────────────────────────────────────────────────── */
    .gw-btn-primary {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 13px clamp(18px,2.5vw,28px);
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-weight: 600; font-size: 14px;
      border-radius: ${T.radiusSm};
      transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
      min-height: 48px; white-space: nowrap;
      box-shadow: 0 2px 6px rgba(31,138,76,0.2);
      border: none; cursor: pointer; text-decoration: none;
      -webkit-tap-highlight-color: transparent;
    }
    .gw-btn-primary:hover { background: ${T.accentDim}; transform: translateY(-1px); box-shadow: 0 6px 14px rgba(31,138,76,0.28); }
    .gw-btn-primary:active { transform: translateY(0); }

    .gw-btn-ghost {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 13px clamp(18px,2.5vw,28px);
      background: #fff; border: 1px solid ${T.borderMid};
      color: ${T.textPrimary};
      font-family: ${T.fontDisplay}; font-weight: 600; font-size: 14px;
      border-radius: ${T.radiusSm};
      transition: all 0.2s; min-height: 48px; white-space: nowrap;
      cursor: pointer; text-decoration: none;
      -webkit-tap-highlight-color: transparent;
    }
    .gw-btn-ghost:hover { background: ${T.surfaceHigh}; border-color: ${T.accent}; color: ${T.accentDim}; transform: translateY(-1px); }

    /* ─── Text input ──────────────────────────────────────────────────────── */
    .gw-input {
      width: 100%;
      padding: 11px 14px 11px 40px;
      font-family: ${T.fontDisplay}; font-size: 14px;
      color: ${T.textPrimary};
      background: #fff;
      border: 1px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      min-height: 44px;
    }
    .gw-input:focus { border-color: ${T.accent}; box-shadow: 0 0 0 3px ${T.accentSubtle}; }
    .gw-input::placeholder { color: ${T.textMuted}; }

    /* ─── Status badges ───────────────────────────────────────────────────── */
    .sb {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 10px; border-radius: 100px;
      font-size: 10.5px; font-weight: 700;
      letter-spacing: 0.4px; text-transform: uppercase;
      border: 1px solid; white-space: nowrap;
    }
    .sb::before {
      content: '';
      width: 5px; height: 5px;
      border-radius: 50%; flex-shrink: 0;
    }
    .sb-ongoing   { background: rgba(245,158,11,0.12); color: #d97706; border-color: rgba(245,158,11,0.3); }
    .sb-ongoing::before   { background: #f59e0b; }
    .sb-completed { background: rgba(16,185,129,0.12); color: #059669; border-color: rgba(16,185,129,0.3); }
    .sb-completed::before { background: #10b981; }
    .sb-planned   { background: rgba(59,130,246,0.12); color: #2563eb; border-color: rgba(59,130,246,0.3); }
    .sb-planned::before   { background: #3b82f6; }

    /* Card overlay status badges — higher contrast for dark image bg */
    .sb-overlay {
      padding: 8px 11px;
      font-size: 10px; font-weight: 800; letter-spacing: 0.8px;
    }
    .sb-overlay.sb-ongoing   { background: rgba(217,119,6,0.92); color: #fff; border-color: transparent; }
    .sb-overlay.sb-completed { background: rgba(5,150,105,0.92); color: #fff; border-color: transparent; }
    .sb-overlay.sb-planned   { background: rgba(37,99,235,0.92); color: #fff; border-color: transparent; }

    /* ─── View toggle tabs ────────────────────────────────────────────────── */
    .view-tabs {
      display: flex; gap: 0; flex-shrink: 0;
      border: 1px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      overflow: hidden;
    }
    .view-tab {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 9px 18px;
      font-family: ${T.fontDisplay}; font-size: 13px; font-weight: 600;
      cursor: pointer;
      border: none;
      background: #fff; color: ${T.textSec};
      transition: all 0.18s;
      min-height: 40px;
      -webkit-tap-highlight-color: transparent;
    }
    .view-tab + .view-tab { border-left: 1px solid ${T.borderMid}; }
    .view-tab.active { background: ${T.accent}; color: #fff; }
    .view-tab:not(.active):hover { background: ${T.surfaceHigh}; color: ${T.accentDim}; }

    /* ─── Table ───────────────────────────────────────────────────────────── */
    .proj-table-wrap {
      overflow-x: auto; border-radius: ${T.radiusLg};
      border: 1px solid ${T.border};
      box-shadow: 0 2px 12px rgba(15,42,30,0.04);
      -webkit-overflow-scrolling: touch;
    }
    .proj-table { width: 100%; border-collapse: collapse; min-width: 600px; table-layout: fixed; }
    .proj-table thead tr {
      background: linear-gradient(to right, ${T.accentSubtle}, #f6f9f7);
      border-bottom: 2px solid rgba(31,138,76,0.12);
    }
    .proj-table thead th {
      padding: 13px 16px; text-align: left;
      font-size: 11px; font-weight: 800; letter-spacing: 0.9px; text-transform: uppercase;
      color: ${T.accentDim}; white-space: nowrap; overflow: hidden;
    }
    .proj-table tbody tr { border-bottom: 1px solid ${T.border}; transition: background 0.15s; height: 68px; }
    .proj-table tbody tr:last-child { border-bottom: none; }
    .proj-table tbody tr:hover { background: ${T.accentSubtle}; }
    .proj-table tbody td {
      padding: 12px 16px; font-size: 13.5px; color: ${T.textSec};
      vertical-align: middle; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .proj-table tbody td strong { color: ${T.textPrimary}; font-weight: 600; font-size: 14px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .proj-table-img {
      width: 68px; height: 46px; object-fit: cover;
      border-radius: 8px; display: block;
      border: 1px solid ${T.border}; flex-shrink: 0;
    }
    .proj-table-img-placeholder {
      width: 68px; height: 46px; border-radius: 8px;
      background: ${T.surfaceHigh};
      display: flex; align-items: center; justify-content: center;
      font-size: 18px; flex-shrink: 0;
    }

    .view-btn {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 7px 28px; border-radius: ${T.radiusSm};
      background: ${T.accentSubtle}; border: 1px solid rgba(31,138,76,0.2);
      color: ${T.accentDim}; font-size: 12px; font-weight: 700;
      cursor: pointer; transition: all 0.18s; text-decoration: none;
      white-space: nowrap; min-height: 34px;
      -webkit-tap-highlight-color: transparent;
    }
    .view-btn:hover { background: ${T.accent}; color: #fff; border-color: ${T.accent}; }

    /* ─── Card grid ───────────────────────────────────────────────────────── */
    .proj-card-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: clamp(14px, 2vw, 20px);
      align-items: stretch;
    }

    /* ══════════════════════════════════════════════════════════════════════
       PROJECT CARD — Full-bleed image background spans the ENTIRE card
       (hero + footer), left-aligned text overlay.
       • Image + localised scrim cover the whole card, including the footer.
       • A localised gradient scrim darkens ONLY the left side behind the text.
       • All text + meta is left-aligned inside that left panel.
       • Footer is overlaid directly on the image with its own bottom scrim.
       ══════════════════════════════════════════════════════════════════════ */
    .gw-project-card {
      position: relative;
      border-radius: ${T.radiusLg};
      overflow: hidden;
      border: none !important;
      background: #0d1f15;
      display: flex;
      flex-direction: column;
      height: 252px;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(10,25,15,0.18);
      transition: transform 0.28s cubic-bezier(0.22,1,0.36,1), box-shadow 0.28s ease;
      will-change: transform;
      backface-visibility: hidden;
      transform: translateZ(0);
    }
    @media (hover: hover) {
      .gw-project-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 16px 40px rgba(10,25,15,0.32);
      }
      .gw-project-card:hover .gw-project-img { transform: scale(1.06); }
    }

    /* ── Image: absolute, fills the ENTIRE card (hero + footer) ── */
    .proj-card-img-wrap {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
      z-index: 0;
    }
    .gw-project-img {
      width: 100%; height: 100%;
      object-fit: cover;
      transition: transform 0.55s cubic-bezier(0.22,1,0.36,1);
      display: block;
    }
    .proj-card-no-img {
      position: absolute; inset: 0;
      background: linear-gradient(135deg, #0f2e1c 0%, #0a1f12 100%);
      display: flex; align-items: center; justify-content: center;
      font-size: 52px; opacity: 0.45;
    }

    /* ── Localised scrim: left ~70% only, dark on left → transparent on right, full card height ── */
    .proj-card-scrim {
      position: absolute;
      top: 0; left: 0;
      width: 70%;
      height: 100%;
      background: linear-gradient(
        to left,
        rgba(4,12,7,0)     0%,
        rgba(4,12,7,0.45)  12%,
        rgba(4,12,7,0.82)  60%,
        rgba(4,12,7,0.96) 100%
      );
      pointer-events: none;
      z-index: 1;
    }

    /* ── Bottom scrim: darkens the strip behind the footer so it reads over any image ── */
    .proj-card-footer-scrim {
      position: absolute;
      bottom: 0; left: 0; right: 0;
      height: 78px;
      background: linear-gradient(
        to top,
        rgba(4,12,7,0.92) 0%,
        rgba(4,12,7,0.62) 55%,
        rgba(4,12,7,0)   100%
      );
      pointer-events: none;
      z-index: 1;
    }

    /* ── Hero zone: sizing spacer that positions the content overlay ── */
    .proj-card-hero {
      position: relative;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    /* ── Left-aligned text overlay: sits on the left, above the scrim ── */
    .proj-card-content {
      position: absolute;
      top: 0; left: 0;
      width: 65%;
      height: 100%;
      z-index: 2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 14px 8px 14px 14px;
      text-align: left;
    }
    .proj-card-top {
      flex-shrink: 0;
      display: flex;
      align-items: flex-start;
      justify-content: flex-start;
      min-height: 28px;
    }
    .proj-card-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 5px;
      justify-content: flex-end;
      align-items: flex-start;
    }
    .proj-card-title {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(13px, 1.3vw, 15.5px);
      line-height: 1.35;
      color: #ffffff;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: left;
    }
    .proj-card-meta-row {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      width: 100%;
    }
    .proj-card-meta-item {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 5px;
      font-size: 10.5px;
      color: rgba(255,255,255,0.72);
      min-width: 0;
      width: 100%;
    }
    .proj-card-meta-item > span.proj-card-meta-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .proj-card-meta-icon {
      width: 13px; height: 13px;
      display: inline-flex;
      align-items: center; justify-content: center;
      opacity: 0.75; flex-shrink: 0;
      color: rgba(255,255,255,0.65);
    }
    .proj-card-desc {
      font-size: 10.5px;
      color: rgba(255,255,255,0.52);
      line-height: 1.55;
      margin-top: 3px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-align: left;
      width: 100%;
    }
    .proj-card-footer-row {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
    }

    /* ── Footer: overlaid directly on the background image, no separate panel ── */
    .proj-card-footer {
      position: relative;
      z-index: 3;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-around;
      flex-shrink: 0;
    }
    .proj-card-view-btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 18px;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.18);
      backdrop-filter: blur(6px);
      border-radius: 8px;
      color: #fff;
      font-size: 11.5px; font-weight: 700;
      letter-spacing: 0.01em;
      transition: all 0.2s;
      text-decoration: none;
    }
    .gw-project-card:hover .proj-card-view-btn {
      background: ${T.accent};
      border-color: ${T.accent};
      color: #fff;
    }
    .proj-card-progress-ring {
      position: relative;
      width: 52px; height: 52px; flex-shrink: 0;
    }
    .proj-card-progress-ring svg { transform: rotate(-90deg); }
    .proj-card-progress-track { fill: none; stroke: rgba(255,255,255,0.18); stroke-width: 3; }
    .proj-card-progress-bar { fill: none; stroke-width: 3; stroke-linecap: round; transition: stroke-dashoffset 0.6s ease; }
    .proj-card-progress-bar.ongoing   { stroke: #f59e0b; }
    .proj-card-progress-bar.completed { stroke: #10b981; }
    .proj-card-progress-bar.planned   { stroke: #3b82f6; }
    .proj-card-progress-label {
      position: absolute; inset: 0;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      color: #ffffff;
    }
    .proj-card-progress-pct {
      font-size: 11px; font-weight: 800; line-height: 1;
    }
    .proj-card-progress-sublbl {
      font-size: 7px; font-weight: 600; opacity: 0.55; text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    /* ─── Year summary slider ─────────────────────────────────────────────── */
    .year-slider-outer { position: relative; }
    .year-scroll-track {
      overflow-x: auto; overflow-y: hidden;
      scroll-behavior: smooth; scrollbar-width: none;
      -ms-overflow-style: none;
      padding: 4px 4px 6px; margin: 0 40px;
      -webkit-overflow-scrolling: touch;
    }
    .year-scroll-track::-webkit-scrollbar { display: none; }
    .year-scroll-inner { display: flex; gap: 10px; width: max-content; }

    .year-card {
      width: 190px; flex-shrink: 0;
      border-radius: 12px;
      padding: 12px 14px;
      cursor: pointer;
      position: relative; overflow: hidden;
      background: #fff;
      border: 1.5px solid ${T.border};
      box-shadow: 0 2px 8px rgba(15,42,30,0.05);
      transition: transform 0.22s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.22s ease, border-color 0.2s;
      user-select: none; isolation: isolate;
      -webkit-tap-highlight-color: transparent;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 12px;
    }
    @media (hover: hover) {
      .year-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 10px 22px rgba(15,42,30,0.11);
        border-color: rgba(31,138,76,0.22);
      }
    }
    .year-card.active-year {
      border-color: ${T.accent};
      box-shadow: 0 0 0 3px rgba(31,138,76,0.1), 0 6px 18px rgba(15,42,30,0.09);
      background: #f3faf5;
    }
    .year-card-icon {
      width: 40px; height: 40px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .year-card-right {
      display: flex; flex-direction: column; gap: 1px;
      min-width: 0; flex: 1;
    }
    .year-card-count {
      font-size: clamp(18px, 2vw, 22px);
      font-weight: 800; line-height: 1.1;
      color: ${T.textPrimary};
    }
    .year-card-sub {
      font-size: 9.5px; font-weight: 600;
      letter-spacing: 0.4px; text-transform: uppercase;
      color: ${T.textMuted};
    }
    .year-card-label {
      font-size: clamp(12px, 1.2vw, 14px);
      font-weight: 800; letter-spacing: 0.2px;
      margin-top: 3px;
    }
    .slider-arrow {
      position: absolute; top: 50%; transform: translateY(-50%); z-index: 2;
      width: 36px; height: 36px; border-radius: 50%;
      background: #fff; border: 1px solid ${T.borderMid};
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: background 0.2s, border-color 0.2s, color 0.2s, opacity 0.2s;
      font-size: 18px; line-height: 1; color: ${T.textSec};
      box-shadow: 0 2px 8px rgba(0,0,0,0.10); padding: 0;
      -webkit-tap-highlight-color: transparent;
    }
    .slider-arrow:not(:disabled):hover { background: ${T.accent}; border-color: ${T.accent}; color: #fff; }
    .slider-arrow:disabled { opacity: 0.25; cursor: default; pointer-events: none; }
    .slider-arrow-left  { left: 0; }
    .slider-arrow-right { right: 0; }

    /* ─── Multi-Select Dropdown ───────────────────────────────────────────── */
    .ms-trigger {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      width: 100%; padding: 10px 14px;
      font-family: ${T.fontDisplay}; font-size: 13.5px; font-weight: 500;
      color: ${T.textPrimary};
      background: #fff;
      border: 1px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      cursor: pointer;
      transition: border-color 0.2s, box-shadow 0.2s;
      text-align: left;
      user-select: none;
      min-height: 46px;
      -webkit-tap-highlight-color: transparent;
    }
    .ms-trigger.has-value { border-color: ${T.accent}; background: ${T.accentSubtle}; color: ${T.accentDim}; }
    .ms-trigger:focus-visible { outline: none; box-shadow: 0 0 0 3px ${T.accentSubtle}; }
    .ms-trigger-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ms-count-badge {
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 20px; height: 20px; padding: 0 5px;
      border-radius: 100px;
      background: ${T.accent}; color: #fff;
      font-size: 11px; font-weight: 700; flex-shrink: 0;
    }
    .ms-chevron {
      font-size: 10px; color: ${T.textMuted}; flex-shrink: 0;
      transition: transform 0.2s;
    }
    .ms-chevron.open { transform: rotate(180deg); }
    .ms-panel {
      position: absolute; top: calc(100% + 5px); left: 0; right: 0;
      background: #fff;
      border: 1px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      box-shadow: 0 8px 24px rgba(15,42,30,0.13);
      z-index: 50;
      max-height: 240px; overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: ${T.borderMid} transparent;
      animation: gw-fade-up 0.14s ease;
    }
    .ms-panel::-webkit-scrollbar { width: 4px; }
    .ms-panel::-webkit-scrollbar-thumb { background: ${T.borderMid}; border-radius: 4px; }
    .ms-option {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; cursor: pointer;
      font-size: 13px; color: ${T.textPrimary};
      transition: background 0.12s;
      user-select: none;
      min-height: 42px;
    }
    .ms-option:hover { background: ${T.accentSubtle}; }
    .ms-option.selected { color: ${T.accentDim}; }
    .ms-option.selected .ms-check { background: ${T.accent}; border-color: ${T.accent}; }
    .ms-check {
      width: 16px; height: 16px; border-radius: 4px;
      border: 1.5px solid ${T.borderMid}; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.15s, border-color 0.15s;
      color: #fff; font-size: 10px;
    }
    .ms-empty { padding: 14px 12px; text-align: center; font-size: 12.5px; color: ${T.textMuted}; }
    .ms-panel-search {
      padding: 8px; border-bottom: 1px solid ${T.border};
      position: sticky; top: 0; background: #fff;
    }
    .ms-panel-search-input {
      background: white;
      width: 100%; padding: 7px 10px;
      font-family: ${T.fontDisplay}; font-size: 12.5px;
      border: 1px solid ${T.borderMid}; border-radius: 6px; outline: none;
      color: ${T.textPrimary};
    }
    .ms-panel-search-input:focus { border-color: ${T.accent}; }

    /* ─── Filter panel (desktop) ──────────────────────────────────────────── */
    .filter-panel {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(18px, 2.5vw, 26px);
      margin-bottom: clamp(20px, 3vw, 28px);
      box-shadow: 0 2px 14px rgba(15,42,30,0.04);
    }
    .filter-panel-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 18px; flex-wrap: wrap; gap: 10px;
    }
    .filter-panel-title {
      font-size: 13.5px; font-weight: 700; color: ${T.textPrimary};
      display: flex; align-items: center; gap: 9px;
    }
    .filter-panel-title-icon {
      width: 30px; height: 30px; border-radius: 8px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; flex-shrink: 0;
    }
    .filter-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      align-items: start;
    }
    .filter-label {
      font-size: 11px; font-weight: 800; letter-spacing: 0.8px;
      text-transform: uppercase; color: ${T.textMuted};
      margin-bottom: 7px; display: flex; align-items: center; gap: 6px;
    }
    .filter-label-icon {
      font-size: 13px; flex-shrink: 0;
    }

    /* ─── Active filter tags ──────────────────────────────────────────────── */
    .active-tags-row {
      display: flex; flex-wrap: wrap; gap: 6px;
      margin-top: 14px; padding-top: 14px;
      border-top: 1px solid ${T.border};
    }
    .active-tag {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 8px 4px 11px; border-radius: 100px;
      background: ${T.accentSubtle}; border: 1px solid rgba(31,138,76,0.2);
      color: ${T.accentDim}; font-size: 11.5px; font-weight: 600;
      animation: gw-fade-up 0.15s ease;
    }
    .active-tag-remove {
      background: none; border: none; cursor: pointer; color: inherit;
      font-size: 14px; line-height: 1; padding: 2px;
      display: flex; align-items: center;
      opacity: 0.65; transition: opacity 0.15s;
      border-radius: 50%; min-width: 20px; min-height: 20px; justify-content: center;
    }
    .active-tag-remove:hover { opacity: 1; }
    .clear-all-btn {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 5px 12px; border-radius: 100px;
      background: #fff2f2; border: 1px solid #fecaca;
      color: #dc2626; font-size: 11.5px; font-weight: 700;
      cursor: pointer; transition: all 0.15s;
      font-family: ${T.fontDisplay};
      -webkit-tap-highlight-color: transparent;
    }
    .clear-all-btn:hover { background: #fee2e2; }

    /* ─── Mobile filter FAB ───────────────────────────────────────────────── */
    .filter-fab {
      display: none;
      position: fixed; z-index: 200;
      right: 16px;
      bottom: max(20px, env(safe-area-inset-bottom, 20px));
      padding: 12px 20px; border-radius: 100px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-size: 13.5px; font-weight: 700;
      box-shadow: 0 6px 20px rgba(31,138,76,0.4);
      border: none; cursor: pointer;
      align-items: center; gap: 8px;
      transition: transform 0.2s, box-shadow 0.2s;
      min-height: 48px;
      -webkit-tap-highlight-color: transparent;
    }
    .filter-fab:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(31,138,76,0.48); }
    .filter-fab:active { transform: scale(0.97); }
    .filter-fab-badge {
      background: #fff; color: ${T.accentDim};
      border-radius: 100px; font-size: 11px; font-weight: 800;
      padding: 1px 6px; line-height: 1.5;
    }

    /* ─── Mobile filter trigger (inline) ─────────────────────────────────── */
    .mobile-filter-trigger {
      display: none;
      width: 100%; padding: 13px 20px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-size: 14px; font-weight: 700;
      border-radius: ${T.radiusSm};
      border: none; cursor: pointer;
      align-items: center; justify-content: center; gap: 10px;
      margin-bottom: 16px;
      box-shadow: 0 4px 14px rgba(31,138,76,0.25);
      transition: background 0.2s, transform 0.15s;
      min-height: 50px;
      -webkit-tap-highlight-color: transparent;
    }
    .mobile-filter-trigger:active { transform: scale(0.98); }
    .mobile-filter-trigger-badge {
      background: rgba(255,255,255,0.25); color: #fff;
      border-radius: 100px; font-size: 11px; font-weight: 800;
      padding: 2px 8px; line-height: 1.5;
    }

    /* ─── Mobile drawer overlay ───────────────────────────────────────────── */
    .drawer-overlay {
      display: none;
      position: fixed; inset: 0; z-index: 190;
      background: rgba(0,0,0,0.5);
      animation: gw-overlay-in 0.2s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .drawer-overlay.open { display: block; }

    /* ─── Mobile drawer panel ─────────────────────────────────────────────── */
    .drawer-panel {
      position: fixed; top: 0; left: 0; bottom: 0; z-index: 195;
      width: min(360px, 90vw);
      background: #fff;
      box-shadow: 8px 0 40px rgba(0,0,0,0.18);
      overflow-y: auto; overflow-x: hidden;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      animation: gw-drawer-in 0.28s cubic-bezier(0.22,1,0.36,1);
      display: flex; flex-direction: column;
    }
    .drawer-panel-inner {
      flex: 1;
      padding: 20px 18px;
      display: flex; flex-direction: column; gap: 0;
    }
    .drawer-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 18px; padding-bottom: 14px;
      border-bottom: 1px solid ${T.border};
      position: sticky; top: 0; background: #fff; z-index: 2;
      padding-top: 2px;
    }
    .drawer-title { font-size: 15px; font-weight: 700; color: ${T.textPrimary}; display: flex; align-items: center; gap: 8px; }
    .drawer-close {
      width: 38px; height: 38px; border-radius: 8px;
      border: 1px solid ${T.borderMid}; background: #fff;
      color: ${T.textSec}; font-size: 18px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; flex-shrink: 0;
      transition: background 0.15s, color 0.15s;
      -webkit-tap-highlight-color: transparent;
    }
    .drawer-close:hover { background: ${T.surfaceHigh}; color: ${T.textPrimary}; }
    .drawer-filter-group { margin-bottom: 18px; }
    .drawer-filter-group:last-child { margin-bottom: 0; }
    .drawer-filter-group .filter-label { margin-bottom: 8px; }
    .drawer-footer {
      position: sticky; bottom: 0; background: #fff;
      padding: 12px 18px;
      padding-bottom: max(12px, env(safe-area-inset-bottom, 12px));
      border-top: 1px solid ${T.border};
      display: flex; gap: 10px;
      z-index: 2;
    }

    /* ─── Pagination ──────────────────────────────────────────────────────── */
    .pg-btn {
      min-width: 40px; height: 40px; border-radius: ${T.radiusSm};
      border: 1px solid ${T.borderMid}; background: #fff;
      font-family: ${T.fontDisplay}; font-size: 13px; font-weight: 500; color: ${T.textSec};
      cursor: pointer; display: inline-flex; align-items: center;
      justify-content: center; padding: 0 10px;
      transition: all 0.15s;
      -webkit-tap-highlight-color: transparent;
    }
    .pg-btn:hover:not(:disabled) { border-color: ${T.accent}; color: ${T.accentDim}; }
    .pg-btn.active { background: ${T.accent}; border-color: ${T.accent}; color: #fff; font-weight: 700; }
    .pg-btn:disabled { opacity: 0.32; cursor: default; }

    /* ─── Heading row (projects title + view toggle) ──────────────────────── */
    .proj-heading-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: clamp(20px, 3vw, 32px);
    }
    .proj-heading-left { min-width: 0; }
    .proj-heading-right {
      display: flex; align-items: center; gap: 12px;
      flex-wrap: wrap; flex-shrink: 0;
    }
    .proj-section-eyebrow {
      display: flex; align-items: center; gap: 10px;
      font-size: 10.5px; font-weight: 800;
      letter-spacing: 2px; text-transform: uppercase;
      color: ${T.accentDim};
      margin-bottom: 8px;
    }
    .proj-section-eyebrow-line {
      width: 22px; height: 2px;
      background: ${T.accent};
      border-radius: 2px;
    }
    .proj-count-badge {
      display: inline-flex; align-items: center;
      padding: 3px 11px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-size: 11.5px; font-weight: 700;
      border-radius: 100px;
      margin-left: 12px;
      vertical-align: middle;
    }

    /* Year Summary container */
    .year-summary-wrap {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(12px, 1.6vw, 18px);
      margin-bottom: clamp(14px, 2vw, 22px);
      box-shadow: 0 2px 14px rgba(15,42,30,0.04);
      display: flex;
      align-items: stretch;
      gap: 0;
      overflow: hidden;
    }
    .year-summary-header-card {
      background: linear-gradient(160deg, #0f2e1c 0%, #0a4020 100%);
      border-radius: 10px;
      padding: 14px 18px;
      min-width: 138px;
      flex-shrink: 0;
      display: flex; flex-direction: column;
      justify-content: space-between;
      position: relative; overflow: hidden;
    }
    .year-summary-header-card::before {
      content: '';
      position: absolute; bottom: -20px; left: -20px;
      width: 100px; height: 100px;
      border-radius: 50%;
      background: rgba(255,255,255,0.04);
      pointer-events: none;
    }
    .year-summary-header-title {
      font-size: 11.5px; font-weight: 800;
      color: #fff; line-height: 1.4;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .year-summary-header-bar {
      width: 24px; height: 2px;
      background: ${T.accent}; border-radius: 2px;
      margin-top: 6px;
    }
    .year-summary-bars {
      display: flex; align-items: flex-end; gap: 3px;
      height: 24px; margin-top: auto; padding-top: 10px;
    }
    .year-summary-bar {
      background: rgba(255,255,255,0.25);
      border-radius: 2px 2px 0 0;
      width: 8px;
      transition: background 0.2s;
    }
    .year-scroll-area {
      flex: 1; min-width: 0;
      padding-left: clamp(10px, 1.5vw, 18px);
      position: relative;
    }
    .year-skel-row { display: flex; gap: 12px; overflow: hidden; }

    /* ══════════════════════════════════════════════════════════════════════
       RESPONSIVE BREAKPOINTS
       ══════════════════════════════════════════════════════════════════════ */
    @media (min-width: 1920px) {
      .proj-hero .gw-container { max-width: 1440px; }
      .proj-hero-title { font-size: 40px; }
      .proj-hero-sub   { font-size: 15px; max-width: 440px; }
      .proj-hero-right { height: 280px; max-height: 280px; }
    }
    @media (min-width: 1400px) {
      .proj-hero-inner { grid-template-columns: 1fr 1.05fr; gap: clamp(40px, 3.5vw, 72px); }
      .proj-card-grid  { grid-template-columns: repeat(4, 1fr); }
      .gw-project-card  { height: 296px; }
    }
    @media (max-width: 1100px) {
      .gw-chip {display:block;}
      .proj-card-grid { grid-template-columns: repeat(2, 1fr); }
      .proj-hero-inner { grid-template-columns: 1fr 1fr; gap: clamp(20px, 3vw, 40px); }
    }
    @media (max-width: 1024px) {
      .filter-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 768px) {
      .proj-card-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
      .filter-panel { display: none; }
      .filter-fab { display: inline-flex; }
      .mobile-filter-trigger { display: inline-flex; }
      .proj-hero-inner {
        grid-template-columns: 1fr;
        gap: 20px;
        padding: clamp(28px, 5vw, 48px) 0;
      }
      .proj-hero-right {
        height: clamp(180px, 42vw, 260px);
        max-height: 240px;
        justify-content: center;
      }
      .proj-hero-arch { right: -20px; }
      .proj-hero-img-frame { width: 90%; }
      .proj-hero-badge { left: 4px; bottom: 14px; }
      .year-summary-wrap { flex-direction: column; }
      .year-summary-header-card { min-width: unset; flex-direction: row; align-items: center; padding: 16px 20px; }
      .year-summary-bars { display: none; }
      .year-scroll-area { padding-left: 0; padding-top: 14px; }
      .proj-table tbody td:nth-child(5),
      .proj-table thead th:nth-child(5),
      .proj-table tbody td:nth-child(6),
      .proj-table thead th:nth-child(6) { display: none; }
      .year-card { width: 132px; }
      .proj-heading-row { align-items: flex-start; }
      .gw-project-card { height: 256px; }
    }
    @media (max-width: 580px) {
      .proj-card-grid { grid-template-columns: 1fr; gap: 12px; }
      .proj-hero-right { display: none; }
      .proj-hero-inner { grid-template-columns: 1fr; }
      .proj-table tbody td:nth-child(4),
      .proj-table thead th:nth-child(4) { display: none; }
      .view-tabs { width: 100%; }
      .view-tab { flex: 1; justify-content: center; padding: 9px 10px; font-size: 12px; }
      .year-card { width: 120px; }
      .year-scroll-track { margin: 0 36px; }
      .proj-heading-row { flex-direction: column; align-items: stretch; }
      .proj-heading-right { justify-content: space-between; }
      .pg-btn { min-width: 36px; height: 36px; font-size: 12px; padding: 0 7px; }
      .mobile-filter-trigger { border-radius: ${T.radiusSm}; }
      .drawer-panel { width: min(340px, 96vw); }
      .gw-project-card { height: 276px; }
    }
    @media (max-width: 414px) {
      .proj-hero-title { font-size: clamp(18px, 6vw, 26px); }
      .proj-hero-sub   { font-size: 12px; }
    }
    @media (max-width: 380px) {
      .gw-chip {display:none;}
      .year-card { width: 108px; padding: 16px 12px 14px; }
      .year-scroll-track { margin: 0 32px; }
      .gw-container { padding: 0 12px; }
      .view-tab { font-size: 12px; gap: 4px; }
    }
  `}</style>
);

/* ─────────────────────────────────────────────────────────────────────────
   MULTI-SELECT DROPDOWN
   ───────────────────────────────────────────────────────────────────────── */
function MultiSelectDropdown({ label, options, selected, onChange, searchable = false }) {
  const [open,   setOpen]   = useState(false);
  const [query,  setQuery]  = useState("");
  const wrapRef             = useRef(null);

  useOutsideClick(wrapRef, () => { setOpen(false); setQuery(""); });

  const toggle = useCallback((id) => {
    const next = new Set(selected);
    if (next.has(String(id))) next.delete(String(id));
    else next.add(String(id));
    onChange(next);
  }, [selected, onChange]);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter(o => o.label.toLowerCase().includes(q));
  }, [options, query, searchable]);

  const triggerText = useMemo(() => {
    if (selected.size === 0) return label;
    if (selected.size === 1) {
      const id = [...selected][0];
      return options.find(o => String(o.id) === id)?.label ?? label;
    }
    return `${selected.size} selected`;
  }, [selected, options, label]);

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        className={`ms-trigger${selected.size > 0 ? " has-value" : ""}`}
        onClick={() => setOpen(v => !v)}
      >
        <span className="ms-trigger-text">{triggerText}</span>
        {selected.size > 0 && (
          <span className="ms-count-badge">{selected.size}</span>
        )}
        <span className={`ms-chevron${open ? " open" : ""}`}>▼</span>
      </button>

      {open && (
        <div className="ms-panel">
          {searchable && (
            <div className="ms-panel-search">
              <input
                type="text"
                className="ms-panel-search-input"
                placeholder="Search…"
                value={query}
                onChange={e => setQuery(e.target.value)}
                autoFocus
              />
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="ms-empty">No options found</div>
          ) : (
            filtered.map(o => {
              const isSelected = selected.has(String(o.id));
              return (
                <div
                  key={o.id}
                  className={`ms-option${isSelected ? " selected" : ""}`}
                  onClick={() => toggle(o.id)}
                  role="checkbox"
                  aria-checked={isSelected}
                >
                  <span className="ms-check">{isSelected ? "✓" : ""}</span>
                  <span>{o.label}</span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ACTIVE FILTER TAG
   ───────────────────────────────────────────────────────────────────────── */
function ActiveTag({ label, onRemove }) {
  return (
    <span className="active-tag">
      {label}
      <button className="active-tag-remove" onClick={onRemove} title="Remove filter">×</button>
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ACTIVE FILTER TAGS ROW
   ───────────────────────────────────────────────────────────────────────── */
function ActiveFiltersRow({ filters, years, statuses, sectorList, onRemoveYear, onRemoveStatus, onRemoveSector, onRemoveSearch, onClearAll }) {
  const hasAny = filters.search || filters.yearIds.size > 0 || filters.statusIds.size > 0 || filters.sectorIds.size > 0;
  if (!hasAny) return null;

  const yearMap   = useMemo(() => Object.fromEntries(years.map(y => [String(y.id), y.year])), [years]);
  const statusMap = useMemo(() => Object.fromEntries(statuses.map(s => [String(s.id), s.status])), [statuses]);
  const sectorMap = useMemo(() => Object.fromEntries(sectorList.map(s => [String(s.id), s.name])), [sectorList]);

  const totalCount = filters.yearIds.size + filters.statusIds.size + filters.sectorIds.size + (filters.search ? 1 : 0);

  return (
    <div className="active-tags-row">
      <span style={{ fontSize: 11, fontWeight: 700, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.6px", alignSelf: "center" }}>
        Active:
      </span>

      {filters.search && (
        <ActiveTag label={`"${filters.search}"`} onRemove={onRemoveSearch} />
      )}

      {[...filters.yearIds].map(id => (
        <ActiveTag key={`yr-${id}`} label={`Year: ${yearMap[id] ?? id}`} onRemove={() => onRemoveYear(id)} />
      ))}

      {[...filters.statusIds].map(id => (
        <ActiveTag key={`st-${id}`} label={`Status: ${statusMap[id] ?? id}`} onRemove={() => onRemoveStatus(id)} />
      ))}

      {[...filters.sectorIds].map(id => (
        <ActiveTag key={`sc-${id}`} label={`Sector: ${sectorMap[id] ?? `#${id}`}`} onRemove={() => onRemoveSector(id)} />
      ))}

      {totalCount > 1 && (
        <button className="clear-all-btn" onClick={onClearAll}>
          ↺ Clear All ({totalCount})
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   FILTER PANEL — Desktop version
   ───────────────────────────────────────────────────────────────────────── */
function FilterPanel({ filters, onChangeSet, onChangeSearch, onRemoveYear, onRemoveStatus, onRemoveSector, onRemoveSearch, onReset, years, statuses, sectorList }) {
  const yearOptions   = useMemo(() => years.map(y => ({ id: y.id, label: y.year })), [years]);
  const statusOptions = useMemo(() => statuses.map(s => ({ id: s.id, label: s.status })), [statuses]);
  const sectorOptions = useMemo(() => sectorList.map(s => ({ id: s.id, label: s.name })), [sectorList]);

  const hasActive = filters.search || filters.yearIds.size > 0 || filters.statusIds.size > 0 || filters.sectorIds.size > 0;

  return (
    <div className="filter-panel">
      <div className="filter-panel-header">
        <div className="filter-panel-title">
          <div className="filter-panel-title-icon">
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <path d="M1 3h13M3 7.5h9M5.5 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          Project Filters
          {hasActive && (
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 100, background: T.accent, color: "#fff", marginLeft: 4 }}>
              {filters.yearIds.size + filters.statusIds.size + filters.sectorIds.size + (filters.search ? 1 : 0)} active
            </span>
          )}
        </div>
        {hasActive && (
          <button onClick={onReset} className="clear-all-btn">
            ↺ Reset All
          </button>
        )}
      </div>

      <div className="filter-grid">
        <div>
          <span className="filter-label">
            <span className="filter-label-icon">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="1" y="1" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="7.5" y="1" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="1" y="7.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="7.5" y="7.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/></svg>
            </span>
            Sector
          </span>
          <MultiSelectDropdown
            label="All Sectors"
            options={sectorOptions}
            selected={filters.sectorIds}
            onChange={next => onChangeSet("sectorIds", next)}
            searchable={sectorOptions.length > 7}
          />
        </div>

        <div>
          <span className="filter-label">
            <span className="filter-label-icon">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.3"/><circle cx="6.5" cy="6.5" r="2.5" fill="currentColor" opacity="0.5"/></svg>
            </span>
            Status
          </span>
          <MultiSelectDropdown
            label="All Statuses"
            options={statusOptions}
            selected={filters.statusIds}
            onChange={next => onChangeSet("statusIds", next)}
          />
        </div>

        <div>
          <span className="filter-label">
            <span className="filter-label-icon">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="1" y="2.5" width="11" height="9.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M4 1v3M9 1v3M1 6h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
            </span>
            Year
          </span>
          <MultiSelectDropdown
            label="All Years"
            options={yearOptions}
            selected={filters.yearIds}
            onChange={next => onChangeSet("yearIds", next)}
          />
        </div>

        <div>
          <span className="filter-label">
            <span className="filter-label-icon">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="5.5" cy="5.5" r="4" stroke="currentColor" strokeWidth="1.3"/><path d="M8.5 8.5L12 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
            </span>
            Keyword
          </span>
          <div style={{ position: "relative" }}>
            <span style={{
              position: "absolute", left: 13, top: "50%",
              transform: "translateY(-50%)",
              color: T.textMuted, pointerEvents: "none",
              display: "flex", alignItems: "center",
            }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke={T.textMuted} strokeWidth="1.4"/><path d="M9.5 9.5L13 13" stroke={T.textMuted} strokeWidth="1.4" strokeLinecap="round"/></svg>
            </span>
            <input
              type="text"
              className="gw-input"
              placeholder="Search projects…"
              value={filters.search}
              onChange={e => onChangeSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <ActiveFiltersRow
        filters={filters}
        years={years}
        statuses={statuses}
        sectorList={sectorList}
        onRemoveYear={onRemoveYear}
        onRemoveStatus={onRemoveStatus}
        onRemoveSector={onRemoveSector}
        onRemoveSearch={onRemoveSearch}
        onClearAll={onReset}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   DRAWER CHECKBOX LIST
   ───────────────────────────────────────────────────────────────────────── */
function DrawerCheckboxList({ options, selected, onChange, searchable = false }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const SHOW_LIMIT = 5;

  const toggle = useCallback((id) => {
    const next = new Set(selected);
    if (next.has(String(id))) next.delete(String(id));
    else next.add(String(id));
    onChange(next);
  }, [selected, onChange]);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter(o => o.label.toLowerCase().includes(q));
  }, [options, query, searchable]);

  const visibleOptions = (!expanded && filtered.length > SHOW_LIMIT)
    ? filtered.slice(0, SHOW_LIMIT)
    : filtered;

  return (
    <div style={{ border: `1px solid ${T.border}`, borderRadius: T.radiusSm, overflow: "hidden", background: "#fff" }}>
      {searchable && (
        <div style={{ padding: "7px 10px", borderBottom: `1px solid ${T.border}`, background: T.surfaceHigh }}>
          <input
            type="text"
            placeholder="Search…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{
              width: "100%", padding: "6px 10px",
              fontFamily: T.fontDisplay, fontSize: 12.5,
              border: `1px solid ${T.borderMid}`, borderRadius: 6, outline: "none",
              color: T.textPrimary, background: "#fff",
            }}
          />
        </div>
      )}
      {options.length === 0 ? (
        <div style={{ padding: "12px", textAlign: "center", fontSize: 12.5, color: T.textMuted }}>
          No options available
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: "12px", textAlign: "center", fontSize: 12.5, color: T.textMuted }}>
          No options found
        </div>
      ) : (
        <>
          {visibleOptions.map(o => {
            const isSelected = selected.has(String(o.id));
            return (
              <div
                key={o.id}
                onClick={() => toggle(o.id)}
                role="checkbox"
                aria-checked={isSelected}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "10px 12px", cursor: "pointer",
                  fontSize: 13.5, color: isSelected ? T.accentDim : T.textPrimary,
                  background: isSelected ? T.accentSubtle : "transparent",
                  borderBottom: `1px solid ${T.border}`,
                  transition: "background 0.12s",
                  userSelect: "none",
                  minHeight: 44,
                }}
              >
                <span style={{
                  width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                  border: `1.5px solid ${isSelected ? T.accent : T.borderMid}`,
                  background: isSelected ? T.accent : "#fff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontSize: 11,
                  transition: "background 0.15s, border-color 0.15s",
                }}>
                  {isSelected ? "✓" : ""}
                </span>
                <span style={{ flex: 1, fontWeight: isSelected ? 600 : 400 }}>{o.label}</span>
              </div>
            );
          })}
          {filtered.length > SHOW_LIMIT && (
            <button
              onClick={() => setExpanded(v => !v)}
              style={{
                width: "100%", padding: "9px 12px",
                background: T.surfaceHigh, border: "none",
                color: T.accentDim, fontSize: 12.5, fontWeight: 700,
                cursor: "pointer", textAlign: "center",
                letterSpacing: "0.3px",
              }}
            >
              {expanded
                ? "▲ Show less"
                : `▼ Show ${filtered.length - SHOW_LIMIT} more`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MOBILE FILTER DRAWER
   ───────────────────────────────────────────────────────────────────────── */
function MobileFilterDrawer({ open, onClose, filters, onChangeSet, onChangeSearch, onRemoveYear, onRemoveStatus, onRemoveSector, onRemoveSearch, onReset, years, statuses, sectorList }) {
  const yearOptions   = useMemo(() => years.map(y => ({ id: y.id, label: y.year })), [years]);
  const statusOptions = useMemo(() => statuses.map(s => ({ id: s.id, label: s.status })), [statuses]);
  const sectorOptions = useMemo(() => sectorList.map(s => ({ id: s.id, label: s.name })), [sectorList]);

  const totalActive = filters.yearIds.size + filters.statusIds.size + filters.sectorIds.size + (filters.search ? 1 : 0);

  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="drawer-overlay open" onClick={onClose} />
      <div className="drawer-panel" role="dialog" aria-modal="true" aria-label="Filter Projects">
        <div className="drawer-panel-inner">
          <div className="drawer-header">
            <span className="drawer-title">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 3.5h14M3.5 8h9M6 12.5h4" stroke={T.accentDim} strokeWidth="1.6" strokeLinecap="round"/></svg>
              Filter Projects
              {totalActive > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 100, background: T.accent, color: "#fff" }}>
                  {totalActive} active
                </span>
              )}
            </span>
            <button className="drawer-close" onClick={onClose} aria-label="Close filters">✕</button>
          </div>

          <ActiveFiltersRow
            filters={filters}
            years={years}
            statuses={statuses}
            sectorList={sectorList}
            onRemoveYear={onRemoveYear}
            onRemoveStatus={onRemoveStatus}
            onRemoveSector={onRemoveSector}
            onRemoveSearch={onRemoveSearch}
            onClearAll={onReset}
          />

          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="drawer-filter-group">
            <span className="filter-label">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="1" y="1" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="7.5" y="1" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="1" y="7.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="7.5" y="7.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.3"/></svg>
              Sector
            </span>
            <DrawerCheckboxList
              options={sectorOptions}
              selected={filters.sectorIds}
              onChange={next => onChangeSet("sectorIds", next)}
              searchable={sectorOptions.length > 5}
            />
          </div>

          <div className="drawer-filter-group">
            <span className="filter-label">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.3"/><circle cx="6.5" cy="6.5" r="2.5" fill="currentColor" opacity="0.5"/></svg>
              Status
            </span>
            <DrawerCheckboxList
              options={statusOptions}
              selected={filters.statusIds}
              onChange={next => onChangeSet("statusIds", next)}
            />
          </div>

          <div className="drawer-filter-group">
            <span className="filter-label">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="1" y="2.5" width="11" height="9.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M4 1v3M9 1v3M1 6h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
              Year
            </span>
            <DrawerCheckboxList
              options={yearOptions}
              selected={filters.yearIds}
              onChange={next => onChangeSet("yearIds", next)}
            />
          </div>

          <div className="drawer-filter-group">
            <span className="filter-label">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="5.5" cy="5.5" r="4" stroke="currentColor" strokeWidth="1.3"/><path d="M8.5 8.5L12 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
              Keyword
            </span>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.textMuted, pointerEvents: "none", display: "flex", alignItems: "center" }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke={T.textMuted} strokeWidth="1.4"/><path d="M9.5 9.5L13 13" stroke={T.textMuted} strokeWidth="1.4" strokeLinecap="round"/></svg>
              </span>
              <input
                type="text"
                className="gw-input"
                placeholder="Search projects…"
                value={filters.search}
                onChange={e => onChangeSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap" }}>
        </div>
        </div>

        <div className="drawer-footer">
          {totalActive > 0 && (
            <button onClick={() => { onReset(); }} className="clear-all-btn" style={{ flex: "1 1 auto", justifyContent: "center", minHeight: 44 }}>
              ↺ Clear All ({totalActive})
            </button>
          )}
          <button onClick={onClose} className="gw-btn-primary" style={{ flex: "2 1 auto", justifyContent: "center", minHeight: 44 }}>
            ✓ Apply &amp; View Results
          </button>
        </div>
      </div>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   YEAR SUMMARY SLIDER
   ───────────────────────────────────────────────────────────────────────── */
const YEAR_ICONS = [
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2C5.5 2 2 6.5 2 10c0 3 2 5.5 5 6.5V10l3-4 3 4v6.5c3-1 5-3.5 5-6.5C18 6.5 14.5 2 10 2z" fill="#1f8a4c" opacity="0.85"/></svg>,
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="7" width="14" height="10" rx="2" stroke="#0c8a7a" strokeWidth="1.5"/><path d="M7 7V5a2 2 0 014 0v2" stroke="#0c8a7a" strokeWidth="1.5"/><path d="M3 12h14" stroke="#0c8a7a" strokeWidth="1.2" strokeDasharray="2 1"/></svg>,
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="4" y="3" width="12" height="15" rx="1" stroke="#0284c7" strokeWidth="1.5"/><rect x="7" y="6" width="2.5" height="2.5" rx="0.5" fill="#0284c7" opacity="0.7"/><rect x="10.5" y="6" width="2.5" height="2.5" rx="0.5" fill="#0284c7" opacity="0.7"/><rect x="7" y="10" width="2.5" height="2.5" rx="0.5" fill="#0284c7" opacity="0.7"/><rect x="10.5" y="10" width="2.5" height="2.5" rx="0.5" fill="#0284c7" opacity="0.7"/><rect x="7.5" y="14" width="5" height="4" rx="0.5" fill="#0284c7" opacity="0.5"/></svg>,
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="12" width="3.5" height="5" rx="0.8" fill="#6d28d9" opacity="0.8"/><rect x="8.25" y="8" width="3.5" height="9" rx="0.8" fill="#6d28d9" opacity="0.8"/><rect x="13.5" y="5" width="3.5" height="12" rx="0.8" fill="#6d28d9" opacity="0.8"/></svg>,
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.5" stroke="#b45309" strokeWidth="1.5"/><path d="M10 6.5v4l2.5 2" stroke="#b45309" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="4" width="15" height="13.5" rx="1.5" stroke="#be123c" strokeWidth="1.5"/><path d="M2.5 8.5h15" stroke="#be123c" strokeWidth="1.2"/><path d="M6.5 3v2.5M13.5 3v2.5" stroke="#be123c" strokeWidth="1.4" strokeLinecap="round"/><circle cx="7.5" cy="12" r="1.2" fill="#be123c" opacity="0.7"/><circle cx="10" cy="12" r="1.2" fill="#be123c" opacity="0.7"/><circle cx="12.5" cy="12" r="1.2" fill="#be123c" opacity="0.7"/></svg>,
];

const YEAR_ICON_BG = [
  "rgba(31,138,76,0.1)",
  "rgba(12,138,122,0.1)",
  "rgba(2,132,199,0.1)",
  "rgba(109,40,217,0.1)",
  "rgba(180,83,9,0.1)",
  "rgba(190,18,60,0.1)",
];

const YEAR_LABEL_COLORS = [
  "#1f8a4c",
  "#0c8a7a",
  "#0284c7",
  "#6d28d9",
  "#b45309",
  "#be123c",
];

function YearSummarySlider({ yearCounts, activeYearIds, onYearToggle, yearMap }) {
  const scrollRef = useRef(null);
  const [canLeft,  setCanLeft]  = useState(false);
  const [canRight, setCanRight] = useState(false);

  const entries = useMemo(() => (
    Object.entries(yearCounts)
      .map(([id, count]) => ({ id, count, label: yearMap[id] ?? id }))
      .sort((a, b) => Number(b.label) - Number(a.label))
  ), [yearCounts, yearMap]);

  const syncArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 2);
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
  }, []);

  useEffect(() => {
    syncArrows();
    const el = scrollRef.current;
    el?.addEventListener("scroll", syncArrows, { passive: true });
    window.addEventListener("resize", syncArrows);
    return () => {
      el?.removeEventListener("scroll", syncArrows);
      window.removeEventListener("resize", syncArrows);
    };
  }, [entries, syncArrows]);

  const scroll = (dir) => {
    scrollRef.current?.scrollBy({ left: dir * 200, behavior: "smooth" });
  };

  if (entries.length === 0) return null;

  const barHeights = [40, 65, 55, 80, 70, 100].map(h => `${h}%`);

  return (
    <div className="year-summary-wrap">
      <div className="year-summary-header-card">
        <div>
          <div className="year-summary-header-title">Projects Summary</div>
          <div className="year-summary-header-bar" />
        </div>
        <div className="year-summary-bars">
          {barHeights.map((h, i) => (
            <div key={i} className="year-summary-bar" style={{ height: h }} />
          ))}
        </div>
      </div>

      <div className="year-scroll-area">
        <div className="year-slider-outer">
          <button className="slider-arrow slider-arrow-left" disabled={!canLeft}  onClick={() => scroll(-1)} aria-label="Scroll left">‹</button>
          <div ref={scrollRef} className="year-scroll-track">
            <div className="year-scroll-inner">
              {entries.map((e, i) => {
                const active   = activeYearIds.has(e.id);
                const iconBg   = YEAR_ICON_BG[i % YEAR_ICON_BG.length];
                const icon     = YEAR_ICONS[i % YEAR_ICONS.length];
                const color    = YEAR_LABEL_COLORS[i % YEAR_LABEL_COLORS.length];
                return (
                  <div
                    key={e.id}
                    className={`year-card${active ? " active-year" : ""}`}
                    onClick={() => onYearToggle(e.id)}
                    title={active ? `Deselect ${e.label}` : `Filter by ${e.label}`}
                  >
                    <div className="year-card-icon" style={{ background: iconBg }}>
                      {icon}
                    </div>
                    <div>
                      <div className="year-card-count">{e.count}</div>
                      <div className="year-card-sub">Projects</div>
                    </div>
                    <div className="year-card-label" style={{ color }}>{e.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <button className="slider-arrow slider-arrow-right" disabled={!canRight} onClick={() => scroll(1)} aria-label="Scroll right">›</button>
        </div>
        {activeYearIds.size > 0 && (
          <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end" }}>
            <button
              onClick={() => onYearToggle(null)}
              style={{
                padding: "5px 13px", borderRadius: T.radiusSm,
                background: T.accentSubtle, border: `1px solid rgba(31,138,76,0.2)`,
                color: T.accentDim, fontSize: 12, fontWeight: 700, cursor: "pointer",
                fontFamily: T.fontDisplay,
              }}
            >
              Show All Years ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   STATUS BADGE
   ───────────────────────────────────────────────────────────────────────── */
function StatusBadge({ status }) {
  if (!status) return <span className="sb sb-planned">Unknown</span>;
  const cls = statusClass(status);
  return <span className={`sb sb-${cls}`}>{status}</span>;
}

/* ─────────────────────────────────────────────────────────────────────────
   TABLE VIEW
   ───────────────────────────────────────────────────────────────────────── */
function TableView({ projects, sectorMap }) {
  if (!projects.length) return null;

  return (
    <div className="proj-table-wrap">
      <table className="proj-table">
        <thead>
          <tr>
            <th style={{ width: 90 }}>Image</th>
            <th style={{ width: "28%" }}>Project Name</th>
            <th style={{ width: 90 }}>Year</th>
            <th style={{ width: 130 }}>Status</th>
            <th>Sector</th>
            <th>Client</th>
            <th style={{ width: 90, textAlign: "center" }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {projects.map(p => {
            const names  = sectorDisplayNames(p, sectorMap);
            const sector = names.length ? names.join(", ") : "—";
            const year   = (p.project_year?.year   ?? p.projectYear?.year)   ?? "—";
            const status = (p.project_status?.status ?? p.projectStatus?.status) ?? null;
            const client = p.client ?? p.funded_by ?? "N/A";

            return (
              <tr key={p.id}>
                <td>
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="proj-table-img"
                      onError={e => { e.currentTarget.style.display = "none"; }}
                    />
                  ) : (
                    <div className="proj-table-img-placeholder">🏗️</div>
                  )}
                </td>
                <td><strong>{p.name}</strong></td>
                <td style={{ color: T.accentDim, fontWeight: 600, whiteSpace: "nowrap" }}>📅 {year}</td>
                <td><StatusBadge status={status} /></td>
                <td style={{ fontSize: 12.5, color: T.textMuted, maxWidth: 180 }}>{sector}</td>
                <td style={{ fontSize: 13 }}>{client}</td>
                <td style={{ textAlign: "center" }}>
                  <Link to={`/projects/${p.id}`} className="view-btn">View →</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PROJECT CARD — Dark image-overlay card with SVG icons for sector and location
   ───────────────────────────────────────────────────────────────────────── */
function ProjectCard({ project, sectorMap }) {
  const names  = sectorDisplayNames(project, sectorMap);
  const sector = names[0] ?? null;
  const status = (project.project_status?.status ?? project.projectStatus?.status) ?? null;
  const year   = (project.project_year?.year     ?? project.projectYear?.year)     ?? null;
  const desc   = truncateHtml(project.description, 100);
  const cls    = statusClass(status);
  const client = project.client ?? project.funded_by ?? null;

  const progressMap = { ongoing: 75, completed: 100, planned: 35 };
  const pct = progressMap[cls] ?? 65;
  const r = 22; const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="gw-card gw-project-card"
    >
      {/* Full-bleed background image — covers the ENTIRE card, including the footer */}
      <div className="proj-card-img-wrap">
        {project.image_url ? (
          <img
            className="gw-project-img"
            src={project.image_url}
            alt={project.name}
            onError={e => { e.currentTarget.style.display = "none"; }}
          />
        ) : (
          <div className="proj-card-no-img">🏗️</div>
        )}
      </div>

      {/* Localised scrim: left portion behind the text panel, full card height */}
      <div className="proj-card-scrim" />

      {/* Bottom scrim: ensures the footer row stays legible over the image */}
      <div className="proj-card-footer-scrim" />

      {/* ── HERO ZONE: left-aligned content overlay (sizing spacer only) ── */}
      <div className="proj-card-hero">
        {/* Left-aligned content overlay */}
        <div className="proj-card-content">

          <div className="proj-card-main">
            <h3 className="proj-card-title">{project.name}</h3>
            <div className="proj-card-meta-row">
              {sector && (
                <span className="proj-card-meta-item">
                  <span className="proj-card-meta-icon">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                      <path d="M4 8H20M4 8V20H20V8M4 8L8 4H16L20 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M12 12V16M8 12H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </span>
                  <span className="proj-card-meta-label">{sector}</span>
                </span>
              )}
              <span className="proj-card-meta-item">
                <span className="proj-card-meta-icon">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                    <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                  </svg>
                </span>
                <span className="proj-card-meta-label">{client ?? "Bangladesh"}</span>
              </span>
              {year && (
                <span className="proj-card-meta-item">
                  <span className="proj-card-meta-icon">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                      <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M3 9h18" stroke="currentColor" strokeWidth="1.3"/>
                      <path d="M8 2v3M16 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                    </svg>
                  </span>
                  <span className="proj-card-meta-label">{year}</span>
                </span>
              )}
            </div>
            {desc ? <p className="proj-card-desc">{desc}</p> : null}
          </div>
        </div>
      </div>

      {/* ── FOOTER: overlaid directly on the background image, no separate panel ── */}
      <div className="proj-card-footer">
        <span className="proj-card-view-btn">
          View Details →
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {status ? (
            <span className={`sb sb-overlay sb-${cls}`}>{status}</span>
          ) : <span />}
          <div className="proj-card-progress-ring">
            <svg width="52" height="52" viewBox="0 0 52 52">
              <circle className="proj-card-progress-track" cx="26" cy="26" r={r} />
              <circle
                className={`proj-card-progress-bar ${cls}`}
                cx="26" cy="26" r={r}
                strokeDasharray={circ}
                strokeDashoffset={offset}
              />
            </svg>
            <div className="proj-card-progress-label">
              <span className="proj-card-progress-pct">{pct}%</span>
              <span className="proj-card-progress-sublbl">
                {cls === "completed" ? "Done" : cls === "ongoing" ? "Prog." : "Plan"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   CARD VIEW SKELETONS
   ───────────────────────────────────────────────────────────────────────── */
function CardViewSkeletons({ count }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="gw-card" style={{ overflow: "hidden" }}>
      <div className="gw-skeleton" style={{ aspectRatio: "16/10" }} />
      <div style={{ padding: "18px 20px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="gw-skeleton" style={{ height: 14, width: "60%", borderRadius: 6 }} />
        <div className="gw-skeleton" style={{ height: 18, width: "90%", borderRadius: 6 }} />
        <div className="gw-skeleton" style={{ height: 14, width: "100%", borderRadius: 6 }} />
        <div className="gw-skeleton" style={{ height: 14, width: "80%",  borderRadius: 6 }} />
      </div>
    </div>
  ));
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGINATION
   ───────────────────────────────────────────────────────────────────────── */
function Pagination({ current, last, onPage }) {
  if (last <= 1) return null;
  const pages = [];
  for (let i = 1; i <= last; i++) {
    if (i === 1 || i === last || Math.abs(i - current) <= 2) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  return (
    <div style={{
      display: "flex", gap: 6, justifyContent: "center",
      marginTop: "clamp(36px,5vw,56px)", flexWrap: "wrap", alignItems: "center",
    }}>
      <button className="pg-btn" disabled={current === 1} onClick={() => onPage(current - 1)}>← Prev</button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} style={{ padding: "0 6px", color: T.textMuted }}>…</span>
        ) : (
          <button key={p} className={`pg-btn${p === current ? " active" : ""}`} onClick={() => onPage(p)}>{p}</button>
        )
      )}
      <button className="pg-btn" disabled={current === last} onClick={() => onPage(current + 1)}>Next →</button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ERROR / EMPTY
   ───────────────────────────────────────────────────────────────────────── */
function SectionError({ message, onRetry }) {
  return (
    <div style={{ textAlign: "center", padding: "56px 16px" }}>
      <div style={{ fontSize: 36, marginBottom: 14 }}>⚠️</div>
      <p style={{ fontSize: 15, color: T.textSec, marginBottom: 18 }}>{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            padding: "10px 24px", borderRadius: T.radiusSm,
            background: T.accentSubtle, border: "1px solid rgba(31,138,76,0.2)",
            color: T.accentDim, fontWeight: 600, fontSize: 13, cursor: "pointer",
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}

function EmptyState({ hasFilters }) {
  return (
    <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "64px 16px" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🏗️</div>
      <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 20, color: T.textSec, marginBottom: 8 }}>
        {hasFilters ? "No projects match your filters" : "No projects found"}
      </h3>
      <p style={{ fontSize: 14, color: T.textMuted, lineHeight: 1.6 }}>
        {hasFilters
          ? "Try adjusting your search or filter criteria."
          : "Projects will appear here once published."}
      </p>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
   MAIN EXPORT
   ═════════════════════════════════════════════════════════════════════════ */
const PER_PAGE = 12;

export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState(() => ({
    search:    searchParams.get("search") ?? "",
    yearIds:   paramToSet(searchParams.get("years")),
    statusIds: paramToSet(searchParams.get("statuses")),
    sectorIds: paramToSet(searchParams.get("sectors")),
  }));

  const [page,          setPage]          = useState(1);
  const [view,          setView]          = useState("card");
  const [drawerOpen,    setDrawerOpen]    = useState(false);

  useEffect(() => {
    const params = {};
    if (filters.search)         params.search   = filters.search;
    if (filters.yearIds.size)   params.years    = setToParam(filters.yearIds);
    if (filters.statusIds.size) params.statuses = setToParam(filters.statusIds);
    if (filters.sectorIds.size) params.sectors  = setToParam(filters.sectorIds);
    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  const [years,      setYears]      = useState([]);
  const [statuses,   setStatuses]   = useState([]);
  const [sectorList, setSectorList] = useState([]);
  const [sectorMap,  setSectorMap]  = useState({});

  const { data: allData, loading: allLoading } = useFetch(
    "/public/projects",
    "per_page=999&sort_field=created_at&sort_order=desc"
  );
  const allProjects = useMemo(() => allData?.data?.data ?? [], [allData]);

  const yearCounts = useMemo(() => {
    const map = {};
    allProjects.forEach(p => {
      const yId = String(p.projectyear_id ?? "");
      if (yId) map[yId] = (map[yId] ?? 0) + 1;
    });
    return map;
  }, [allProjects]);

  const yearMap = useMemo(() => {
    const m = {};
    allProjects.forEach(p => {
      if (p.projectyear_id && (p.project_year?.year ?? p.projectYear?.year))
        m[String(p.projectyear_id)] = p.project_year?.year ?? p.projectYear?.year;
    });
    years.forEach(y => { m[String(y.id)] = y.year; });
    return m;
  }, [allProjects, years]);

  useEffect(() => {
    const tryFetch = async (url) => {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    };

    (async () => {
      let apiData = null;
      try {
        apiData = await tryFetch(`${API_BASE}/public/project-sectors?per_page=999`);
      } catch {
        try {
          apiData = await tryFetch(`${API_BASE}/project-sectors?per_page=999`);
        } catch { /* fall through */ }
      }

      if (apiData) {
        const list = apiData?.data?.data ?? apiData?.data ?? [];
        if (list.length) {
          const map = {};
          list.forEach(s => { map[String(s.id)] = s.name; });
          setSectorMap(map);
          setSectorList(list.map(s => ({ id: s.id, name: s.name })));
          return;
        }
      }

      if (allProjects.length) {
        const idSet = new Set();
        allProjects.forEach(p => allSectors(p).forEach(id => idSet.add(String(id))));
        const derived = [...idSet]
          .sort((a, b) => Number(a) - Number(b))
          .map(id => ({ id, name: `Sector #${id}` }));
        setSectorList(derived);
        const map = {};
        derived.forEach(s => { map[s.id] = s.name; });
        setSectorMap(map);
      }
    })();
  }, [allProjects]);

  useEffect(() => {
    Promise.allSettled([
      fetch(`${API_BASE}/public/projects/years`,    { headers: { Accept: "application/json" } }).then(r => r.ok ? r.json() : null),
      fetch(`${API_BASE}/public/projects/statuses`, { headers: { Accept: "application/json" } }).then(r => r.ok ? r.json() : null),
    ]).then(([yr, st]) => {
      if (yr.status === "fulfilled" && yr.value?.data?.length) setYears(yr.value.data);
      if (st.status === "fulfilled" && st.value?.data?.length) setStatuses(st.value.data);
    });
  }, []);

  useEffect(() => {
    if (allProjects.length === 0) return;
    if (years.length === 0) {
      const yMap = {};
      allProjects.forEach(p => {
        if (p.projectyear_id && (p.project_year?.year ?? p.projectYear?.year))
          yMap[p.projectyear_id] = { id: p.projectyear_id, year: p.project_year?.year ?? p.projectYear?.year };
      });
      setYears(Object.values(yMap).sort((a, b) => Number(b.year) - Number(a.year)));
    }
    if (statuses.length === 0) {
      const sMap = {};
      allProjects.forEach(p => {
        if (p.projectstatus_id && (p.project_status?.status ?? p.projectStatus?.status))
          sMap[p.projectstatus_id] = { id: p.projectstatus_id, status: p.project_status?.status ?? p.projectStatus.status };
      });
      setStatuses(Object.values(sMap));
    }
  }, [allProjects, years.length, statuses.length]);

  const debouncedSearch = useDebounce(filters.search, 400);

  const projParams = useMemo(() => {
    const parts = [
      `per_page=${PER_PAGE}`,
      `page=${page}`,
      `sort_field=created_at`,
      `sort_order=desc`,
    ];
    if (debouncedSearch)         parts.push(`search=${encodeURIComponent(debouncedSearch)}`);
    if (filters.yearIds.size)    parts.push(`projectyear_ids=${setToParam(filters.yearIds)}`);
    if (filters.statusIds.size)  parts.push(`projectstatus_ids=${setToParam(filters.statusIds)}`);
    if (filters.sectorIds.size)  parts.push(`projectsector_ids=${setToParam(filters.sectorIds)}`);
    return parts.join("&");
  }, [page, debouncedSearch, filters.yearIds, filters.statusIds, filters.sectorIds]);

  const { data: projData, loading: projLoading, error: projError, retry } = useFetch("/public/projects", projParams);

  const projects = useMemo(() => projData?.data?.data ?? [], [projData]);
  const totalItems  = projData?.data?.total       ?? 0;
  const lastPage    = projData?.data?.last_page    ?? 1;
  const currentPage = projData?.data?.current_page ?? 1;

  useEffect(() => { setPage(1); }, [filters]);

  const handleChangeSet = useCallback((key, newSet) => {
    setFilters(f => ({ ...f, [key]: newSet }));
  }, []);

  const handleChangeSearch = useCallback((value) => {
    setFilters(f => ({ ...f, search: value }));
  }, []);

  const removeFromSet = useCallback((key, id) => {
    setFilters(f => {
      const next = new Set(f[key]);
      next.delete(String(id));
      return { ...f, [key]: next };
    });
  }, []);

  const handleYearSliderToggle = useCallback((yearId) => {
    if (yearId === null) {
      setFilters(f => ({ ...f, yearIds: new Set() }));
    } else {
      setFilters(f => {
        const next = new Set(f.yearIds);
        if (next.has(String(yearId))) next.delete(String(yearId));
        else next.add(String(yearId));
        return { ...f, yearIds: next };
      });
    }
  }, []);

  const handleReset = useCallback(() => {
    setFilters({ search: "", yearIds: new Set(), statusIds: new Set(), sectorIds: new Set() });
    setPage(1);
  }, []);

  const hasFilters = !!(filters.search || filters.yearIds.size > 0 || filters.statusIds.size > 0 || filters.sectorIds.size > 0);
  const totalActiveFilters = filters.yearIds.size + filters.statusIds.size + filters.sectorIds.size + (filters.search ? 1 : 0);

  const headingRef    = useReveal();

  const filterHandlers = {
    onChangeSet:    handleChangeSet,
    onChangeSearch: handleChangeSearch,
    onRemoveYear:   (id) => removeFromSet("yearIds", id),
    onRemoveStatus: (id) => removeFromSet("statusIds", id),
    onRemoveSector: (id) => removeFromSet("sectorIds", id),
    onRemoveSearch: () => handleChangeSearch(""),
    onReset:        handleReset,
    years,
    statuses,
    sectorList,
  };

  return (
    <>
      <PageStyles />

      <section className="proj-hero">
        <div className="gw-container" style={{ width: "100%" }}>
          <div className="proj-hero-inner">
            <div className="proj-hero-left">
              <div className="proj-hero-eyebrow">
                <span className="proj-hero-eyebrow-line" />
                Our Impact
              </div>
              <h1 className="proj-hero-title">
                Transforming Ideas<br />
                Into <span className="proj-hero-title-accent">Real World Impact</span>
              </h1>
              <p className="proj-hero-sub">
                Explore our diverse portfolio of projects delivered across sectors and years.
              </p>
            </div>

            <div className="proj-hero-right">
              <div className="proj-hero-birds">
                <svg width="52" height="24" viewBox="0 0 52 24" fill="none" opacity="0.35">
                  <path d="M2 12C4 9 7 8 9 10" stroke="#475a52" strokeWidth="1.1" strokeLinecap="round" fill="none"/>
                  <path d="M13 7C15 4 18 3 20 5" stroke="#475a52" strokeWidth="1.1" strokeLinecap="round" fill="none"/>
                  <path d="M25 3C27 1 30 1 32 3" stroke="#475a52" strokeWidth="1.1" strokeLinecap="round" fill="none"/>
                  <path d="M37 8C39 5 42 5 44 7" stroke="#475a52" strokeWidth="1.1" strokeLinecap="round" fill="none"/>
                </svg>
              </div>
              <div className="proj-hero-img-frame">
                <img
                  src={heroImage}
                  alt="Projects — transforming ideas into real world impact"
                  onError={e => {
                    e.currentTarget.style.display = "none";
                    e.currentTarget.nextSibling && (e.currentTarget.nextSibling.style.display = "flex");
                  }}
                />
                <div className="proj-hero-img-fallback" style={{ display: "none" }}>
                  <svg width="100%" height="100%" viewBox="0 0 520 240" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs><linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d6eade"/><stop offset="1" stopColor="#b5d4bc"/></linearGradient></defs>
                    <rect width="520" height="240" fill="url(#sky2)"/>
                    <rect x="30" y="120" width="50" height="120" fill="#8ab899" opacity="0.7" rx="3"/>
                    <rect x="110" y="80" width="60" height="160" fill="#5a9470" opacity="0.9" rx="3"/>
                    <rect x="190" y="110" width="55" height="130" fill="#7ab08a" opacity="0.8" rx="3"/>
                    <rect x="260" y="85" width="70" height="155" fill="#4e8a63" opacity="0.9" rx="3"/>
                    <rect x="345" y="105" width="50" height="135" fill="#6da380" opacity="0.8" rx="3"/>
                    <rect x="410" y="90" width="60" height="150" fill="#5a9470" opacity="0.85" rx="3"/>
                    <circle cx="85" cy="155" r="20" fill="#2d7a4a" opacity="0.85"/>
                    <circle cx="158" cy="158" r="16" fill="#388a56" opacity="0.8"/>
                    <circle cx="240" cy="160" r="18" fill="#2d7a4a" opacity="0.8"/>
                    <circle cx="380" cy="154" r="14" fill="#388a56" opacity="0.75"/>
                    <circle cx="470" cy="152" r="18" fill="#2d7a4a" opacity="0.8"/>
                    <rect y="195" width="520" height="45" fill="#4a7c5c" opacity="0.4"/>
                  </svg>
                </div>
              </div>
              <div className="proj-hero-badge">
                <div className="proj-hero-badge-icon">
                  <svg width="17" height="17" viewBox="0 0 20 20" fill="none"><rect x="2" y="4" width="16" height="13" rx="2" stroke={T.accent} strokeWidth="1.5"/><path d="M6 4V3a1 1 0 012 0v1M12 4V3a1 1 0 012 0v1" stroke={T.accent} strokeWidth="1.3" strokeLinecap="round"/><path d="M2 8.5h16" stroke={T.accent} strokeWidth="1.2"/><circle cx="6.5" cy="13" r="1.2" fill={T.accent}/><circle cx="10" cy="13" r="1.2" fill={T.accent}/><circle cx="13.5" cy="13" r="1.2" fill={T.accent}/></svg>
                </div>
                <div>
                  <div className="proj-hero-badge-num">{allLoading ? "…" : allProjects.length || "190"}+</div>
                  <div className="proj-hero-badge-lbl">Total Projects</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ background: T.bgDeep }}>
        <div className="container" style={{ padding: "32px clamp(16px, 8vw, 140px)", width: "100%", maxWidth: "1560px", marginInline: "auto" }}>

          {!allLoading && Object.keys(yearCounts).length > 0 && (
            <div style={{ animation: "gw-fade-up 0.55s ease both" }}>
              <YearSummarySlider
                yearCounts={yearCounts}
                activeYearIds={filters.yearIds}
                onYearToggle={handleYearSliderToggle}
                yearMap={yearMap}
              />
            </div>
          )}

          {allLoading && (
            <div style={{ marginBottom: "clamp(24px,4vw,40px)" }}>
              <div className="gw-skeleton" style={{ width: 200, height: 16, marginBottom: 18, borderRadius: 6 }} />
              <div className="year-skel-row">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="gw-skeleton" style={{ width: 152, minWidth: 140, height: 108, borderRadius: 14, flexShrink: 0 }} />
                ))}
              </div>
            </div>
          )}

          <button className="mobile-filter-trigger" onClick={() => setDrawerOpen(true)}>
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M1 3h13M3 7.5h9M5.5 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
              Filter Projects
            </span>
            {totalActiveFilters > 0 && (
              <span className="mobile-filter-trigger-badge">{totalActiveFilters} active</span>
            )}
            <span style={{ marginLeft: "auto", opacity: 0.8, fontSize: 12 }}>▼</span>
          </button>

          <FilterPanel filters={filters} {...filterHandlers} />

          <div className="gw-reveal proj-heading-row" ref={headingRef}>
            <div className="proj-heading-left">
              <div className="proj-section-eyebrow">
                <span className="proj-section-eyebrow-line" />
                Browse Portfolio
              </div>
              <h2 style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(22px,3.2vw,36px)",
                lineHeight: 1.15, letterSpacing: "-0.02em", color: T.textPrimary,
                display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
              }}>
                All Projects
                {!projLoading && (
                  <span className="proj-count-badge">
                    {totalItems} Project{totalItems !== 1 ? "s" : ""}
                  </span>
                )}
              </h2>
            </div>

            <div className="proj-heading-right">
              {hasFilters && (
                <span style={{ fontSize: 12, color: T.textMuted, whiteSpace: "nowrap" }}>
                  {totalActiveFilters} filter{totalActiveFilters !== 1 ? "s" : ""} active
                </span>
              )}
              <div className="view-tabs">
                <button className={`view-tab${view === "table" ? " active" : ""}`} onClick={() => setView("table")}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="12" height="2.5" rx="0.8" fill="currentColor" opacity="0.8"/><rect x="1" y="5.5" width="12" height="2.5" rx="0.8" fill="currentColor" opacity="0.8"/><rect x="1" y="10" width="12" height="2.5" rx="0.8" fill="currentColor" opacity="0.8"/></svg>
                  Table View
                </button>
                <button className={`view-tab${view === "card"  ? " active" : ""}`} onClick={() => setView("card")}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/><rect x="7.5" y="1" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/><rect x="1" y="7.5" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/><rect x="7.5" y="7.5" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/></svg>
                  Card View
                </button>
              </div>
            </div>
          </div>

          {projError ? (
            <SectionError message="Could not load projects. Please check your connection." onRetry={retry} />
          ) : (
            <>
              {view === "table" && (
                projLoading ? (
                  <div style={{ padding: "32px 0" }}>
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="gw-skeleton" style={{ height: 52, marginBottom: 7, borderRadius: 8 }} />
                    ))}
                  </div>
                ) : projects.length === 0 ? (
                  <EmptyState hasFilters={hasFilters} />
                ) : (
                  <TableView projects={projects} sectorMap={sectorMap} />
                )
              )}

              {view === "card" && (
                <div className="proj-card-grid">
                  {projLoading
                    ? <CardViewSkeletons count={PER_PAGE} />
                    : projects.length === 0
                      ? <EmptyState hasFilters={hasFilters} />
                      : projects.map(p => (
                          <ProjectCard key={p.id} project={p} sectorMap={sectorMap} />
                        ))
                  }
                </div>
              )}

              {!projLoading && !projError && (
                <Pagination current={currentPage} last={lastPage} onPage={setPage} />
              )}
            </>
          )}
        </div>
      </section>

      <button className="filter-fab" onClick={() => setDrawerOpen(true)}>
        <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M1 3h13M3 7.5h9M5.5 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        Filters
        {totalActiveFilters > 0 && (
          <span className="filter-fab-badge">{totalActiveFilters}</span>
        )}
      </button>

      <MobileFilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filters={filters}
        {...filterHandlers}
      />
    </>
  );
}