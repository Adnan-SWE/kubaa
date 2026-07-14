/**
 * KUBAA — News Listing Page
 *
 * Fetches live data from GET /api/public/news.
 * Mirrors the architecture of EventsPage.jsx.
 *
 * Hero section now uses the same PageHero component as Events.jsx,
 * with a clean gradient header (no background image).
 * Search is placed below the hero, matching the Events layout.
 */

import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import PageHero, { PageHeroStyles } from "./PageHero";

/* ─────────────────────────────────────────────────────────────────────────
   CONFIG
   ───────────────────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";
const PER_PAGE = 9;

/* ─────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS
   ───────────────────────────────────────────────────────────────────────── */
const T = {
  bg:          "#f8fafc",
  bgDeep:      "#ffffff",
  surface:     "#f1f5f9",
  border:      "rgba(0,0,0,0.06)",
  borderMid:   "rgba(0,0,0,0.11)",

  navy:        "#1a2a3a",
  navyMid:     "#0a3b5c",

  accent:      "#f39c12",
  accentDim:   "#d68910",
  accentGlow:  "rgba(243,156,18,0.18)",
  accentSub:   "rgba(243,156,18,0.08)",

  green:       "#1f8a4c",
  greenSub:    "rgba(31,138,76,0.08)",

  textPrimary: "#0f1e2e",
  textSec:     "#475569",
  textMuted:   "#94a3b8",

  font:        "'Ubuntu Sans', sans-serif",
  radius:      "14px",
  radiusSm:    "10px",
  radiusLg:    "20px",
};

/* ─────────────────────────────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────────────────────────────── */
const fmtDate = (raw) => {
  if (!raw) return "";
  const d = new Date(raw);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

const stripHtml = (html) => {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").trim();
};

/* ─────────────────────────────────────────────────────────────────────────
   SVG ICONS
   ───────────────────────────────────────────────────────────────────────── */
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
  arrow:     <Ico size={14}><path d="M5 12h14M12 5l7 7-7 7"/></Ico>,
  search:    <Ico size={15}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></Ico>,
  newspaper: <Ico size={40}><rect x="4" y="4" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h6M8 16h4"/></Ico>,
  chevRight: <Ico size={14}><polyline points="9 18 15 12 9 6"/></Ico>,
  chevLeft:  <Ico size={14}><polyline points="15 18 9 12 15 6"/></Ico>,
};

/* ─────────────────────────────────────────────────────────────────────────
   DATA FETCHING HOOK
   ───────────────────────────────────────────────────────────────────────── */
function usePublicNews({ page, search }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page,
        per_page: PER_PAGE,
        sort_field: "created_at",
        sort_order: "desc",
        ...(search ? { search } : {}),
      });
      const res = await fetch(`${API_BASE}/public/news?${params}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, retry: load };
}

/* ─────────────────────────────────────────────────────────────────────────
   SKELETON CARD
   ───────────────────────────────────────────────────────────────────────── */
function SkeletonCard() {
  return (
    <article style={{
      background: T.bgDeep,
      border: `1px solid ${T.border}`,
      borderRadius: T.radiusLg,
      overflow: "hidden",
    }}>
      <div style={{
        height: 200,
        background: `linear-gradient(90deg, ${T.surface} 25%, #e2e8f0 50%, ${T.surface} 75%)`,
        backgroundSize: "400% 100%",
        animation: "sk-shimmer 1.4s infinite linear",
      }} />
      <div style={{ padding: "22px 22px 24px" }}>
        {[70, 90, 55].map((w, i) => (
          <div key={i} style={{
            height: i === 0 ? 12 : 10,
            width: `${w}%`,
            borderRadius: 6,
            background: `linear-gradient(90deg, ${T.surface} 25%, #e2e8f0 50%, ${T.surface} 75%)`,
            backgroundSize: "400% 100%",
            animation: "sk-shimmer 1.4s infinite linear",
            marginBottom: i < 2 ? 10 : 0,
          }} />
        ))}
      </div>
      <style>{`@keyframes sk-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}`}</style>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   NEWS CARD
   ───────────────────────────────────────────────────────────────────────── */
function NewsCard({ item }) {
  const dateRaw   = item.published_date || item.created_at;
  const dateLabel = fmtDate(dateRaw);
  const excerpt   = stripHtml(item.description).slice(0, 140) + (stripHtml(item.description).length > 140 ? "…" : "");

  return (
    <article style={{
      background: T.bgDeep,
      border: `1px solid ${T.border}`,
      borderRadius: T.radiusLg,
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      transition: "box-shadow 0.22s, transform 0.22s, border-color 0.22s",
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "0 8px 28px rgba(0,0,0,0.09)";
        e.currentTarget.style.transform = "translateY(-3px)";
        e.currentTarget.style.borderColor = T.borderMid;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "none";
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = T.border;
      }}
    >
      {/* Thumbnail */}
      <div style={{
        height: 200,
        background: `linear-gradient(135deg, ${T.navy} 0%, #1f3a50 100%)`,
        overflow: "hidden",
        flexShrink: 0,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            loading="lazy"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <div style={{ opacity: 0.12, color: "#fff" }}>{Icons.newspaper}</div>
        )}
        {/* Date badge overlay */}
        {dateLabel && (
          <div style={{
            position: "absolute",
            bottom: 10,
            left: 12,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            background: "rgba(8,18,28,0.72)",
            backdropFilter: "blur(6px)",
            color: "rgba(255,255,255,0.88)",
            fontSize: 11.5,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 20,
          }}>
            <span style={{ color: T.accent, display: "flex" }}>{Icons.calendar}</span>
            {dateLabel}
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{
        padding: "20px 22px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        flex: 1,
      }}>
        <h3 style={{
          fontSize: "clamp(14.5px, 1.5vw, 16px)",
          fontWeight: 800,
          color: T.textPrimary,
          lineHeight: 1.3,
          letterSpacing: "-0.01em",
          margin: 0,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}>
          {item.title}
        </h3>

        {excerpt && (
          <p style={{
            fontSize: 13.5,
            color: T.textSec,
            lineHeight: 1.7,
            margin: 0,
            flex: 1,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}>
            {excerpt}
          </p>
        )}

        <Link
          to={`/news/${item.slug}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 13,
            fontWeight: 700,
            color: T.accent,
            textDecoration: "none",
            marginTop: "auto",
            paddingTop: 8,
            transition: "gap 0.18s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.gap = "9px")}
          onMouseLeave={(e) => (e.currentTarget.style.gap = "5px")}
        >
          Read More {Icons.arrow}
        </Link>
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGINATION
   ───────────────────────────────────────────────────────────────────────── */
function Pager({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null;
  const { current_page, last_page } = meta;

  const pages = [];
  for (let i = 1; i <= last_page; i++) {
    if (i === 1 || i === last_page || Math.abs(i - current_page) <= 1) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "…") {
      pages.push("…");
    }
  }

  const btnBase = {
    minWidth: 36,
    height: 36,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: T.radiusSm,
    border: `1.5px solid ${T.border}`,
    background: "transparent",
    cursor: "pointer",
    fontFamily: T.font,
    fontSize: 13.5,
    fontWeight: 600,
    color: T.textSec,
    transition: "all 0.16s",
    padding: "0 8px",
  };

  return (
    <div style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      marginTop: 48,
      flexWrap: "wrap",
    }}>
      <button
        style={{ ...btnBase, opacity: current_page === 1 ? 0.4 : 1 }}
        onClick={() => current_page > 1 && onPage(current_page - 1)}
        disabled={current_page === 1}
        onMouseEnter={(e) => { if (current_page > 1) e.currentTarget.style.borderColor = T.accent; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; }}
      >
        {Icons.chevLeft}
      </button>

      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`dot-${i}`} style={{ color: T.textMuted, fontSize: 13, padding: "0 4px" }}>…</span>
        ) : (
          <button
            key={p}
            style={{
              ...btnBase,
              ...(p === current_page ? {
                background: T.accent,
                borderColor: T.accent,
                color: "#fff",
                boxShadow: `0 2px 8px ${T.accentGlow}`,
              } : {}),
            }}
            onClick={() => p !== current_page && onPage(p)}
            onMouseEnter={(e) => {
              if (p !== current_page) e.currentTarget.style.borderColor = T.accent;
            }}
            onMouseLeave={(e) => {
              if (p !== current_page) e.currentTarget.style.borderColor = T.border;
            }}
          >
            {p}
          </button>
        )
      )}

      <button
        style={{ ...btnBase, opacity: current_page === last_page ? 0.4 : 1 }}
        onClick={() => current_page < last_page && onPage(current_page + 1)}
        disabled={current_page === last_page}
        onMouseEnter={(e) => { if (current_page < last_page) e.currentTarget.style.borderColor = T.accent; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; }}
      >
        {Icons.chevRight}
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MAIN COMPONENT
   ───────────────────────────────────────────────────────────────────────── */
export default function NewsPage() {
  const [page, setPage]       = useState(1);
  const [search, setSearch]   = useState("");
  const [query, setQuery]     = useState("");   // debounced value sent to API

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, loading, error } = usePublicNews({ page, search: query });

  const news = data?.data ?? [];
  const meta = data
    ? {
        current_page: data.current_page,
        last_page:    data.last_page,
        total:        data.total,
      }
    : null;

  return (
    <div style={{
      fontFamily: T.font,
      background: T.bg,
      minHeight: "100vh",
      color: T.textPrimary,
      WebkitFontSmoothing: "antialiased",
    }}>
      {/* ── PageHero (same as Events) ─────────────────────────────── */}
      <PageHeroStyles />
      <PageHero
        badge="KUBAA NEWS"
        title="News & "
        titleGrad="Updates"
        subtitle="Latest updates, announcements, and stories from the KUBAA community."
        containerClass="nw-container"
      />

      {/* ── Main content ─────────────────────────────────────────────── */}
      <section style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "clamp(36px, 5vw, 64px) clamp(16px, 4vw, 56px)",
      }}>

        {/* Search — moved out of the hero (the restored hero design has no
            input in it); still drives the exact same debounced API call. */}
        <div style={{
          display: "none",
          alignItems: "center",
          gap: 10,
          background: T.bgDeep,
          border: `1.5px solid ${T.border}`,
          borderRadius: T.radiusSm,
          padding: "0 14px",
          maxWidth: 420,
          marginBottom: 28,
        }}>
          <span style={{ color: T.textMuted, flexShrink: 0 }}>{Icons.search}</span>
          <input
            type="text"
            placeholder="Search news…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: T.textPrimary,
              fontFamily: T.font,
              fontSize: 14,
              padding: "12px 0",
            }}
          />
        </div>


        {/* Error state */}
        {error && !loading && (
          <div style={{
            textAlign: "center",
            padding: "60px 24px",
            color: T.textMuted,
            fontSize: 15,
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <p>Failed to load news. Please try again.</p>
          </div>
        )}

        {/* Grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
          gap: "clamp(16px, 2.5vw, 28px)",
        }}>
          {loading
            ? Array.from({ length: PER_PAGE }).map((_, i) => <SkeletonCard key={i} />)
            : news.map((item) => <NewsCard key={item.id} item={item} />)
          }
        </div>

        {/* Empty state */}
        {!loading && !error && news.length === 0 && (
          <div style={{
            textAlign: "center",
            padding: "80px 24px",
            color: T.textMuted,
          }}>
            <div style={{
              width: 60, height: 60,
              borderRadius: 14,
              background: T.accentSub,
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 16px",
              color: T.accent,
            }}>
              {Icons.newspaper}
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: T.textPrimary, marginBottom: 8 }}>
              {query ? "No results found" : "No news yet"}
            </h3>
            <p style={{ fontSize: 14, color: T.textMuted }}>
              {query ? `Try a different search term.` : "Check back soon for updates."}
            </p>
          </div>
        )}

        {/* Pagination */}
        <Pager meta={meta} onPage={setPage} />
      </section>

      {/* Container class for PageHero */}
      <style>{`
        .nw-container {
          max-width: 1160px;
          margin: 0 auto;
          padding: 0 clamp(18px, 4vw, 48px);
        }
      `}</style>
    </div>
  );
}