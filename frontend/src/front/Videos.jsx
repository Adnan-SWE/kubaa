/**
 * Videos.jsx — KUBAA Videos & Media Page
 * Fully functional: click any video → modal with autoplay.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import PageHero, { PageHeroStyles } from "../front/PageHero";
import { publicVideoApi } from "../../src/api/videoApi";

/* ─── Design Tokens ────────────────────────────────────────────────── */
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
  radiusLg: "35px",
};

/* ─── SVG Icons ────────────────────────────────────────────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: "block", flexShrink: 0 }}
  >
    {children}
  </svg>
);

const Icons = {
  calendar: (
    <IconContext>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </IconContext>
  ),
  tag: (
    <IconContext>
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" />
    </IconContext>
  ),
  arrowRight: (
    <IconContext>
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </IconContext>
  ),
  play: (
    <IconContext size={22}>
      <path d="M7 4.5v15l13-7.5-13-7.5z" fill="currentColor" stroke="none" />
    </IconContext>
  ),
  close: (
    <IconContext size={20}>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </IconContext>
  ),
};

/* ─── Scroll Reveal Hook ───────────────────────────────────────────── */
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

/* ─── Embed URL Helper ─────────────────────────────────────────────── */
/**
 * Converts a stored YouTube/Vimeo watch link into a proper iframe-embeddable
 * URL. Accepts youtube.com/watch?v=, youtu.be/, youtube.com/shorts/,
 * already-embed YouTube links, and vimeo.com/<id> links.
 */
function toEmbedUrl(link) {
  if (!link) return null;

  const ytPatterns = [
    /youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/i,
    /youtu\.be\/([A-Za-z0-9_-]{11})/i,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/i,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/i,
  ];
  for (const pattern of ytPatterns) {
    const match = link.match(pattern);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
  }

  const vimeoMatch = link.match(/vimeo\.com\/(?:.*\/)?(\d+)/i);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;

  // Unknown provider — fall back to the raw link rather than breaking.
  return link;
}

/**
 * Formats a "YYYY-MM-DD" date string (or any parseable date) as "Month YYYY"
 * to match the original design's date style (e.g. "December 2025").
 */
function formatMonthYear(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

const FALLBACK_THUMB =
  "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%23f1f9f0'/%3E%3C/svg%3E";

/**
 * Maps a backend video record (VideoResource shape) to the shape this
 * page's UI components expect.
 */
function mapVideo(v) {
  return {
    id: v.video_id,
    title: v.title,
    description: v.sub_title || "",
    thumbnail: v.thumbnail_url || FALLBACK_THUMB,
    embedUrl: toEmbedUrl(v.link),
    category: v.tag || "Video",
    date: formatMonthYear(v.date || v.created_at),
  };
}

/* ─── Global Styles ────────────────────────────────────────────────── */
const VideosStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:wght@100..800&display=swap');
    *, *::before, *::after { box-sizing: border-box; }
    a { text-decoration: none; color: inherit; }

    .vd-container {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    .vd-reveal {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.55s ease, transform 0.55s ease;
    }
    .vd-reveal.visible {
      opacity: 1;
      transform: translateY(0);
    }

    .vd-eyebrow {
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
    .vd-eyebrow-line {
      display: inline-block;
      width: 24px;
      height: 2px;
      background: ${T.accent};
      border-radius: 2px;
      flex-shrink: 0;
    }

    .vd-featured {
      position: relative;
      border-radius: ${T.radiusLg};
      overflow: hidden;
      cursor: pointer;
      background: ${T.surfaceHigh};
      aspect-ratio: 16/7.5;
    }
    .vd-featured img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s ease;
    }
    .vd-featured:hover img {
      transform: scale(1.04);
    }
    .vd-featured-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(10,28,18,0.82) 0%, rgba(10,28,18,0.25) 55%, rgba(10,28,18,0.05) 100%);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: clamp(20px, 3vw, 36px);
    }
    .vd-featured-badge {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 14px;
      border-radius: 20px;
      background: ${T.accent};
      color: #fff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
    }
    .vd-featured-play {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: clamp(56px, 6vw, 76px);
      height: clamp(56px, 6vw, 76px);
      border-radius: 50%;
      background: rgba(255,255,255,0.92);
      color: ${T.accentDim};
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.25s ease, background 0.25s ease;
      box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    }
    .vd-featured:hover .vd-featured-play {
      transform: translate(-50%, -50%) scale(1.08);
      background: #fff;
    }
    .vd-featured-info h3 {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(18px, 2.6vw, 26px);
      color: #fff;
      line-height: 1.25;
      margin: 0 0 6px;
      letter-spacing: -0.01em;
    }
    .vd-featured-info p {
      font-size: clamp(13px, 1.1vw, 14.5px);
      color: rgba(255,255,255,0.78);
      line-height: 1.6;
      max-width: 560px;
      margin: 0 0 10px;
    }
    .vd-featured-meta {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 12.5px;
      color: rgba(255,255,255,0.7);
      flex-wrap: wrap;
    }
    .vd-featured-meta span {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .vd-grid {
      display: grid;
      gap: 16px;
      grid-template-columns: 1fr;
    }
    @media (min-width: 640px) {
      .vd-grid { grid-template-columns: repeat(2, 1fr); gap: 20px; }
    }
    @media (min-width: 980px) {
      .vd-grid { grid-template-columns: repeat(3, 1fr); }
    }
    .vd-grid > * { min-width: 0; }

    .vd-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
      cursor: pointer;
      display: flex;
      flex-direction: column;
    }
    .vd-card:hover {
      border-color: rgba(243,156,18,0.35);
      transform: translateY(-4px);
      box-shadow: 0 14px 32px rgba(0,0,0,0.09);
    }
    .vd-card-thumb-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 16/9;
      overflow: hidden;
      background: ${T.surfaceHigh};
    }
    .vd-card-thumb {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .vd-card:hover .vd-card-thumb {
      transform: scale(1.06);
    }
    .vd-card-dim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(10,28,18,0.45) 0%, rgba(10,28,18,0.06) 50%, transparent 100%);
    }
    .vd-card-play {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(255,255,255,0.92);
      color: ${T.accentDim};
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.25s ease, background 0.25s ease;
      box-shadow: 0 6px 18px rgba(0,0,0,0.25);
    }
    .vd-card:hover .vd-card-play {
      transform: translate(-50%, -50%) scale(1.1);
      background: #fff;
    }
    .vd-card-body {
      padding: 14px 16px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }
    .vd-card-title {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 15.5px;
      color: ${T.textPrimary};
      line-height: 1.35;
      margin: 0;
    }
    .vd-card-desc {
      font-size: 13px;
      color: ${T.textSec};
      line-height: 1.6;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .vd-card-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid ${T.border};
      font-size: 11.5px;
      color: ${T.textMuted};
    }
    .vd-card-category {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 10px;
      background: ${T.accentSubtle};
      border-radius: 20px;
      color: ${T.accentDim};
      font-weight: 600;
      font-size: 11px;
      white-space: nowrap;
    }
    .vd-card-date {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }

    /* ── Modal ────────────────────────────────────────────────────────── */
    .vd-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(8, 14, 11, 0.78);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(14px, 4vw, 40px);
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .vd-modal-backdrop.vd-modal-open {
      opacity: 1;
    }
    .vd-modal {
      position: relative;
      width: 100%;
      max-width: 920px;
      max-height: 92vh;
      overflow-y: auto;
      background: ${T.surface};
      border-radius: ${T.radiusLg};
      box-shadow: 0 30px 80px rgba(0,0,0,0.45);
      transform: translateY(18px) scale(0.97);
      opacity: 0;
      transition: transform 0.28s cubic-bezier(.2,.8,.2,1), opacity 0.28s ease;
    }
    .vd-modal-backdrop.vd-modal-open .vd-modal {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    .vd-modal-close {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 2;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: none;
      background: rgba(10, 28, 18, 0.55);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.2s, transform 0.2s;
    }
    .vd-modal-close:hover {
      background: rgba(10, 28, 18, 0.8);
      transform: scale(1.06);
    }
    .vd-modal-player {
      position: relative;
      width: 100%;
      aspect-ratio: 16/9;
      background: #0a0f0c;
      border-radius: ${T.radiusLg} ${T.radiusLg} 0 0;
      overflow: hidden;
    }
    .vd-modal-player iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }
    .vd-modal-info {
      padding: clamp(18px, 3vw, 28px) clamp(20px, 3vw, 32px) clamp(22px, 3vw, 30px);
    }
    .vd-modal-title {
      font-family: ${T.fontDisplay};
      font-weight: 800;
      font-size: clamp(18px, 2.4vw, 24px);
      color: ${T.textPrimary};
      line-height: 1.3;
      margin: 0 0 10px;
      letter-spacing: -0.01em;
    }
    .vd-modal-desc {
      font-size: 14px;
      color: ${T.textSec};
      line-height: 1.7;
      margin: 0;
    }
    .vd-modal-meta {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 12px;
      font-size: 13px;
      color: ${T.textMuted};
    }
    .vd-modal-meta span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .vd-status {
      text-align: center;
      padding: clamp(40px, 6vw, 64px) 0;
      color: ${T.textMuted};
      font-size: 14px;
    }
    .vd-status-retry {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 14px;
      padding: 9px 20px;
      background: ${T.accent};
      color: #fff;
      border: none;
      border-radius: ${T.radiusSm};
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }

    @media (max-width: 640px) {
      .vd-featured { aspect-ratio: 4/3.4; }
      .vd-featured-meta { gap: 10px; }
      .vd-modal { max-height: 96vh; border-radius: ${T.radius}; }
      .vd-modal-player { border-radius: ${T.radius} ${T.radius} 0 0; }
      .vd-modal-close { top: 8px; right: 8px; width: 34px; height: 34px; }
    }
    .vd-modal::-webkit-scrollbar {
      display: none;
    }
  `}</style>
);

/* ─── Hero ────────────────────────────────────────────────────────────── */
function VideosHero() {
  return (
    <PageHero
      badge="KUBAA VIDEOS"
      title="Videos & "
      titleGrad="Media"
      subtitle="Explore event highlights, alumni stories, academic activities, interviews, and memorable moments from the KUBAA community."
      containerClass="vd-container"
    />
  );
}

/* ─── Video Modal ─────────────────────────────────────────────────────── */
function VideoModal({ video, onClose }) {
  const [isOpen, setIsOpen] = useState(false);
  const modalRef = useRef(null);

  // open animation after mount
  useEffect(() => {
    requestAnimationFrame(() => setIsOpen(true));
  }, []);

  // escape key
  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  if (!video) return null;

  const embedUrl = video.embedUrl.includes("?")
    ? `${video.embedUrl}&autoplay=1`
    : `${video.embedUrl}?autoplay=1`;

  return (
    <div
      className={`vd-modal-backdrop ${isOpen ? "vd-modal-open" : ""}`}
    >
      <div className="vd-modal" ref={modalRef}>
        <button className="vd-modal-close" onClick={onClose}>
          {Icons.close}
        </button>
        <div className="vd-modal-player">
          <iframe
            src={embedUrl}
            title={video.title}
            allow="autoplay; encrypted-media; fullscreen"
            allowFullScreen
          />
        </div>
        <div className="vd-modal-info">
          <h2 className="vd-modal-title">{video.title}</h2>
          <p className="vd-modal-desc">{video.description}</p>
          <div className="vd-modal-meta">
            <span>{Icons.tag} {video.category}</span>
            <span>{Icons.calendar} {video.date}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Featured Video ──────────────────────────────────────────────────── */
function FeaturedVideo({ video, onPlay }) {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(40px, 5vw, 60px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="vd-container">
        <div className="vd-reveal" ref={ref}>
          <div className="vd-eyebrow">
            <span className="vd-eyebrow-line" />
            Featured Video
          </div>
          <h2 style={{
            fontFamily: T.fontDisplay,
            fontWeight: 800,
            fontSize: "clamp(22px, 3vw, 32px)",
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            color: T.textPrimary,
            marginBottom: 20,
          }}>
            Now Playing
          </h2>
          <div className="vd-featured" onClick={() => onPlay(video)}>
            <img src={video.thumbnail} alt={video.title} />
            <div className="vd-featured-overlay">
              <span className="vd-featured-badge">{Icons.tag} {video.category}</span>
              <div className="vd-featured-info">
                <h3>{video.title}</h3>
                <p>{video.description}</p>
                <div className="vd-featured-meta">
                  <span>{Icons.calendar} {video.date}</span>
                </div>
              </div>
            </div>
            <div className="vd-featured-play" aria-hidden>{Icons.play}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Video Card ───────────────────────────────────────────────────────── */
function VideoCard({ video, onPlay }) {
  return (
    <div className="vd-card" onClick={() => onPlay(video)}>
      <div className="vd-card-thumb-wrap">
        <img src={video.thumbnail} alt={video.title} className="vd-card-thumb" />
        <div className="vd-card-dim" aria-hidden />
        <div className="vd-card-play" aria-hidden>{Icons.play}</div>
      </div>
      <div className="vd-card-body">
        <h3 className="vd-card-title">{video.title}</h3>
        <p className="vd-card-desc">{video.description}</p>
        <div className="vd-card-meta">
          <span className="vd-card-category">{Icons.tag} {video.category}</span>
          <span className="vd-card-date">{Icons.calendar} {video.date}</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Video Grid ───────────────────────────────────────────────────────── */
function VideoGrid({ videos, onPlay }) {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(48px, 6vw, 80px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}` }}>
      <div className="vd-container">
        <div className="vd-reveal" ref={ref}>
          <div className="vd-eyebrow">
            <span className="vd-eyebrow-line" />
            All Videos
          </div>
          <h2 style={{
            fontFamily: T.fontDisplay,
            fontWeight: 800,
            fontSize: "clamp(22px, 3vw, 32px)",
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            color: T.textPrimary,
            marginBottom: 20,
          }}>
            More From KUBAA
          </h2>
          <div className="vd-grid">
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} onPlay={onPlay} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Loading / Error / Empty States ─────────────────────────────────── */
function VideosLoading() {
  return (
    <section style={{ padding: "clamp(40px, 5vw, 60px) 0", background: T.bg }}>
      <div className="vd-container">
        <p className="vd-status">Loading videos…</p>
      </div>
    </section>
  );
}

function VideosError({ onRetry }) {
  return (
    <section style={{ padding: "clamp(40px, 5vw, 60px) 0", background: T.bg }}>
      <div className="vd-container">
        <div className="vd-status">
          <p>We couldn't load videos right now. Please try again.</p>
          <button className="vd-status-retry" onClick={onRetry}>Retry</button>
        </div>
      </div>
    </section>
  );
}

function VideosEmpty() {
  return (
    <section style={{ padding: "clamp(40px, 5vw, 60px) 0", background: T.bg }}>
      <div className="vd-container">
        <p className="vd-status">No videos have been added yet. Check back soon.</p>
      </div>
    </section>
  );
}

/* ─── CTA Strip ────────────────────────────────────────────────────────── */
function VideosCTA() {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(48px, 6vw, 64px) 0", background: T.bg, borderTop: `1px solid ${T.border}` }}>
      <div className="vd-container">
        <div className="vd-reveal" ref={ref}>
          <div style={{
            background: "linear-gradient(135deg, #1a2a3a 0%, #0a3b5c 60%, #0d2035 100%)",
            borderRadius: T.radiusLg,
            padding: "clamp(32px, 4vw, 48px) clamp(24px, 4vw, 48px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 24,
          }}>
            <div>
              <h3 style={{
                fontFamily: T.fontDisplay,
                fontWeight: 800,
                fontSize: "clamp(20px, 2.5vw, 28px)",
                color: "#fff",
                marginBottom: 8,
                letterSpacing: "-0.01em",
              }}>
                Have Footage to Share?
              </h3>
              <p style={{
                fontSize: "clamp(13.5px, 1.2vw, 15px)",
                color: "rgba(255,255,255,0.7)",
                maxWidth: 460,
                lineHeight: 1.65,
                margin: 0,
              }}>
                If you recorded a KUBAA event or have an alumni story worth telling, we'd love to feature it here.
              </p>
            </div>
            <Link
              to="/contact"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 28px",
                background: T.accent,
                color: "#fff",
                fontFamily: T.fontDisplay,
                fontWeight: 700,
                fontSize: "clamp(13px, 1.1vw, 14px)",
                borderRadius: T.radiusSm,
                textDecoration: "none",
                transition: "all 0.22s",
                boxShadow: "0 2px 12px rgba(243,156,18,0.3)",
                whiteSpace: "nowrap",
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

/* ─── Main Export ────────────────────────────────────────────────────── */
export default function VideosPage() {
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [videos, setVideos] = useState([]);
  const [status, setStatus] = useState("loading"); // 'loading' | 'success' | 'error'

  const fetchVideos = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await publicVideoApi.getAll({
        per_page: 100,
        sort_field: "sort_order",
        sort_order: "asc",
      });
      const list = (data?.data || []).map(mapVideo);
      setVideos(list);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const handlePlay = useCallback((video) => {
    setSelectedVideo(video);
  }, []);

  const handleClose = useCallback(() => {
    setSelectedVideo(null);
  }, []);

  const featuredVideo = videos[0];
  const gridVideos = videos.slice(1);

  return (
    <>
      <PageHeroStyles />
      <VideosStyles />
      <main>
        <VideosHero />
        {status === "loading" && <VideosLoading />}
        {status === "error" && <VideosError onRetry={fetchVideos} />}
        {status === "success" && videos.length === 0 && <VideosEmpty />}
        {status === "success" && videos.length > 0 && (
          <>
            <FeaturedVideo video={featuredVideo} onPlay={handlePlay} />
            {gridVideos.length > 0 && (
              <VideoGrid videos={gridVideos} onPlay={handlePlay} />
            )}
          </>
        )}
        <VideosCTA />
      </main>
      {selectedVideo && (
        <VideoModal video={selectedVideo} onClose={handleClose} />
      )}
    </>
  );
}