/**
 * Gallery.jsx — KUBAA Gallery Page (Dynamic Album Gallery)
 *
 * Fully dynamic album-based gallery powered by Laravel backend APIs.
 * - Album Types become browsable gallery categories
 * - Albums display as collections with cover + image count
 * - Full lightbox with keyboard, swipe, zoom, thumbnail strip
 * - Lazy loading, intersection observer, memoized rendering
 * - Zero hardcoded content — 100% API-driven
 *
 * Preserved unchanged:
 *   - PageHero / PageHeroStyles (Hero section)
 *   - Design tokens (T object)
 *   - GalleryCTA section
 *   - Routing structure
 *   - Font / typography conventions
 */

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import PageHero, { PageHeroStyles } from "./PageHero";

/* ─── API base (mirrors useFetch.js convention) ─────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens (preserved exactly) ────────────────────────────────── */
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",

  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243,156,18,0.25)",
  accentSubtle: "rgba(243,156,18,0.08)",

  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39,174,96,0.20)",

  blue: "#3498db",
  blueDim: "#2e86c1",
  blueGlow: "rgba(52,152,219,0.20)",

  navy: "#1a2a3a",

  textPrimary: "#1e293b",
  textSec: "#475569",
  textMuted: "#94a3b8",

  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
};

/* ─── SVG Icons ────────────────────────────────────────────────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    xmlns="http://www.w3.org/2000/svg" style={{ display: "block", flexShrink: 0 }}>
    {children}
  </svg>
);

const Icons = {
  grid: (<IconContext><rect x="3" y="3" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" /><rect x="14" y="3" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" /><rect x="3" y="14" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" /><rect x="14" y="14" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" /></IconContext>),
  calendar: (<IconContext><rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></IconContext>),
  tag: (<IconContext><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" /></IconContext>),
  arrowRight: (<IconContext><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></IconContext>),
  images: (<IconContext size={32}><rect x="2" y="2" width="20" height="20" rx="3" stroke="currentColor" strokeWidth="1.8" /><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" stroke="none" /><path d="M21 14l-4-3-4 4-3-2-2 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></IconContext>),
  view: (<IconContext><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" /><path d="M21 12c0 4.5-4.5 9-9 9s-9-4.5-9-9 4.5-9 9-9 9 4.5 9 9z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></IconContext>),
  close: (<IconContext><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></IconContext>),
  chevLeft: (<IconContext><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></IconContext>),
  chevRight: (<IconContext><path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></IconContext>),
  zoomIn: (<IconContext><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" /><path d="M21 21l-4.35-4.35M11 8v6M8 11h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></IconContext>),
  zoomOut: (<IconContext><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" /><path d="M21 21l-4.35-4.35M8 11h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></IconContext>),
  expand: (<IconContext><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></IconContext>),
  folder: (<IconContext size={40}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></IconContext>),
  warn: (<IconContext size={40}><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.6" /><path d="M12 8v5M12 16v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></IconContext>),
  refresh: (<IconContext><path d="M3 12a9 9 0 0 1 15.75-5.625M3 12H7M21 12a9 9 0 0 1-15.75 5.625M21 12h-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></IconContext>),
};

/* ─── Scroll Reveal Hook ──────────────────────────────────────────────── */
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

/* ─── Lazy Image Component ───────────────────────────────────────────── */
function LazyImage({ src, alt, className, style, onLoad, fallback }) {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleLoad = () => { setLoaded(true); onLoad?.(); };
  const handleError = () => { setError(true); setLoaded(true); };

  return (
    <div ref={imgRef} style={{ position: "relative", width: "100%", height: "100%", ...style }}>
      {!loaded && (
        <div style={{
          position: "absolute", inset: 0, background: T.surfaceHigh,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div className="gl-img-shimmer" />
        </div>
      )}
      {inView && !error && (
        <img
          src={src} alt={alt}
          className={className}
          onLoad={handleLoad}
          onError={handleError}
          style={{ opacity: loaded ? 1 : 0, transition: "opacity 0.35s ease" }}
        />
      )}
      {error && (
        <div style={{
          position: "absolute", inset: 0, background: T.surfaceHigh,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          color: T.textMuted, gap: 8,
        }}>
          {fallback || Icons.images}
          <span style={{ fontSize: 11 }}>Image unavailable</span>
        </div>
      )}
    </div>
  );
}

/* ─── API Hooks ──────────────────────────────────────────────────────── */
function useAlbumTypes() {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/public/album-types`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setTypes(json.data ?? []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { types, loading, error, retry: load };
}

function useAlbums(typeId, page = 1, perPage = 12) {
  const [albums, setAlbums] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page, per_page: perPage, sort_field: "add_date", sort_order: "desc" });
      if (typeId) params.set("type_id", typeId);
      const res = await fetch(`${API_BASE}/public/albums?${params}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      // Laravel resource collection wraps in { data: [...], meta: {...} } or flat pagination
      const items = json.data ?? [];
      setAlbums(items);
      setMeta({
        current_page: json.meta?.current_page ?? json.current_page ?? 1,
        last_page: json.meta?.last_page ?? json.last_page ?? 1,
        total: json.meta?.total ?? json.total ?? items.length,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [typeId, page, perPage]);

  useEffect(() => { load(); }, [load]);
  return { albums, meta, loading, error, retry: load };
}

function useAlbumDetail(albumId) {
  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/public/albums/${id}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setAlbum(json.data ?? json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (albumId) load(albumId); }, [albumId, load]);
  return { album, loading, error };
}

/* ─── All Styles ─────────────────────────────────────────────────────── */
const GalleryStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

    *, *::before, *::after { box-sizing: border-box; }
    a { text-decoration: none; color: inherit; }

    .gl-container {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    .gl-reveal {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.55s ease, transform 0.55s ease;
    }
    .gl-reveal.visible { opacity: 1; transform: translateY(0); }

    /* ── Eyebrow ────────────────────────────────────────────────────────── */
    .gl-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: ${T.accent};
      margin-bottom: 12px;
    }
    .gl-eyebrow-line {
      display: inline-block;
      width: 24px;
      height: 2px;
      background: ${T.accent};
      border-radius: 2px;
      flex-shrink: 0;
    }

    /* ── Image shimmer ──────────────────────────────────────────────────── */
    .gl-img-shimmer {
      position: absolute;
      inset: 0;
      background: linear-gradient(90deg, ${T.surfaceHigh} 25%, #e8f4e8 50%, ${T.surfaceHigh} 75%);
      background-size: 200% 100%;
      animation: gl-shimmer 1.6s infinite;
      border-radius: 4px;
    }
    @keyframes gl-shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    /* ── Category filter strip ──────────────────────────────────────────── */
    .gl-filter-wrap {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      padding-bottom: 4px;
    }
    .gl-filter-wrap::-webkit-scrollbar { display: none; }
    .gl-filter-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: nowrap;
      min-width: max-content;
    }
    .gl-filter-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 18px;
      border-radius: 40px;
      border: 1.5px solid ${T.border};
      background: ${T.surface};
      color: ${T.textSec};
      font-family: ${T.fontDisplay};
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
      outline: none;
      line-height: 1;
    }
    .gl-filter-btn:hover {
      border-color: ${T.accent};
      color: ${T.accent};
      background: ${T.accentSubtle};
    }
    .gl-filter-btn.active {
      background: ${T.accent};
      border-color: ${T.accent};
      color: #fff;
      box-shadow: 0 4px 14px ${T.accentGlow};
    }
    .gl-filter-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 10px;
      font-size: 10px;
      font-weight: 700;
      background: rgba(255,255,255,0.28);
      line-height: 1;
    }
    .gl-filter-btn:not(.active) .gl-filter-count {
      background: ${T.accentSubtle};
      color: ${T.accentDim};
    }

    /* ── Album grid ─────────────────────────────────────────────────────── */
    .gl-album-grid {
      display: grid;
      gap: 18px;
      grid-template-columns: 1fr;
    }
    @media (min-width: 480px) {
      .gl-album-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (min-width: 780px) {
      .gl-album-grid { grid-template-columns: repeat(3, 1fr); gap: 22px; }
    }
    @media (min-width: 1100px) {
      .gl-album-grid { grid-template-columns: repeat(4, 1fr); }
    }
    .gl-album-grid > * { min-width: 0; }

    /* ── Album card ─────────────────────────────────────────────────────── */
    .gl-album-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      cursor: pointer;
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
    }
    .gl-album-card:hover {
      border-color: rgba(243,156,18,0.35);
      transform: translateY(-4px);
      box-shadow: 0 14px 32px rgba(0,0,0,0.09);
    }
    .gl-album-card-img-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 4/3;
      overflow: hidden;
      background: ${T.surfaceHigh};
    }
    .gl-album-card-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .gl-album-card:hover .gl-album-card-img {
      transform: scale(1.06);
    }
    .gl-album-card-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(10,28,18,0.75) 0%, rgba(10,28,18,0.04) 50%, transparent 100%);
      opacity: 0;
      transition: opacity 0.3s ease;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      padding: 14px;
    }
    .gl-album-card:hover .gl-album-card-overlay { opacity: 1; }
    .gl-album-view-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      background: rgba(255,255,255,0.92);
      border-radius: 40px;
      font-size: 12px;
      font-weight: 700;
      color: ${T.textPrimary};
      backdrop-filter: blur(6px);
      transition: transform 0.2s;
    }
    .gl-album-card:hover .gl-album-view-badge { transform: translateY(-2px); }
    .gl-album-img-count {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      background: rgba(0,0,0,0.45);
      border-radius: 20px;
      font-size: 11px;
      font-weight: 700;
      color: rgba(255,255,255,0.95);
      backdrop-filter: blur(4px);
    }
    .gl-album-card-body { padding: 14px 16px 16px; }
    .gl-album-card-title {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 15px;
      color: ${T.textPrimary};
      line-height: 1.35;
      margin: 0 0 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gl-album-card-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: ${T.textMuted};
      flex-wrap: wrap;
    }
    .gl-album-card-type {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 10px;
      background: ${T.accentSubtle};
      border-radius: 20px;
      color: ${T.accentDim};
      font-weight: 600;
      font-size: 11px;
    }

    /* ── Featured strip ─────────────────────────────────────────────────── */
    .gl-featured-grid {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 14px;
    }
    .gl-featured-main { aspect-ratio: 16/10; }
    .gl-featured-side {
      display: grid;
      grid-template-columns: 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 14px;
    }
    .gl-featured-side .gl-featured-item { aspect-ratio: 16/9; }
    .gl-featured-item {
      position: relative;
      border-radius: ${T.radiusLg};
      overflow: hidden;
      cursor: pointer;
      background: ${T.surfaceHigh};
    }
    .gl-featured-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .gl-featured-item:hover img { transform: scale(1.06); }
    .gl-featured-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.62) 0%, transparent 60%);
      display: flex;
      align-items: flex-end;
      padding: 16px 20px;
      opacity: 0;
      transition: opacity 0.3s;
    }
    .gl-featured-item:hover .gl-featured-overlay { opacity: 1; }
    .gl-featured-overlay span {
      color: #fff;
      font-weight: 600;
      font-size: 13px;
      background: rgba(0,0,0,0.3);
      padding: 4px 12px;
      border-radius: 20px;
      backdrop-filter: blur(4px);
    }
    .gl-featured-main .gl-featured-overlay span { font-size: 16px; padding: 6px 18px; }

    /* ── Loading skeleton ───────────────────────────────────────────────── */
    .gl-skeleton {
      background: linear-gradient(90deg, ${T.surfaceHigh} 25%, #e8f5e9 50%, ${T.surfaceHigh} 75%);
      background-size: 200% 100%;
      animation: gl-shimmer 1.6s infinite;
      border-radius: ${T.radiusLg};
    }

    /* ── Empty + error states ───────────────────────────────────────────── */
    .gl-state-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: clamp(48px, 6vw, 80px) 24px;
      text-align: center;
      gap: 16px;
    }
    .gl-state-icon {
      width: 72px; height: 72px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 4px;
    }
    .gl-state-icon.empty {
      background: ${T.accentSubtle};
      color: ${T.accent};
    }
    .gl-state-icon.error {
      background: rgba(231,76,60,0.08);
      color: #e74c3c;
    }
    .gl-state-title {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(17px, 2vw, 20px);
      color: ${T.textPrimary};
      margin: 0;
    }
    .gl-state-sub {
      font-size: 14px;
      color: ${T.textMuted};
      max-width: 360px;
      line-height: 1.65;
      margin: 0;
    }
    .gl-retry-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 20px;
      border-radius: 40px;
      border: 1.5px solid ${T.borderMid};
      background: transparent;
      color: ${T.textSec};
      font-family: ${T.fontDisplay};
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .gl-retry-btn:hover { border-color: ${T.accent}; color: ${T.accent}; background: ${T.accentSubtle}; }

    /* ── Pagination ─────────────────────────────────────────────────────── */
    .gl-pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 40px;
      flex-wrap: wrap;
    }
    .gl-page-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      height: 36px;
      padding: 0 10px;
      border-radius: 10px;
      border: 1.5px solid ${T.border};
      background: ${T.surface};
      color: ${T.textSec};
      font-family: ${T.fontDisplay};
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      outline: none;
    }
    .gl-page-btn:hover:not(:disabled) { border-color: ${T.accent}; color: ${T.accent}; background: ${T.accentSubtle}; }
    .gl-page-btn.active { background: ${T.accent}; border-color: ${T.accent}; color: #fff; box-shadow: 0 4px 12px ${T.accentGlow}; }
    .gl-page-btn:disabled { opacity: 0.35; cursor: not-allowed; }

    /* ── Lightbox ───────────────────────────────────────────────────────── */
    .gl-lb-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9000;
      background: rgba(0,0,0,0.96);
      display: flex;
      flex-direction: column;
      animation: gl-lb-in 0.22s ease;
    }
    @keyframes gl-lb-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .gl-lb-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px 12px;
      flex-shrink: 0;
      gap: 12px;
    }
    .gl-lb-album-info {
      flex: 1;
      min-width: 0;
    }
    .gl-lb-album-name {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(14px, 2vw, 17px);
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin: 0 0 2px;
    }
    .gl-lb-counter {
      font-size: 12px;
      color: rgba(255,255,255,0.45);
      font-weight: 500;
    }
    .gl-lb-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .gl-lb-action-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 38px; height: 38px;
      border-radius: 10px;
      border: none;
      background: rgba(255,255,255,0.08);
      color: rgba(255,255,255,0.7);
      cursor: pointer;
      transition: all 0.18s;
      outline: none;
    }
    .gl-lb-action-btn:hover { background: rgba(255,255,255,0.16); color: #fff; }
    .gl-lb-action-btn.active { background: ${T.accentSubtle}; color: ${T.accent}; }
    .gl-lb-stage {
      flex: 1;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      min-height: 0;
    }
    .gl-lb-main-img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 8px;
      transition: opacity 0.2s ease;
      user-select: none;
      -webkit-user-drag: none;
    }
    .gl-lb-main-img.zoomed {
      cursor: grab;
    }
    .gl-lb-main-img.zoomed:active { cursor: grabbing; }
    .gl-lb-nav-btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 44px; height: 44px;
      border-radius: 12px;
      border: none;
      background: rgba(255,255,255,0.1);
      color: rgba(255,255,255,0.85);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.18s;
      z-index: 2;
      outline: none;
      backdrop-filter: blur(6px);
    }
    .gl-lb-nav-btn:hover { background: rgba(255,255,255,0.2); color: #fff; }
    .gl-lb-nav-btn.prev { left: 14px; }
    .gl-lb-nav-btn.next { right: 14px; }
    .gl-lb-nav-btn:disabled { opacity: 0.2; cursor: not-allowed; }

    /* Thumbnail strip */
    .gl-lb-thumbs-wrap {
      flex-shrink: 0;
      overflow-x: auto;
      scrollbar-width: thin;
      scrollbar-color: rgba(255,255,255,0.2) transparent;
      padding: 12px 16px 10px;
      border-top: 1px solid rgba(255,255,255,0.07);
    }
    .gl-lb-thumbs-wrap::-webkit-scrollbar { height: 4px; }
    .gl-lb-thumbs-wrap::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 2px; }
    .gl-lb-thumbs {
      display: flex;
      gap: 6px;
      min-width: max-content;
      padding: 0;
    }
    .gl-lb-thumb {
      width: 58px; height: 44px;
      border-radius: 7px;
      overflow: hidden;
      flex-shrink: 0;
      cursor: pointer;
      border: 2px solid transparent;
      transition: border-color 0.18s, opacity 0.18s;
      opacity: 0.5;
    }
    .gl-lb-thumb.active {
      border-color: ${T.accent};
      opacity: 1;
    }
    .gl-lb-thumb:hover { opacity: 0.85; }
    .gl-lb-thumb img {
      width: 100%; height: 100%;
      object-fit: cover;
    }

    /* Image caption */
    .gl-lb-caption {
      position: absolute;
      bottom: 0; left: 0; right: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%);
      padding: 28px 20px 16px;
      pointer-events: none;
    }
    .gl-lb-caption-title {
      font-family: ${T.fontDisplay};
      font-size: 14px;
      font-weight: 600;
      color: #fff;
      margin: 0 0 4px;
    }
    .gl-lb-caption-date {
      font-size: 11px;
      color: rgba(255,255,255,0.5);
      margin: 0;
    }

    /* Loading spinner inside lightbox */
    .gl-lb-spinner {
      width: 40px; height: 40px;
      border: 3px solid rgba(255,255,255,0.1);
      border-top-color: ${T.accent};
      border-radius: 50%;
      animation: gl-spin 0.8s linear infinite;
    }
    @keyframes gl-spin { to { transform: rotate(360deg); } }

    /* ── Responsive ─────────────────────────────────────────────────────── */
    @media (max-width: 860px) {
      .gl-featured-grid { grid-template-columns: 1fr; }
      .gl-featured-side {
        grid-template-columns: repeat(2, 1fr);
        grid-template-rows: unset;
      }
      .gl-featured-side .gl-featured-item { aspect-ratio: 16/9; }
    }
    @media (max-width: 600px) {
      .gl-featured-side { grid-template-columns: 1fr; }
      .gl-lb-nav-btn { width: 36px; height: 36px; }
      .gl-lb-nav-btn.prev { left: 6px; }
      .gl-lb-nav-btn.next { right: 6px; }
    }
  `}</style>
);

/* ─── Lightbox Component ──────────────────────────────────────────────── */
function Lightbox({ album, initialIndex = 0, onClose }) {
  const images = album?.images ?? [];
  const [idx, setIdx] = useState(initialIndex);
  const [imgLoading, setImgLoading] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const [panPos, setPanPos] = useState({ x: 0, y: 0 });
  const panStart = useRef(null);
  const touchStart = useRef(null);
  const thumbsRef = useRef(null);
  const imgRef = useRef(null);

  const current = images[idx];

  // Scroll active thumbnail into view
  useEffect(() => {
    const el = thumbsRef.current?.querySelector(".gl-lb-thumb.active");
    if (el) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [idx]);

  // Reset zoom when image changes
  useEffect(() => {
    setImgLoading(true);
    setZoomed(false);
    setPanPos({ x: 0, y: 0 });
  }, [idx]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && idx < images.length - 1) setIdx(i => i + 1);
      if (e.key === "ArrowLeft" && idx > 0) setIdx(i => i - 1);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [idx, images.length, onClose]);

  // Trap focus / prevent background scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // Touch swipe
  const handleTouchStart = (e) => {
    touchStart.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (!touchStart.current) return;
    const delta = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 50) {
      if (delta > 0 && idx < images.length - 1) setIdx(i => i + 1);
      if (delta < 0 && idx > 0) setIdx(i => i - 1);
    }
    touchStart.current = null;
  };

  // Zoom pan
  const handleMouseDown = (e) => {
    if (!zoomed) return;
    panStart.current = { x: e.clientX - panPos.x, y: e.clientY - panPos.y };
    e.preventDefault();
  };
  const handleMouseMove = (e) => {
    if (!zoomed || !panStart.current) return;
    setPanPos({ x: e.clientX - panStart.current.x, y: e.clientY - panStart.current.y });
  };
  const handleMouseUp = () => { panStart.current = null; };

  const imgStyle = zoomed
    ? { transform: `scale(2) translate(${panPos.x / 2}px, ${panPos.y / 2}px)`, transformOrigin: "center center" }
    : { transform: "scale(1) translate(0, 0)" };

  return (
    <div
      className="gl-lb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Gallery: ${album?.title}`}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Header */}
      <div className="gl-lb-header">
        <div className="gl-lb-album-info">
          <p className="gl-lb-album-name">{album?.title}</p>
          <span className="gl-lb-counter">
            {images.length > 0 ? `${idx + 1} of ${images.length}` : "No images"}
          </span>
        </div>
        <div className="gl-lb-actions">
          <button
            className={`gl-lb-action-btn${zoomed ? " active" : ""}`}
            onClick={() => { setZoomed(z => !z); setPanPos({ x: 0, y: 0 }); }}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            title={zoomed ? "Zoom out" : "Zoom in"}
          >
            {zoomed ? Icons.zoomOut : Icons.zoomIn}
          </button>
          <button className="gl-lb-action-btn" onClick={onClose} aria-label="Close gallery">
            {Icons.close}
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        className="gl-lb-stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {imgLoading && <div className="gl-lb-spinner" />}
        {current && (
          <div className="gl-lb-caption">
            {current.title && <p className="gl-lb-caption-title">{current.title}</p>}
            {current.created_at && (
              <p className="gl-lb-caption-date">
                {new Date(current.created_at).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}
              </p>
            )}
          </div>
        )}
        {current && (
          <img
            ref={imgRef}
            key={current.id}
            src={current.url}
            alt={current.title || `Image ${idx + 1}`}
            className={`gl-lb-main-img${zoomed ? " zoomed" : ""}`}
            style={{ ...imgStyle, display: imgLoading ? "none" : "block", maxHeight: "calc(100vh - 200px)" }}
            onLoad={() => setImgLoading(false)}
            onError={() => setImgLoading(false)}
            onMouseDown={handleMouseDown}
            draggable={false}
          />
        )}
        {!current && !imgLoading && (
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>No image available</div>
        )}

        {/* Prev/Next */}
        <button
          className="gl-lb-nav-btn prev"
          onClick={() => setIdx(i => i - 1)}
          disabled={idx === 0}
          aria-label="Previous image"
        >
          {Icons.chevLeft}
        </button>
        <button
          className="gl-lb-nav-btn next"
          onClick={() => setIdx(i => i + 1)}
          disabled={idx === images.length - 1}
          aria-label="Next image"
        >
          {Icons.chevRight}
        </button>
      </div>

      {/* Thumbnail strip */}
      {images.length > 1 && (
        <div className="gl-lb-thumbs-wrap" ref={thumbsRef}>
          <div className="gl-lb-thumbs">
            {images.map((img, i) => (
              <button
                key={img.id}
                className={`gl-lb-thumb${i === idx ? " active" : ""}`}
                onClick={() => setIdx(i)}
                aria-label={`Go to image ${i + 1}`}
              >
                <img src={img.url} alt={img.title || `Thumb ${i + 1}`} loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Album Detail Modal (images grid before opening lightbox) ────────── */
function AlbumDetailModal({ albumId, onClose }) {
  const { album, loading, error } = useAlbumDetail(albumId);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const handler = (e) => { if (e.key === "Escape") { if (lightboxIdx !== null) setLightboxIdx(null); else onClose(); } };
    window.addEventListener("keydown", handler);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", handler); };
  }, [onClose, lightboxIdx]);

  if (lightboxIdx !== null && album) {
    return <Lightbox album={album} initialIndex={lightboxIdx} onClose={() => setLightboxIdx(null)} />;
  }

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 8000,
        background: "rgba(0,0,0,0.75)", display: "flex",
        alignItems: "flex-start", justifyContent: "center",
        overflowY: "auto", padding: "clamp(16px, 3vw, 32px)",
        backdropFilter: "blur(4px)",
        animation: "gl-lb-in 0.22s ease",
      }}
      role="dialog"
      aria-modal="true"
    >
      <div style={{
        width: "100%", maxWidth: 960,
        background: T.surface, borderRadius: T.radiusLg,
        overflow: "hidden", minHeight: 200,
        boxShadow: "0 24px 80px rgba(0,0,0,0.35)",
        margin: "auto",
      }}>
        {/* Modal header */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "18px 22px", borderBottom: `1px solid ${T.border}`,
          gap: 12,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{
              fontFamily: T.fontDisplay, fontWeight: 800,
              fontSize: "clamp(16px, 2.2vw, 20px)", color: T.textPrimary,
              margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}>
              {loading ? "Loading…" : (album?.title ?? "Album")}
            </h2>
            {album && (
              <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
                {album.type && (
                  <span className="gl-album-card-type">{Icons.tag} {album.type.name}</span>
                )}
                {album.date && (
                  <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: T.textMuted }}>
                    {Icons.calendar}
                    {new Date(album.date).toLocaleDateString("en-GB", { year: "numeric", month: "long" })}
                  </span>
                )}
                {album.image_count != null && (
                  <span style={{ fontSize: 12, color: T.textMuted }}>{album.image_count} photos</span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              width: 36, height: 36, borderRadius: 10, border: `1.5px solid ${T.border}`,
              background: "transparent", color: T.textMuted, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, transition: "all 0.18s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = T.accent; e.currentTarget.style.color = T.accent; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.textMuted; }}
            aria-label="Close album"
          >
            {Icons.close}
          </button>
        </div>

        {/* Album description */}
        {album?.description && (
          <div style={{ padding: "12px 22px 0", fontSize: 14, color: T.textSec, lineHeight: 1.65 }}>
            {album.description}
          </div>
        )}

        {/* Images grid */}
        <div style={{ padding: 22 }}>
          {loading && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="gl-skeleton" style={{ aspectRatio: "4/3" }} />
              ))}
            </div>
          )}
          {error && (
            <div className="gl-state-box" style={{ padding: "32px 0" }}>
              <div className="gl-state-icon error">{Icons.warn}</div>
              <p className="gl-state-title">Couldn't load photos</p>
              <p className="gl-state-sub">Something went wrong. Please close and try again.</p>
            </div>
          )}
          {!loading && !error && (!album?.images || album.images.length === 0) && (
            <div className="gl-state-box" style={{ padding: "32px 0" }}>
              <div className="gl-state-icon empty">{Icons.folder}</div>
              <p className="gl-state-title">No photos yet</p>
              <p className="gl-state-sub">This album doesn't have any photos uploaded yet.</p>
            </div>
          )}
          {!loading && !error && album?.images && album.images.length > 0 && (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(clamp(130px, 20vw, 180px), 1fr))",
              gap: 10,
            }}>
              {album.images.map((img, i) => (
                <div
                  key={img.id}
                  onClick={() => setLightboxIdx(i)}
                  style={{
                    aspectRatio: "4/3", borderRadius: T.radius, overflow: "hidden",
                    cursor: "pointer", background: T.surfaceHigh, position: "relative",
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setLightboxIdx(i); }}
                  aria-label={`Open ${img.title || `photo ${i + 1}`}`}
                >
                  <LazyImage
                    src={img.url}
                    alt={img.title || `Photo ${i + 1}`}
                    className="gl-album-card-img"
                  />
                  <div style={{
                    position: "absolute", inset: 0,
                    background: "rgba(0,0,0,0)",
                    transition: "background 0.2s",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#fff", fontSize: 0,
                  }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(0,0,0,0.35)";
                      e.currentTarget.style.fontSize = "14px";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(0,0,0,0)";
                      e.currentTarget.style.fontSize = "0";
                    }}
                  >
                    {Icons.expand}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Album Card ──────────────────────────────────────────────────────── */
const AlbumCard = ({ album, onClick }) => {
  const hasDate = album.date;
  const formattedDate = hasDate
    ? new Date(album.date).toLocaleDateString("en-GB", { year: "numeric", month: "short" })
    : null;

  return (
    <div
      className="gl-album-card"
      onClick={() => onClick(album)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onClick(album); }}
      aria-label={`Open album: ${album.title}`}
    >
      <div className="gl-album-card-img-wrap">
        <LazyImage
          src={album.cover_url}
          alt={album.title}
          className="gl-album-card-img"
        />
        <div className="gl-album-card-overlay">
          <span className="gl-album-view-badge">
            {Icons.view} View album
          </span>
          {album.image_count > 0 && (
            <span className="gl-album-img-count">
              {album.image_count} {album.image_count === 1 ? "photo" : "photos"}
            </span>
          )}
        </div>
      </div>
      <div className="gl-album-card-body">
        <h3 className="gl-album-card-title" title={album.title}>{album.title}</h3>
        <div className="gl-album-card-meta">
          {album.type && (
            <span className="gl-album-card-type">
              {Icons.tag} {album.type.name}
            </span>
          )}
          {formattedDate && (
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              {Icons.calendar} {formattedDate}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─── Skeleton cards (loading state) ────────────────────────────────── */
function SkeletonGrid({ count = 8 }) {
  return (
    <div className="gl-album-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="gl-skeleton" style={{ aspectRatio: "4/3", marginBottom: 0 }} />
          <div style={{ padding: "14px 0 0" }}>
            <div className="gl-skeleton" style={{ height: 16, width: "75%", marginBottom: 8, borderRadius: 8 }} />
            <div className="gl-skeleton" style={{ height: 12, width: "45%", borderRadius: 6 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Pagination ─────────────────────────────────────────────────────── */
function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null;
  const { current_page, last_page } = meta;

  const pages = useMemo(() => {
    const arr = [];
    const delta = 2;
    for (let i = 1; i <= last_page; i++) {
      if (i === 1 || i === last_page || (i >= current_page - delta && i <= current_page + delta)) {
        arr.push(i);
      } else if (arr[arr.length - 1] !== "...") {
        arr.push("...");
      }
    }
    return arr;
  }, [current_page, last_page]);

  return (
    <div className="gl-pagination" role="navigation" aria-label="Gallery pages">
      <button
        className="gl-page-btn"
        onClick={() => onPageChange(current_page - 1)}
        disabled={current_page === 1}
        aria-label="Previous page"
      >
        {Icons.chevLeft}
      </button>
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={i} style={{ color: T.textMuted, fontSize: 13, padding: "0 4px" }}>…</span>
        ) : (
          <button
            key={p}
            className={`gl-page-btn${p === current_page ? " active" : ""}`}
            onClick={() => onPageChange(p)}
            aria-current={p === current_page ? "page" : undefined}
            aria-label={`Page ${p}`}
          >
            {p}
          </button>
        )
      )}
      <button
        className="gl-page-btn"
        onClick={() => onPageChange(current_page + 1)}
        disabled={current_page === last_page}
        aria-label="Next page"
      >
        {Icons.chevRight}
      </button>
    </div>
  );
}

/* ─── Featured Section (top 3 albums as covers) ─────────────────────── */
function FeaturedSection({ albums, onAlbumClick }) {
  const ref = useReveal();
  const featured = albums.filter(a => a.cover_url).slice(0, 3);
  if (featured.length === 0) return null;

  return (
    <section style={{ padding: "clamp(40px, 5vw, 60px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="gl-container">
        <div className="gl-reveal" ref={ref}>
          <div className="gl-eyebrow">
            <span className="gl-eyebrow-line" />
            Featured Memories
          </div>
          <h2 style={{
            fontFamily: T.fontDisplay, fontWeight: 800,
            fontSize: "clamp(22px, 3vw, 32px)", lineHeight: 1.1,
            letterSpacing: "-0.02em", color: T.textPrimary, marginBottom: 20,
          }}>
            Highlights from KUBAA Events
          </h2>
          <div className="gl-featured-grid">
            <div
              className="gl-featured-main gl-featured-item"
              onClick={() => onAlbumClick(featured[0])}
              role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter") onAlbumClick(featured[0]); }}
              aria-label={`Open album: ${featured[0].title}`}
            >
              <LazyImage src={featured[0].cover_url} alt={featured[0].title} className="gl-album-card-img" />
              <div className="gl-featured-overlay">
                <span>{featured[0].title}</span>
              </div>
            </div>
            {featured.length > 1 && (
              <div className="gl-featured-side">
                {featured.slice(1, 3).map((album) => (
                  <div
                    key={album.id}
                    className="gl-featured-item"
                    onClick={() => onAlbumClick(album)}
                    role="button" tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter") onAlbumClick(album); }}
                    aria-label={`Open album: ${album.title}`}
                  >
                    <LazyImage src={album.cover_url} alt={album.title} className="gl-album-card-img" />
                    <div className="gl-featured-overlay">
                      <span>{album.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Category Filter + Album Grid Section ───────────────────────────── */
function AlbumGallerySection({ types, typesLoading }) {
  const [activeTypeId, setActiveTypeId] = useState(null);
  const [page, setPage] = useState(1);
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);

  const { albums, meta, loading, error, retry } = useAlbums(activeTypeId, page, 12);

  const sectionRef = useReveal();

  const handleTypeChange = useCallback((id) => {
    setActiveTypeId(id);
    setPage(1);
  }, []);

  const handleAlbumClick = useCallback((album) => {
    setSelectedAlbumId(album.id);
  }, []);

  const handlePageChange = useCallback((p) => {
    setPage(p);
    // Scroll up to album grid
    window.scrollTo({ top: document.getElementById("gl-album-section")?.offsetTop - 80 ?? 0, behavior: "smooth" });
  }, []);

  return (
    <>
      <section
        id="gl-album-section"
        style={{ padding: "clamp(48px, 6vw, 80px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}` }}
      >
        <div className="gl-container">
          <div className="gl-reveal" ref={sectionRef}>
            <div className="gl-eyebrow">
              <span className="gl-eyebrow-line" />
              All Galleries
            </div>
            <div style={{
              display: "flex", alignItems: "flex-end", justifyContent: "space-between",
              flexWrap: "wrap", gap: 16, marginBottom: 24,
            }}>
              <h2 style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(22px, 3vw, 32px)", lineHeight: 1.1,
                letterSpacing: "-0.02em", color: T.textPrimary, margin: 0,
              }}>
                Explore Our Collection
              </h2>
              {meta && (
                <span style={{ fontSize: 13, color: T.textMuted }}>
                  {meta.total} album{meta.total !== 1 ? "s" : ""}
                </span>
              )}
            </div>

            {/* Category filter */}
            {!typesLoading && types.length > 0 && (
              <div className="gl-filter-wrap" style={{ marginBottom: 28 }}>
                <div className="gl-filter-row" role="tablist" aria-label="Filter by album type">
                  <button
                    className={`gl-filter-btn${activeTypeId === null ? " active" : ""}`}
                    onClick={() => handleTypeChange(null)}
                    role="tab"
                    aria-selected={activeTypeId === null}
                  >
                    {Icons.grid} All
                  </button>
                  {types.map((type) => (
                    <button
                      key={type.id}
                      className={`gl-filter-btn${activeTypeId === type.id ? " active" : ""}`}
                      onClick={() => handleTypeChange(type.id)}
                      role="tab"
                      aria-selected={activeTypeId === type.id}
                    >
                      {type.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading skeleton */}
            {loading && <SkeletonGrid count={12} />}

            {/* Error state */}
            {!loading && error && (
              <div className="gl-state-box">
                <div className="gl-state-icon error">{Icons.warn}</div>
                <p className="gl-state-title">Couldn't load galleries</p>
                <p className="gl-state-sub">Something went wrong while fetching the albums. Please try again.</p>
                <button className="gl-retry-btn" onClick={retry}>
                  {Icons.refresh} Try again
                </button>
              </div>
            )}

            {/* Empty state */}
            {!loading && !error && albums.length === 0 && (
              <div className="gl-state-box">
                <div className="gl-state-icon empty">{Icons.folder}</div>
                <p className="gl-state-title">No albums yet</p>
                <p className="gl-state-sub">
                  {activeTypeId
                    ? "No albums found in this category. Try a different filter."
                    : "The gallery is empty. Check back soon for photos from upcoming events."}
                </p>
                {activeTypeId && (
                  <button className="gl-retry-btn" onClick={() => handleTypeChange(null)}>
                    Show all albums
                  </button>
                )}
              </div>
            )}

            {/* Album cards */}
            {!loading && !error && albums.length > 0 && (
              <>
                <div className="gl-album-grid">
                  {albums.map((album) => (
                    <AlbumCard key={album.id} album={album} onClick={handleAlbumClick} />
                  ))}
                </div>
                <Pagination meta={meta} onPageChange={handlePageChange} />
              </>
            )}
          </div>
        </div>
      </section>

      {/* Album detail modal */}
      {selectedAlbumId && (
        <AlbumDetailModal
          albumId={selectedAlbumId}
          onClose={() => setSelectedAlbumId(null)}
        />
      )}
    </>
  );
}

/* ─── Hero (preserved) ────────────────────────────────────────────────── */
function GalleryHero() {
  return (
    <PageHero
      badge="KUBAA GALLERY"
      title="Moments & "
      titleGrad="Memories"
      subtitle="Discover memorable moments from alumni events, university activities, reunions, community programs, and celebrations."
      containerClass="gl-container"
    />
  );
}

/* ─── CTA Strip (preserved exactly) ──────────────────────────────────── */
function GalleryCTA() {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(48px, 6vw, 64px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="gl-container">
        <div className="gl-reveal" ref={ref}>
          <div style={{
            background: "linear-gradient(135deg, #1a2a3a 0%, #0a3b5c 60%, #0d2035 100%)",
            borderRadius: T.radiusLg,
            padding: "clamp(32px, 4vw, 48px) clamp(24px, 4vw, 48px)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            flexWrap: "wrap", gap: 24,
          }}>
            <div>
              <h3 style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(20px, 2.5vw, 28px)", color: "#fff",
                marginBottom: 8, letterSpacing: "-0.01em",
              }}>
                Share Your Memories
              </h3>
              <p style={{
                fontSize: "clamp(13.5px, 1.2vw, 15px)", color: "rgba(255,255,255,0.7)",
                maxWidth: 460, lineHeight: 1.65, margin: 0,
              }}>
                Do you have photos from KUBAA events? We'd love to feature them in our gallery.
              </p>
            </div>
            <Link
              to="/contact"
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 28px", background: T.accent, color: "#fff",
                fontFamily: T.fontDisplay, fontWeight: 700,
                fontSize: "clamp(13px, 1.1vw, 14px)", borderRadius: T.radiusSm,
                textDecoration: "none", transition: "all 0.22s",
                boxShadow: "0 2px 12px rgba(243,156,18,0.3)", whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = T.accentDim;
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 8px 22px rgba(243,156,18,0.35)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = T.accent;
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 2px 12px rgba(243,156,18,0.3)";
              }}
            >
              Contact Us {Icons.arrowRight}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Root: wire data, pass down ─────────────────────────────────────── */
function GalleryRoot() {
  const { types, loading: typesLoading, error: typesError } = useAlbumTypes();
  // Fetch first page of all albums to power the featured section
  const { albums: allAlbums, loading: allLoading } = useAlbums(null, 1, 6);

  return (
    <>
      {/* Featured highlight: top albums with cover images */}
      {!allLoading && allAlbums.length > 0 && (
        <FeaturedSectionConnected albums={allAlbums} />
      )}

      {/* Main grid with filters */}
      <AlbumGallerySection types={types} typesLoading={typesLoading} />
    </>
  );
}

/* Featured section needs its own album-click handler (opens detail modal) */
function FeaturedSectionConnected({ albums }) {
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);

  return (
    <>
      <FeaturedSection albums={albums} onAlbumClick={(a) => setSelectedAlbumId(a.id)} />
      {selectedAlbumId && (
        <AlbumDetailModal albumId={selectedAlbumId} onClose={() => setSelectedAlbumId(null)} />
      )}
    </>
  );
}

/* ─── Main Export ────────────────────────────────────────────────────── */
export default function GalleryPage() {
  return (
    <>
      <PageHeroStyles />
      <GalleryStyles />
      <main>
        <GalleryHero />
        <GalleryRoot />
        <GalleryCTA />
      </main>
    </>
  );
}