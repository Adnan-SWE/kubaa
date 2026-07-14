/**
 * ActivityDetails.jsx — KUBAA Activity Details Page
 *
 * REDESIGNED LAYOUT (2026-06-24):
 *   - PageTitle (from Committee) added at the very top
 *   - Existing hero section preserved below
 *   - Full‑width article section (body + sticky sidebar)
 *   - Related Activities, Prev/Next navigation unchanged
 *   - All original data fetching and logic remain untouched
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import PageTitle from "./components/PageTitle";
import Breadcrumb from "./components/Breadcrumb";

/* ─── CONFIG ────────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── DESIGN TOKENS — identical to EventDetails / ActivitiesPage ─────────── */
const T = {
  bg:           "#f8fafc",
  bgDeep:       "#ffffff",
  surfaceHigh:  "#f1f9f0",
  border:       "rgba(0,0,0,0.06)",
  borderMid:    "rgba(0,0,0,0.12)",

  navy:         "#1a2a3a",
  navyMid:      "#0a3b5c",

  accent:       "#f39c12",
  accentDim:    "#d68910",
  accentGlow:   "rgba(243,156,18,0.22)",
  accentSubtle: "rgba(243,156,18,0.08)",

  green:        "#27ae60",
  greenDim:     "#1e8449",
  greenGlow:    "rgba(39,174,96,0.20)",

  blue:         "#3498db",
  blueDim:      "#2e86c1",
  blueGlow:     "rgba(52,152,219,0.20)",

  textPrimary:  "#1e293b",
  textSec:      "#475569",
  textMuted:    "#94a3b8",

  font:         "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─── HELPERS ───────────────────────────────────────────────────────────── */
const fmtDate = (raw) => {
  if (!raw) return "";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });
};

const fmtDateShort = (raw) => {
  if (!raw) return "";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
};

const stripHtml = (html) =>
  html ? html.replace(/<[^>]*>/g, "").trim() : "";

const readingTime = (html) => {
  const words = stripHtml(html || "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
};

/* ─── SVG ICONS ──────────────────────────────────────────────────────────── */
const Ico = ({ size = 16, children }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round"
    style={{ display: "block", flexShrink: 0 }}
  >
    {children}
  </svg>
);

const Icons = {
  calendar:  <Ico><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></Ico>,
  clock:     <Ico><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></Ico>,
  arrow:     <Ico size={14}><path d="M5 12h14M12 5l7 7-7 7"/></Ico>,
  arrowLeft: <Ico size={14}><path d="M19 12H5M12 19l-7-7 7-7"/></Ico>,
  activity:  <Ico size={36}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></Ico>,
  back:      <Ico size={15}><path d="M19 12H5M12 19l-7-7 7-7"/></Ico>,
  home:      <Ico size={14}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></Ico>,
  link:      <Ico size={15}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></Ico>,
  check:     <Ico size={13}><polyline points="20 6 9 17 4 12"/></Ico>,
  tag:       <Ico size={18}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" strokeLinejoin="round"/><circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none"/></Ico>,
  star:      <Ico size={16}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></Ico>,
  bookOpen:  <Ico size={24}><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" strokeLinejoin="round"/></Ico>,
};

/* ─── SCROLL REVEAL ──────────────────────────────────────────────────────── */
function useReveal(threshold = 0.08) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      el.classList.add("ad-visible");
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add("ad-visible"); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  });
  return ref;
}

/* ─── DATA HOOKS — UNCHANGED ─────────────────────────────────────────────── */
function useActivity(id) {
  const [activity, setActivity] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  const load = useCallback(async () => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/public/activities/${id}`, {
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) {
        setActivity(null);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setActivity(json.data ?? json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  return { activity, loading, error };
}

function useRelatedActivities(currentId) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!currentId) return;
    fetch(
      `${API_BASE}/public/activities?per_page=4&sort_field=activities_date&sort_order=desc`,
      { headers: { Accept: "application/json" } }
    )
      .then((r) => r.json())
      .then((json) => {
        const all = Array.isArray(json.data) ? json.data : [];
        setItems(all.filter((a) => a.id !== currentId).slice(0, 3));
      })
      .catch(() => {});
  }, [currentId]);

  return items;
}

/* ─── PAGE STYLES ────────────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');
    *, *::before, *::after { box-sizing: border-box; }
    a { text-decoration: none; color: inherit; }

    /* ── Wrapper ── */
    .ad-wrap {
      font-family: ${T.font};
      background: ${T.bg};
      color: ${T.textPrimary};
      -webkit-font-smoothing: antialiased;
      min-height: 100vh;
    }

    /* ── Container ── */
    .ad-c {
      width: 100%;
      max-width: 1220px;
      margin: 0 auto;
      padding: 0 clamp(16px, 4.5vw, 60px);
    }

    /* ── Scroll reveal (for sections) ── */
    .ad-r {
      opacity: 0;
      transform: translateY(16px);
      transition: opacity 0.5s ease, transform 0.5s ease;
    }
    .ad-r.ad-visible { opacity: 1; transform: translateY(0); }
    @media (prefers-reduced-motion: reduce) {
      .ad-r { transition: none; opacity: 1; transform: none; }
    }

    /* ── PageTitle reveal (from Committee) ── */
    .og-fade {
      opacity: 0;
      transform: translateY(14px);
      transition: opacity 0.42s ease, transform 0.42s ease;
    }
    .og-fade.og-vis { opacity: 1; transform: translateY(0); }

    /* ── Hero (unchanged) ── */
    .ad-hero {
      background: ${T.bgDeep};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0,0,0,0.06);
      margin-bottom: clamp(24px, 3vw, 40px);
      border: 1px solid ${T.border};
    }
    .ad-hero-inner-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0;
    }
    .ad-hero-image-wrap {
      position: relative;
      min-height: 320px;
      background: ${T.surfaceHigh};
      overflow: hidden;
    }
    .ad-hero-image {
      position: absolute;
      inset: 0;
      background-size: cover;
      background-position: center;
      transition: transform 0.5s ease;
    }
    .ad-hero:hover .ad-hero-image { transform: scale(1.03); }
    .ad-hero-image-placeholder {
      width: 100%; height: 100%;
      background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(52,152,219,0.08));
      display: flex; align-items: center; justify-content: center;
    }
    .ad-hero-ph-icon { opacity: 0.12; color: ${T.accent}; }

    .ad-hero-info {
      padding: clamp(24px, 3vw, 40px);
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: ${T.bgDeep};
    }
    .ad-hero-top-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 4px;
    }
    .ad-hero-badges {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .ad-cat-badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 11px; font-weight: 700; letter-spacing: 0.4px;
      color: ${T.accent};
      background: rgba(243,156,18,0.10);
      border: 1px solid rgba(243,156,18,0.25);
    }
    .ad-featured-badge {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 11px; font-weight: 700; letter-spacing: 0.4px;
      color: ${T.green};
      background: rgba(39,174,96,0.10);
      border: 1px solid rgba(39,174,96,0.25);
    }
    .ad-back-link {
      display: inline-flex; align-items: center; gap: 8px;
      font-size: 13px; font-weight: 600;
      color: ${T.textMuted};
      text-decoration: none;
      transition: color 0.2s, gap 0.18s;
      margin-left: auto;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid ${T.border};
      white-space: nowrap;
    }
    .ad-back-link:hover { color: ${T.textPrimary}; gap: 11px; border-color: ${T.borderMid}; }

    .ad-hero-title {
      font-size: clamp(20px, 3vw, 32px);
      font-weight: 800; line-height: 1.18;
      letter-spacing: -0.02em;
      color: ${T.textPrimary};
      margin-bottom: 4px;
      font-family: ${T.font};
    }

    .ad-hero-info-cards {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }
    .ad-hero-info-card {
      display: flex; align-items: center; gap: 14px;
      background: ${T.bg};
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid ${T.border};
    }
    .ad-hero-info-icon {
      width: 36px; height: 36px;
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .ad-hero-info-label {
      font-size: 10px; font-weight: 700;
      letter-spacing: 0.8px; text-transform: uppercase;
      color: ${T.textMuted};
    }
    .ad-hero-info-value {
      font-size: 14px; font-weight: 700;
      color: ${T.textPrimary};
    }

    /* ══════════════════════════════════════════
       ARTICLE SECTION  (body + sidebar)
    ══════════════════════════════════════════ */
    .ad-article-section {
      padding: clamp(24px, 4vw, 48px) 0 clamp(40px, 6vw, 72px);
      background: ${T.bg};
    }
    .ad-article-layout {
      display: grid;
      grid-template-columns: 1fr 288px;
      gap: clamp(24px, 3.5vw, 44px);
      align-items: start;
    }

    /* Main body card */
    .ad-article-body {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(22px, 3.5vw, 44px);
      min-width: 0;
    }

    .ad-body-header {
      display: flex; align-items: center; gap: 16px;
      margin-bottom: 16px;
    }
    .ad-body-icon {
      width: 48px; height: 48px; border-radius: 14px;
      background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(243,156,18,0.15));
      display: flex; align-items: center; justify-content: center;
      color: ${T.accent}; flex-shrink: 0;
    }
    .ad-body-eyebrow {
      font-size: 11px; font-weight: 800;
      letter-spacing: 2px; text-transform: uppercase;
      color: ${T.textMuted}; margin-bottom: 3px;
      font-family: ${T.font};
    }
    .ad-body-heading {
      font-size: clamp(18px, 2.4vw, 24px); font-weight: 800;
      letter-spacing: -0.02em; color: ${T.textPrimary};
      line-height: 1.2; font-family: ${T.font}; margin: 0;
    }
    .ad-body-divider {
      height: 2px; width: 60px;
      background: ${T.accent}; border-radius: 2px;
      margin-bottom: 24px;
    }

    .ad-article-content {
      font-size: clamp(14px, 1.35vw, 15.5px);
      color: ${T.textSec};
      line-height: 1.82;
    }
    .ad-article-content p { margin: 0 0 1.1em; }
    .ad-article-content h1,
    .ad-article-content h2,
    .ad-article-content h3,
    .ad-article-content h4 {
      font-size: clamp(16px, 1.9vw, 21px);
      font-weight: 800; color: ${T.textPrimary};
      letter-spacing: -0.014em; line-height: 1.28;
      margin: clamp(22px, 2.8vw, 34px) 0 clamp(10px, 1.4vw, 14px);
      padding-left: 13px; border-left: 3px solid ${T.accent};
    }
    .ad-article-content ul,
    .ad-article-content ol { margin: 0 0 1em 1.4em; padding: 0; }
    .ad-article-content li { margin-bottom: 0.45em; }
    .ad-article-content blockquote {
      margin: clamp(20px, 2.8vw, 32px) 0;
      padding: clamp(18px, 2.2vw, 26px) clamp(18px, 2.8vw, 30px);
      background: ${T.accentSubtle};
      border-left: 4px solid ${T.accent};
      border-radius: 0 ${T.radius} ${T.radius} 0;
      font-style: italic; color: ${T.textPrimary};
    }
    .ad-article-content img {
      max-width: 100%; border-radius: ${T.radiusSm}; margin: 12px 0;
    }
    .ad-article-content a { color: ${T.accent}; }

    /* ── Sidebar ── */
    .ad-sidebar {
      display: flex; flex-direction: column; gap: 16px;
      position: sticky; top: calc(var(--header-h, 72px) + 20px); min-width: 0;
    }
    .ad-sidebar-card {
      background: ${T.bgDeep}; border: 1px solid ${T.border};
      border-radius: ${T.radius}; overflow: hidden;
    }
    .ad-sidebar-card-hd {
      padding: 12px 16px; border-bottom: 1px solid ${T.border};
      font-size: 11px; font-weight: 700; letter-spacing: 1.1px;
      text-transform: uppercase; color: ${T.textMuted}; background: ${T.bg};
    }
    .ad-info-row {
      display: flex; align-items: flex-start; gap: 10px;
      padding: 11px 14px; border-bottom: 1px solid ${T.border};
    }
    .ad-info-row:last-child { border-bottom: none; }
    .ad-info-icon {
      width: 30px; height: 30px; flex-shrink: 0;
      border-radius: 8px; background: ${T.accentSubtle};
      display: flex; align-items: center; justify-content: center;
      color: ${T.accent};
    }
    .ad-info-label {
      font-size: 10.5px; font-weight: 700; letter-spacing: 0.8px;
      text-transform: uppercase; color: ${T.textMuted}; margin-bottom: 3px;
    }
    .ad-info-value {
      font-size: 13px; font-weight: 600; color: ${T.textPrimary};
    }
    .ad-share-buttons { display: flex; flex-direction: column; gap: 7px; padding: 14px; }
    .ad-share-btn {
      display: flex; align-items: center; gap: 10px;
      padding: 9px 13px; border-radius: ${T.radiusSm};
      border: 1.5px solid ${T.border}; background: transparent;
      font-family: ${T.font}; font-size: 13px; font-weight: 600;
      color: ${T.textSec}; cursor: pointer; transition: all 0.18s;
      width: 100%; text-align: left; min-height: 40px;
    }
    .ad-share-btn-icon {
      width: 26px; height: 26px; border-radius: 6px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; font-size: 12px; font-weight: 800;
    }
    .ad-share-btn:hover { transform: translateX(3px); border-color: ${T.borderMid}; }
    .ad-copy-btn {
      display: flex; align-items: center; justify-content: center;
      gap: 6px; width: 100%; margin-top: 8px; padding: 9px 14px;
      border-radius: ${T.radiusSm}; border: 1.5px solid ${T.border};
      background: ${T.bg}; font-family: ${T.font}; font-size: 12.5px;
      font-weight: 700; color: ${T.textSec}; cursor: pointer;
      transition: all 0.18s; min-height: 38px;
    }
    .ad-copy-btn:hover {
      background: ${T.accentSubtle}; color: ${T.accentDim};
      border-color: rgba(243,156,18,0.3);
    }

    /* ══════════════════════════════════════════
       RELATED ACTIVITIES
    ══════════════════════════════════════════ */
    .ad-related-section {
      padding: clamp(36px, 5vw, 64px) 0 clamp(40px, 6vw, 72px);
      background: ${T.bgDeep}; border-top: 1px solid ${T.border};
    }
    .ad-section-label {
      display: flex; align-items: center; gap: 9px; margin-bottom: 6px;
    }
    .ad-section-label-bar {
      display: block; width: 4px; height: 17px; border-radius: 2px;
      background: linear-gradient(180deg, ${T.accent} 0%, ${T.green} 100%);
      flex-shrink: 0;
    }
    .ad-section-label-text {
      font-size: 11px; font-weight: 700; letter-spacing: 1.3px;
      text-transform: uppercase; color: ${T.accent};
    }
    .ad-section-heading-row {
      display: flex; align-items: flex-end; justify-content: space-between;
      flex-wrap: wrap; gap: 12px; margin-bottom: clamp(18px, 2.5vw, 28px);
    }
    .ad-section-title {
      font-size: clamp(19px, 2.4vw, 27px); font-weight: 800;
      color: ${T.textPrimary}; letter-spacing: -0.02em; line-height: 1.22; margin: 0;
    }
    .ad-related-grid {
      display: grid; grid-template-columns: repeat(3, 1fr);
      gap: clamp(12px, 2vw, 22px);
    }
    .ad-related-card {
      background: ${T.bg}; border: 1px solid ${T.border};
      border-radius: ${T.radiusLg}; overflow: hidden;
      display: flex; flex-direction: column;
      transition: box-shadow 0.22s, transform 0.22s, border-color 0.22s;
      text-decoration: none; color: inherit;
    }
    .ad-related-card:hover {
      box-shadow: 0 8px 28px rgba(0,0,0,0.08); transform: translateY(-3px);
      border-color: ${T.borderMid};
    }
    .ad-related-thumb {
      height: 120px;
      background: linear-gradient(135deg, ${T.navy} 0%, #1f3a50 100%);
      display: flex; align-items: center; justify-content: center;
      overflow: hidden; flex-shrink: 0;
    }
    .ad-related-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .ad-related-thumb-icon { opacity: 0.13; }
    .ad-related-body {
      padding: clamp(14px, 1.8vw, 20px); display: flex; flex-direction: column;
      gap: 9px; flex: 1; min-width: 0;
    }
    .ad-related-meta {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .ad-related-date {
      display: flex; align-items: center; gap: 4px;
      font-size: 11.5px; color: ${T.textMuted}; white-space: nowrap;
    }
    .ad-related-title {
      font-size: clamp(13.5px, 1.4vw, 15px); font-weight: 800;
      color: ${T.textPrimary}; line-height: 1.32; letter-spacing: -0.01em;
      display: -webkit-box; -webkit-line-clamp: 2;
      -webkit-box-orient: vertical; overflow: hidden; margin: 0;
    }
    .ad-related-excerpt {
      font-size: 13px; color: ${T.textSec}; line-height: 1.65;
      display: -webkit-box; -webkit-line-clamp: 3;
      -webkit-box-orient: vertical; overflow: hidden; margin: 0;
    }
    .ad-related-link {
      display: inline-flex; align-items: center; gap: 5px; margin-top: auto;
      font-size: 12px; font-weight: 700; color: ${T.accentDim};
      letter-spacing: 0.4px; text-decoration: none; transition: gap 0.18s;
    }
    .ad-related-link:hover { gap: 9px; }

    /* ══════════════════════════════════════════
       PREV / NEXT NAVIGATION
    ══════════════════════════════════════════ */
    .ad-nav-section {
      padding: clamp(24px, 3.5vw, 40px) 0;
      background: ${T.bg}; border-top: 1px solid ${T.border};
    }
    .ad-nav-row {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: clamp(12px, 2vw, 24px);
      align-items: center;
    }
    .ad-nav-card {
      display: flex; align-items: center; gap: 14px;
      padding: 16px 18px;
      background: ${T.bgDeep}; border: 1.5px solid ${T.border};
      border-radius: ${T.radius}; text-decoration: none;
      transition: border-color 0.18s, box-shadow 0.18s;
    }
    .ad-nav-card:hover {
      border-color: ${T.accent};
      box-shadow: 0 4px 16px ${T.accentGlow};
    }
    .ad-nav-card-next { flex-direction: row-reverse; }
    .ad-nav-icon-wrap {
      width: 32px; height: 32px; flex-shrink: 0;
      border-radius: 8px; background: ${T.accentSubtle};
      display: flex; align-items: center; justify-content: center;
      color: ${T.accent};
    }
    .ad-nav-text { min-width: 0; }
    .ad-nav-dir {
      font-size: 10.5px; font-weight: 700; letter-spacing: 0.8px;
      text-transform: uppercase; color: ${T.textMuted}; margin-bottom: 3px;
    }
    .ad-nav-title {
      font-size: 13px; font-weight: 700; color: ${T.textPrimary};
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px;
    }
    .ad-nav-back {
      display: flex; align-items: center; justify-content: center; gap: 5px;
      background: none; border: 1.5px solid ${T.border};
      border-radius: ${T.radius}; padding: 14px 16px;
      font-family: ${T.font}; font-size: 11.5px; font-weight: 700;
      letter-spacing: 0.5px; text-transform: uppercase;
      color: ${T.textMuted}; cursor: pointer;
      text-decoration: none; transition: all 0.18s; white-space: nowrap;
    }
    .ad-nav-back:hover {
      border-color: ${T.accent}; color: ${T.accentDim};
      background: ${T.accentSubtle};
    }

    /* ══════════════════════════════════════════
       NOT FOUND / ERROR STATES
    ══════════════════════════════════════════ */
    .ad-not-found {
      min-height: 60vh;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 14px; padding: 80px 24px; text-align: center;
    }
    .ad-not-found h2 {
      font-size: 24px; font-weight: 800; color: ${T.textPrimary};
      font-family: ${T.font}; margin: 0;
    }
    .ad-not-found p {
      font-size: 14.5px; color: ${T.textMuted};
      max-width: 360px; margin: 0;
    }
    .ad-btn-primary {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 13px 24px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.font}; font-size: 14px; font-weight: 700;
      border-radius: ${T.radiusSm}; border: none; text-decoration: none; cursor: pointer;
      transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
      min-height: 44px; letter-spacing: 0.2px;
      box-shadow: 0 2px 12px ${T.accentGlow};
      margin-top: 4px;
    }
    .ad-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 6px 22px ${T.accentGlow};
    }
    .ad-btn-primary:active { transform: translateY(0); }

    /* ══════════════════════════════════════════
       SKELETON
    ══════════════════════════════════════════ */
    @keyframes ad-shimmer {
      0%   { background-position: -500px 0; }
      100% { background-position:  500px 0; }
    }
    .ad-skel {
      border-radius: 8px;
      background: linear-gradient(90deg, ${T.surfaceHigh} 25%, ${T.bgDeep} 50%, ${T.surfaceHigh} 75%);
      background-size: 1000px 100%;
      animation: ad-shimmer 1.4s infinite linear;
    }

    /* ══════════════════════════════════════════
       RESPONSIVE BREAKPOINTS
    ══════════════════════════════════════════ */
    @media (max-width: 860px) {
      .ad-hero-inner-grid { grid-template-columns: 1fr; }
      .ad-hero-image-wrap { min-height: 240px; }
      .ad-article-layout { grid-template-columns: 1fr; }
      .ad-sidebar { position: static; }
      .ad-related-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 640px) {
      .ad-nav-row { grid-template-columns: 1fr 1fr; }
      .ad-nav-back { display: none; }
      .ad-hero-info-cards { gap: 8px; }
      .ad-hero-info-card { padding: 10px 14px; }
      .ad-back-link { font-size: 12px; padding: 4px 10px; }
    }
    @media (max-width: 540px) {
      .ad-related-grid { grid-template-columns: 1fr; }
    }
  `}</style>
);

/* ─── HERO — unchanged ───────────────────────────────────────────────────── */
function ActivityHero({ activity }) {
  const rt = readingTime(activity.details);
  const displayDate = fmtDate(activity.date);

  const infoItems = [
    displayDate && {
      icon: Icons.calendar,
      label: "Date",
      value: displayDate,
      iconBg: "rgba(243,156,18,0.10)",
      iconColor: T.accent,
    },
    rt > 0 && {
      icon: Icons.clock,
      label: "Reading Time",
      value: `${rt} min read`,
      iconBg: "rgba(52,152,219,0.10)",
      iconColor: T.blue,
    },
    activity.on_homepage && {
      icon: Icons.star,
      label: "Featured",
      value: "Featured Activity",
      iconBg: "rgba(39,174,96,0.10)",
      iconColor: T.green,
    },
  ].filter(Boolean);

  return (
    <section className="ad-hero">
      <div className="ad-hero-inner-grid">
        <div className="ad-hero-image-wrap">
          {activity.image_url ? (
            <div
              className="ad-hero-image"
              style={{ backgroundImage: `url(${activity.image_url})` }}
              role="img"
              aria-label={activity.title}
            />
          ) : (
            <div className="ad-hero-image-placeholder">
              <div className="ad-hero-ph-icon">{Icons.activity}</div>
            </div>
          )}
        </div>
        <div className="ad-hero-info">
          <div className="ad-hero-top-row">
            <div className="ad-hero-badges">
              <span className="ad-cat-badge">{Icons.tag} Activity</span>
              {activity.on_homepage && (
                <span className="ad-featured-badge">{Icons.star} Featured</span>
              )}
            </div>
            <Link to="/activities" className="ad-back-link">
              {Icons.arrowLeft} Back to Activities
            </Link>
          </div>
          <h1 className="ad-hero-title">{activity.title}</h1>
          {infoItems.length > 0 && (
            <div className="ad-hero-info-cards">
              {infoItems.map((it, i) => (
                <div key={i} className="ad-hero-info-card">
                  <div
                    className="ad-hero-info-icon"
                    style={{ background: it.iconBg, color: it.iconColor }}
                  >
                    {it.icon}
                  </div>
                  <div>
                    <div className="ad-hero-info-label">{it.label}</div>
                    <div className="ad-hero-info-value" style={{ color: it.iconColor }}>
                      {it.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ─── ARTICLE BODY + SIDEBAR ─────────────────────────────────────────────── */
function ActivitySection({ activity }) {
  const ref = useReveal();

  return (
    <section className="ad-article-section">
      <div className="ad-c">
        <div className="ad-article-layout ad-r" ref={ref}>
          <div className="ad-article-body">
            <div className="ad-body-header">
              <div className="ad-body-icon">{Icons.bookOpen}</div>
              <div>
                <p className="ad-body-eyebrow">About This Activity</p>
                <h2 className="ad-body-heading">Activity Details</h2>
              </div>
            </div>
            <div className="ad-body-divider" />
            {activity.details ? (
              <div
                className="ad-article-content"
                dangerouslySetInnerHTML={{ __html: activity.details }}
              />
            ) : (
              <p style={{ color: T.textMuted, fontStyle: "italic", margin: 0 }}>
                No content available for this activity.
              </p>
            )}
          </div>
          <aside className="ad-sidebar">
            <ShareCard activity={activity} />
          </aside>
        </div>
      </div>
    </section>
  );
}

function ShareCard({ activity }) {
  const [copied, setCopied] = useState(false);
  const url   = typeof window !== "undefined" ? window.location.href : "";
  const title = encodeURIComponent(activity.title || "");

  const share = {
    fb: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    tw: `https://twitter.com/intent/tweet?text=${title}&url=${encodeURIComponent(url)}`,
    li: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="ad-sidebar-card">
      <div className="ad-sidebar-card-hd">Share Activity</div>
      <div className="ad-share-buttons">
        <a href={share.fb} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
          <button className="ad-share-btn">
            <span className="ad-share-btn-icon" style={{ background: "#1877f2", color: "#fff" }}>f</span>
            Share on Facebook
          </button>
        </a>
        <a href={share.tw} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
          <button className="ad-share-btn">
            <span className="ad-share-btn-icon" style={{ background: "#0f1419", color: "#fff" }}>𝕏</span>
            Share on X (Twitter)
          </button>
        </a>
        <a href={share.li} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
          <button className="ad-share-btn">
            <span className="ad-share-btn-icon" style={{ background: "#0a66c2", color: "#fff" }}>in</span>
            Share on LinkedIn
          </button>
        </a>
        <button className="ad-copy-btn" onClick={copyLink}>
          {copied ? <>{Icons.check} Copied!</> : <>{Icons.link} Copy Link</>}
        </button>
      </div>
    </div>
  );
}

/* ─── RELATED ACTIVITIES ────────────────────────────────────────────────────── */
function RelatedActivities({ currentId }) {
  const items = useRelatedActivities(currentId);
  const ref   = useReveal();

  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (items.length > 0) setSettled(true);
  }, [items]);

  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 3000);
    return () => clearTimeout(t);
  }, []);

  if (settled && items.length === 0) return null;

  return (
    <section className="ad-related-section">
      <div className="ad-c">
        <div className="ad-r" ref={ref}>
          <div className="ad-section-label">
            <span className="ad-section-label-bar" />
            <span className="ad-section-label-text">More Activities</span>
          </div>
          <div className="ad-section-heading-row">
            <h2 className="ad-section-title">Other Activities</h2>
            <Link
              to="/activities"
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                fontSize: 13, fontWeight: 700, color: T.accent,
                textDecoration: "none", transition: "gap 0.18s", flexShrink: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.gap = "10px")}
              onMouseLeave={(e) => (e.currentTarget.style.gap = "6px")}
            >
              View All Activities {Icons.arrow}
            </Link>
          </div>

          <div className="ad-related-grid">
            {items.map((item) => {
              const excerpt = stripHtml(item.details || "").slice(0, 120);
              return (
                <Link
                  key={item.id}
                  to={`/activities/${item.id}`}
                  className="ad-related-card"
                >
                  <div className="ad-related-thumb">
                    {item.image_url
                      ? <img src={item.image_url} alt={item.title} loading="lazy" />
                      : <div className="ad-related-thumb-icon" style={{ color: "#fff" }}>{Icons.activity}</div>
                    }
                  </div>
                  <div className="ad-related-body">
                    <div className="ad-related-meta">
                      {item.date && (
                        <span className="ad-related-date">
                          {Icons.calendar}
                          {fmtDateShort(item.date)}
                        </span>
                      )}
                    </div>
                    <h3 className="ad-related-title">{item.title}</h3>
                    {excerpt && <p className="ad-related-excerpt">{excerpt}</p>}
                    <span className="ad-related-link">
                      Read More {Icons.arrow}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── PREV / NEXT NAVIGATION ────────────────────────────────────────────────── */
function ActivityNav({ activity }) {
  const [siblings, setSiblings] = useState({ prev: null, next: null });

  useEffect(() => {
    if (!activity?.id) return;
    fetch(
      `${API_BASE}/public/activities?per_page=50&sort_field=activities_date&sort_order=desc`,
      { headers: { Accept: "application/json" } }
    )
      .then((r) => r.json())
      .then((json) => {
        const all = (Array.isArray(json.data) ? json.data : []).sort(
          (a, b) => b.id - a.id
        );
        const idx = all.findIndex((a) => a.id === activity.id);
        setSiblings({
          prev: idx < all.length - 1 ? all[idx + 1] : null,
          next: idx > 0             ? all[idx - 1] : null,
        });
      })
      .catch(() => {});
  }, [activity]);

  return (
    <section className="ad-nav-section">
      <div className="ad-c">
        <div className="ad-nav-row">
          <Link
            to={siblings.prev ? `/activities/${siblings.prev.id}` : "/activities"}
            className="ad-nav-card"
          >
            <div className="ad-nav-icon-wrap">{Icons.arrowLeft}</div>
            <div className="ad-nav-text">
              <div className="ad-nav-dir">Previous Activity</div>
              <div className="ad-nav-title">
                {siblings.prev ? siblings.prev.title : "Back to Activities"}
              </div>
            </div>
          </Link>

          <Link to="/activities" className="ad-nav-back">
            <span style={{ color: T.textMuted }}>{Icons.back}</span>
            <span>All Activities</span>
          </Link>

          <Link
            to={siblings.next ? `/activities/${siblings.next.id}` : "/activities"}
            className="ad-nav-card ad-nav-card-next"
          >
            <div className="ad-nav-icon-wrap">{Icons.arrow}</div>
            <div className="ad-nav-text">
              <div className="ad-nav-dir">Next Activity</div>
              <div className="ad-nav-title">
                {siblings.next ? siblings.next.title : "Back to Activities"}
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ─── LOADING SKELETON ───────────────────────────────────────────────────── */
function ActivitySkeleton() {
  const sk = (w, h = 14, mb = 12) => (
    <div className="ad-skel" style={{
      height: h,
      width: typeof w === "number" ? `${w}%` : w,
      marginBottom: mb,
    }} />
  );

  return (
    <div className="ad-wrap">
      <PageStyles />
      <div className="ad-c" style={{ paddingTop: "clamp(60px, 8vw, 100px)" }}>
        <div className="og-fade" style={{ padding: "18px 0 14px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div className="ad-skel" style={{ width: "60%", height: "clamp(32px, 4.5vw, 54px)", marginBottom: 8 }} />
              <div className="ad-skel" style={{ width: "40%", height: 14 }} />
            </div>
            <div className="ad-skel" style={{ width: 200, height: 30, borderRadius: 20 }} />
          </div>
        </div>
        <div className="ad-hero" style={{ marginTop: 24 }} />
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 288px",
          gap: 40, alignItems: "start",
          paddingTop: "clamp(24px, 4vw, 48px)",
        }}>
          <div style={{
            background: T.bgDeep, border: `1px solid ${T.border}`,
            borderRadius: T.radiusLg, padding: 40,
          }}>
            {sk(35, 10)} {sk(88, 14)} {sk(74, 14)} {sk(60, 14)}
            {sk(100, 10)} {sk(92, 12)} {sk(83, 12)} {sk(70, 12)} {sk(88, 12)}
          </div>
          <div style={{
            background: T.bgDeep, border: `1px solid ${T.border}`,
            borderRadius: T.radius, height: 200,
          }} />
        </div>
      </div>
    </div>
  );
}

/* ─── ERROR STATES ───────────────────────────────────────────────────────────── */
function ActivityNotFound() {
  return (
    <div className="ad-wrap">
      <PageStyles />
      <div className="ad-not-found">
        <div style={{
          width: 56, height: 56, borderRadius: 13,
          background: T.accentSubtle,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: T.accent,
        }}>
          {Icons.activity}
        </div>
        <h2>Activity Not Found</h2>
        <p>The activity you're looking for doesn't exist or may have been removed.</p>
        <Link to="/activities" className="ad-btn-primary">
          {Icons.back} Back to Activities
        </Link>
      </div>
    </div>
  );
}

function ActivityFetchError({ message }) {
  return (
    <div className="ad-wrap">
      <PageStyles />
      <div className="ad-not-found">
        <div style={{
          width: 56, height: 56, borderRadius: 13,
          background: T.accentSubtle,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: T.accent,
        }}>
          {Icons.activity}
        </div>
        <h2>Could Not Load Activity</h2>
        <p>There was a problem fetching this activity ({message}). Please try again shortly.</p>
        <Link to="/activities" className="ad-btn-primary">
          {Icons.back} Back to Activities
        </Link>
      </div>
    </div>
  );
}

/* ─── MAIN EXPORT ────────────────────────────────────────────────────────── */
export default function ActivityDetails() {
  const { id } = useParams();
  const { activity, loading, error } = useActivity(id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);

  if (loading) return <ActivitySkeleton />;
  if (error)   return <ActivityFetchError message={error} />;
  if (!activity) return <ActivityNotFound />;

  const breadcrumbItems = [
    { label: "Home", to: "/" },
    { label: "Activities", to: "/activities" },
    { label: "Activity Details" },
  ];

  return (
    <div className="ad-wrap">
      <PageStyles />
      <div className="ad-c" style={{ paddingTop: "clamp(60px, 8vw, 60px)" }}>
        <PageTitle
          title="Activity"
          highlight="Details"
          subtitle={activity.title}
          rightContent={<Breadcrumb items={breadcrumbItems} />}
        />
        <ActivityHero activity={activity} />
      </div>
      <ActivitySection activity={activity} />
      <RelatedActivities currentId={activity.id} />
      <ActivityNav activity={activity} />
    </div>
  );
}