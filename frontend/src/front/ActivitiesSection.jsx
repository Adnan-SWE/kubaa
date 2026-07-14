/**
 * ActivitiesSection.jsx — Homepage section for Home.jsx
 *
 * Formerly "Latest Activities" — now repurposed into the KUBAA Podcast
 * section, per the Activity → Podcast conversion. Still fetches from the
 * SAME endpoint (GET /api/public/activities?on_homepage=1) — only the
 * Activity records now carry podcast fields (youtube_link, thumbnail,
 * sub_title, tag, sort_order) added via ActivityResource.
 *
 * Does NOT call the Videos API or table — Videos was used only as a
 * design/UX reference for the thumbnail + play-icon card and the
 * embedded-player modal (see PodcastPlayerModal.jsx).
 *
 * Clicking a card no longer navigates to /activities/:id — it opens the
 * shared PodcastPlayerModal with the embedded YouTube player instead.
 */

import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import PodcastPlayerModal from "./PodcastPlayerModal";

/* ─── Config ─────────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Color Tokens — identical to Home.jsx ─────────────────────────────── */
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",

  navy: "#1a2a3a",
  navyDeep: "#0f1e2e",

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

/* ─── Reveal hook ─────────────────────────────────────────────────────────── */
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

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
const fmtDate = (raw) => {
  if (!raw) return "";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
};

/* ─── SVG icons ───────────────────────────────────────────────────────────── */
const CalendarIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

const PlayIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5v14l11-7z" />
  </svg>
);

/* ─── Skeleton card (mimics full‑background layout) ──────────────────────── */
function PodcastSkeleton() {
  return (
    <div style={{
      borderRadius: T.radiusLg,
      overflow: "hidden",
      position: "relative",
      background: "#e2e8f0",
      aspectRatio: "16/9",
      display: "flex",
      alignItems: "center",
    }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0) 100%)",
        backgroundSize: "200% 100%",
        animation: "gw-shimmer 1.8s infinite",
      }} />
      <style>{`
        @keyframes gw-shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
      <div style={{
        position: "relative",
        zIndex: 2,
        padding: "clamp(20px, 4vw, 40px)",
        maxWidth: "65%",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}>
        <div style={{ width: "40%", height: 14, borderRadius: 20, background: "rgba(255,255,255,0.25)" }} />
        <div style={{ width: "70%", height: 24, borderRadius: 6, background: "rgba(255,255,255,0.25)" }} />
        <div style={{ width: "50%", height: 16, borderRadius: 6, background: "rgba(255,255,255,0.2)" }} />
        <div style={{ width: "80%", height: 40, borderRadius: 6, background: "rgba(255,255,255,0.15)" }} />
        <div style={{ width: "30%", height: 36, borderRadius: 30, background: "rgba(255,255,255,0.2)" }} />
      </div>
    </div>
  );
}

/* ─── Podcast card — full‑background thumbnail with play overlay ─────────── */
function PodcastCard({ item, onPlay }) {
  const dateLabel = fmtDate(item.date);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onPlay(item)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onPlay(item); }}
      style={{
        position: "relative",
        borderRadius: T.radiusLg,
        overflow: "hidden",
        aspectRatio: "16/9",
        background: `linear-gradient(145deg, ${T.navyDeep} 0%, #1f3a50 60%, #1e4d2b 100%)`,
        boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
        transition: "transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-5px)";
        e.currentTarget.style.boxShadow = "0 18px 44px rgba(0,0,0,0.10), 0 4px 12px rgba(243,156,18,0.08)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 2px 12px rgba(0,0,0,0.04)";
      }}
    >
      {/* Background thumbnail */}
      {item.thumbnail_url ? (
        <img
          src={item.thumbnail_url}
          alt={item.title}
          loading="lazy"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${T.navyDeep}, #1f3a50)` }} />
      )}

      {/* Overlay gradient */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(90deg, rgba(10,20,30,0.75) 0%, rgba(10,20,30,0.25) 70%, transparent 100%)",
        pointerEvents: "none",
      }} />

      {/* Play icon overlay — centered */}
      <div style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2,
        pointerEvents: "none",
      }}>
        <div style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "rgba(255,255,255,0.92)",
          color: T.accentDim,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingLeft: 3,
          boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
        }}>
          <PlayIcon />
        </div>
      </div>

      {/* Content panel – left‑aligned */}
      <div style={{
        position: "relative",
        zIndex: 2,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "end",
        padding: "clamp(18px, 3.2vw, 32px)",
        maxWidth: "68%",
        color: "#fff",
      }}>
        {dateLabel && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              fontSize: "clamp(11px, 0.9vw, 13px)", fontWeight: 600,
              color: "rgba(255,255,255,0.85)", letterSpacing: "0.2px",
            }}>
              <CalendarIcon />
              {dateLabel}
            </span>
            {item.tag && (
              <span style={{
                fontSize: 10.5, fontWeight: 700, color: "#fff",
                background: "rgba(255,255,255,0.18)", padding: "2px 10px",
                borderRadius: 20, letterSpacing: "0.3px",
              }}>
                {item.tag}
              </span>
            )}
          </div>
        )}

        <h3 style={{
          fontFamily: T.fontDisplay,
          fontWeight: 800,
          fontSize: "clamp(14.5px, 1.5vw, 19px)",
          lineHeight: 1.28,
          margin: 0,
          color: "#fff",
          textShadow: "0 2px 8px rgba(0,0,0,0.3)",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}>
          {item.title}
        </h3>

        {item.sub_title && (
          <p style={{
            fontFamily: T.fontBody,
            fontSize: "clamp(12px, 0.95vw, 13.5px)",
            lineHeight: 1.55,
            margin: 0,
            color: "rgba(255,255,255,0.85)",
            textShadow: "0 1px 4px rgba(0,0,0,0.2)",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}>
            {item.sub_title}
          </p>
        )}
      </div>

      {/* "Podcast" badge – top‑right */}
      <div style={{
        position: "absolute",
        top: 14,
        right: 14,
        zIndex: 3,
        background: "rgba(39,174,96,0.85)",
        backdropFilter: "blur(6px)",
        color: "#fff",
        fontSize: 10,
        fontWeight: 800,
        padding: "4px 12px",
        borderRadius: 30,
        letterSpacing: "0.8px",
        textTransform: "uppercase",
        border: "1px solid rgba(255,255,255,0.15)",
      }}>
        Podcast
      </div>
    </div>
  );
}

/* ─── Main export ─────────────────────────────────────────────────────────── */
export default function ActivitiesSection() {
  const ref = useReveal();
  const [podcasts, setPodcasts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(false);
  const [playing, setPlaying]   = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await fetch(
          `${API_BASE}/public/activities?on_homepage=1&per_page=6`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) setPodcasts(Array.isArray(json.data) ? json.data : []);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // No content + not loading → render nothing (no layout gap)
  if (!loading && !error && podcasts.length === 0) return null;

  return (
    <section
      id="podcast"
      style={{
        padding:    "clamp(40px,4.5vw,64px) 0",
        background: T.bg,
        borderTop:  `1px solid ${T.border}`,
      }}
    >
      <div className="gw-container">

        {/* ── Section header ─────────────────────────────────────────── */}
        <div
          className="gw-reveal"
          ref={ref}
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
              <span style={{ display: "inline-block", width: 22, height: 2.5, background: T.green, borderRadius: 2 }} />
              <span style={{
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: "1.2px",
                textTransform: "uppercase",
                color: T.greenDim,
              }}>
                Listen &amp; Watch
              </span>
            </div>
            <h2 style={{
              fontFamily: T.fontDisplay,
              fontWeight: 700,
              fontSize: "clamp(22px,3vw,35px)",
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
              color: T.textPrimary,
              margin: 0,
            }}>
              KUBAA{" "}
              <span style={{
                background: "linear-gradient(135deg, #f39c12 0%, #27ae60 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}>
                Podcast
              </span>
            </h2>
          </div>

          <div style={{ flexShrink: 0 }}>
            <Link to="/activities" className="gw-btn-ghost gw-projects-header-btn">
              View All Episodes ↗
            </Link>
          </div>
        </div>

        {/* ── Cards ─────────────────────────────────────────────────── */}
        {error ? (
          <div style={{
            textAlign: "center",
            padding: "48px 24px",
            background: T.bgDeep,
            borderRadius: T.radiusLg,
            border: `1px solid ${T.border}`,
          }}>
            <div style={{ fontSize: 32, marginBottom: 10 }}>⚠️</div>
            <p style={{ color: T.textMuted, fontSize: 14, margin: 0 }}>
              Unable to load podcast episodes right now. Please try again later.
            </p>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 340px), 1fr))",
            gap: "clamp(18px,2vw,28px)",
          }}>
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <PodcastSkeleton key={i} />)
              : podcasts.map((item) => <PodcastCard key={item.id} item={item} onPlay={setPlaying} />)
            }
          </div>
        )}

      </div>

      {playing && (
        <PodcastPlayerModal item={playing} onClose={() => setPlaying(null)} />
      )}
    </section>
  );
}
