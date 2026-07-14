/**
 * KUBAA — Podcast Listing Page  (src/front/ActivitiesPage.jsx)
 *
 * Public page — fetches from GET /api/public/activities (no auth).
 * Cards open the shared PodcastPlayerModal.
 * Modal now respects closeOnBackdrop={false} to prevent closing on backdrop clicks.
 */

import { useState, useEffect, useCallback } from "react";
import PageHero, { PageHeroStyles } from "./PageHero";
import PodcastPlayerModal from "./PodcastPlayerModal";

/* ─── Config ───────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";
const PER_PAGE = 9;

/* ─── Tokens ─────────────────────────────────────────────────────────────── */
const T = {
  bg:          "#f8fafc",
  bgDeep:      "#ffffff",
  surface:     "#f1f5f9",
  border:      "rgba(0,0,0,0.06)",
  borderMid:   "rgba(0,0,0,0.11)",
  navy:        "#1a2a3a",
  accent:      "#f39c12",
  accentDim:   "#d68910",
  accentGlow:  "rgba(243,156,18,0.18)",
  accentSub:   "rgba(243,156,18,0.08)",
  green:       "#27ae60",
  textPrimary: "#0f1e2e",
  textSec:     "#475569",
  textMuted:   "#94a3b8",
  font:        "'Ubuntu Sans', sans-serif",
  radius:      "14px",
  radiusSm:    "10px",
  radiusLg:    "20px",
};

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
const fmtDate = (raw) => {
  if (!raw) return "";
  const d = new Date(raw);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/* ─── SVG icons ──────────────────────────────────────────────────────────── */
const Ico = ({ size = 16, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ display: "block", flexShrink: 0 }}>
    {children}
  </svg>
);
const Icons = {
  calendar:  <Ico><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></Ico>,
  search:    <Ico size={15}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></Ico>,
  podcast:   <Ico size={40}><path d="M12 1a4 4 0 0 0-4 4v6a4 4 0 0 0 8 0V5a4 4 0 0 0-4-4Z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></Ico>,
  chevRight: <Ico size={14}><polyline points="9 18 15 12 9 6"/></Ico>,
  chevLeft:  <Ico size={14}><polyline points="15 18 9 12 15 6"/></Ico>,
};

const PlayIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5v14l11-7z" />
  </svg>
);

/* ─── Data hook ──────────────────────────────────────────────────────────── */
function usePublicPodcasts({ page, search }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page,
        per_page:   PER_PAGE,
        sort_field: "activities_date",
        sort_order: "desc",
        ...(search ? { search } : {}),
      });
      const res = await fetch(`${API_BASE}/public/activities?${params}`, {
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

/* ─── Skeleton card ──────────────────────────────────────────────────────── */
function SkeletonCard() {
  return (
    <article style={{
      background: T.bgDeep, border: `1px solid ${T.border}`,
      borderRadius: T.radiusLg, overflow: "hidden",
    }}>
      <div style={{
        height: 200,
        background: `linear-gradient(90deg,${T.surface} 25%,#e2e8f0 50%,${T.surface} 75%)`,
        backgroundSize: "400% 100%",
        animation: "act-sk 1.4s infinite linear",
      }} />
      <div style={{ padding: "22px 22px 24px" }}>
        {[70, 90, 55].map((w, i) => (
          <div key={i} style={{
            height: i === 0 ? 13 : 10, width: `${w}%`, borderRadius: 6,
            background: `linear-gradient(90deg,${T.surface} 25%,#e2e8f0 50%,${T.surface} 75%)`,
            backgroundSize: "400% 100%",
            animation: "act-sk 1.4s infinite linear",
            marginBottom: i < 2 ? 10 : 0,
          }} />
        ))}
      </div>
      <style>{`@keyframes act-sk{0%{background-position:100% 0}100%{background-position:-100% 0}}`}</style>
    </article>
  );
}

/* ─── Podcast card ──────────────────────────────────────────────────────── */
function PodcastCard({ item, onPlay }) {
  const dateLabel = fmtDate(item.date);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onPlay(item)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onPlay(item); }}
      style={{
        background: T.bgDeep, border: `1px solid ${T.border}`,
        borderRadius: T.radiusLg, overflow: "hidden",
        display: "flex", flexDirection: "column", flex: 1,
        cursor: "pointer",
        transition: "box-shadow 0.22s, transform 0.22s, border-color 0.22s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow   = "0 8px 28px rgba(0,0,0,0.09)";
        e.currentTarget.style.transform   = "translateY(-3px)";
        e.currentTarget.style.borderColor = T.borderMid;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow   = "none";
        e.currentTarget.style.transform   = "translateY(0)";
        e.currentTarget.style.borderColor = T.border;
      }}
    >
      {/* Thumbnail */}
      <div style={{
        height: 200, flexShrink: 0, overflow: "hidden", position: "relative",
        background: `linear-gradient(135deg,${T.navy} 0%,#1f3a50 100%)`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {item.thumbnail_url ? (
          <img src={item.thumbnail_url} alt={item.title} loading="lazy"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        ) : (
          <div style={{ opacity: 0.12, color: "#fff" }}>{Icons.podcast}</div>
        )}

        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(0deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 45%)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{
            width: 46, height: 46, borderRadius: "50%",
            background: "rgba(255,255,255,0.92)", color: T.accentDim,
            display: "flex", alignItems: "center", justifyContent: "center",
            paddingLeft: 2, boxShadow: "0 6px 18px rgba(0,0,0,0.22)",
          }}>
            <PlayIcon />
          </div>
        </div>

        {dateLabel && (
          <div style={{
            position: "absolute", bottom: 10, left: 12,
            display: "inline-flex", alignItems: "center", gap: 5,
            background: "rgba(8,18,28,0.72)", backdropFilter: "blur(6px)",
            color: "rgba(255,255,255,0.88)", fontSize: 11.5, fontWeight: 600,
            padding: "4px 10px", borderRadius: 20,
          }}>
            <span style={{ color: T.accent, display: "flex" }}>{Icons.calendar}</span>
            {dateLabel}
          </div>
        )}
        {item.tag && (
          <div style={{
            position: "absolute", top: 10, right: 12,
            background: "rgba(39,174,96,0.85)", backdropFilter: "blur(6px)",
            color: "#fff", fontSize: 10.5, fontWeight: 700,
            padding: "4px 10px", borderRadius: 20, letterSpacing: "0.3px",
          }}>
            {item.tag}
          </div>
        )}
      </div>

      <div style={{
        padding: "20px 22px", display: "flex",
        flexDirection: "column", gap: 8, flex: 1,
      }}>
        <h3 style={{
          fontSize: "clamp(14.5px,1.5vw,16px)", fontWeight: 800, fontFamily: T.font,
          color: T.textPrimary, lineHeight: 1.32, margin: 0,
          display: "-webkit-box", WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical", overflow: "hidden",
        }}>
          {item.title}
        </h3>
        {item.sub_title && (
          <p style={{ fontSize: "clamp(13px,1.2vw,14px)", color: T.textSec, lineHeight: 1.65, margin: 0 }}>
            {item.sub_title}
          </p>
        )}
        <div style={{
          marginTop: "auto", paddingTop: 12,
          display: "flex", alignItems: "center", gap: 6,
          fontSize: 12.5, fontWeight: 700, color: T.accentDim,
          letterSpacing: "0.3px",
        }}>
          <PlayIcon size={14} />
          Play Episode
        </div>
      </div>
    </article>
  );
}

/* ─── Pagination ──────────────────────────────────────────────────────────── */
function Pager({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null;
  const { current_page, last_page } = meta;
  const pages = [];
  for (let i = 1; i <= last_page; i++) {
    if (i === 1 || i === last_page || Math.abs(i - current_page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const btnBase = {
    minWidth: 36, height: 36, display: "inline-flex",
    alignItems: "center", justifyContent: "center",
    borderRadius: T.radiusSm, border: `1.5px solid ${T.border}`,
    background: "transparent", cursor: "pointer",
    fontFamily: T.font, fontSize: 13.5, fontWeight: 600,
    color: T.textSec, transition: "all 0.16s", padding: "0 8px",
  };
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 48, flexWrap: "wrap" }}>
      <button style={{ ...btnBase, opacity: current_page === 1 ? 0.4 : 1 }}
        onClick={() => current_page > 1 && onPage(current_page - 1)} disabled={current_page === 1}
        onMouseEnter={(e) => { if (current_page > 1) e.currentTarget.style.borderColor = T.accent; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; }}>
        {Icons.chevLeft}
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`d${i}`} style={{ color: T.textMuted, fontSize: 13, padding: "0 4px" }}>…</span>
        ) : (
          <button key={p}
            style={{ ...btnBase, ...(p === current_page ? { background: T.accent, borderColor: T.accent, color: "#fff", boxShadow: `0 2px 8px ${T.accentGlow}` } : {}) }}
            onClick={() => p !== current_page && onPage(p)}
            onMouseEnter={(e) => { if (p !== current_page) e.currentTarget.style.borderColor = T.accent; }}
            onMouseLeave={(e) => { if (p !== current_page) e.currentTarget.style.borderColor = T.border; }}>
            {p}
          </button>
        )
      )}
      <button style={{ ...btnBase, opacity: current_page === last_page ? 0.4 : 1 }}
        onClick={() => current_page < last_page && onPage(current_page + 1)} disabled={current_page === last_page}
        onMouseEnter={(e) => { if (current_page < last_page) e.currentTarget.style.borderColor = T.accent; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; }}>
        {Icons.chevRight}
      </button>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────────── */
export default function ActivitiesPage() {
  const [page, setPage]     = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery]   = useState("");
  const [playing, setPlaying] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, loading, error } = usePublicPodcasts({ page, search: query });

  const podcasts = data?.data ?? [];
  const meta = data ? { current_page: data.current_page, last_page: data.last_page, total: data.total } : null;

  return (
    <div style={{ fontFamily: T.font, background: T.bg, minHeight: "100vh", color: T.textPrimary, WebkitFontSmoothing: "antialiased" }}>
      <PageHeroStyles />
      <PageHero
        badge="KUBAA PODCAST"
        title="Our "
        titleGrad="Podcast"
        subtitle="Listen to conversations, stories, and community updates from KUBAA alumni."
        containerClass="act-container"
      />

      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "clamp(36px,5vw,64px) clamp(16px,4vw,56px)" }}>

        {/* Search */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          background: T.bgDeep, border: `1.5px solid ${T.border}`,
          borderRadius: T.radiusSm, padding: "0 14px",
          maxWidth: 420, marginBottom: 32,
        }}>
          <span style={{ color: T.textMuted, flexShrink: 0 }}>{Icons.search}</span>
          <input type="text" placeholder="Search episodes…" value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1, background: "transparent", border: "none", outline: "none",
              color: T.textPrimary, fontFamily: T.font, fontSize: 14, padding: "12px 0",
            }} />
        </div>

        {/* Error */}
        {error && !loading && (
          <div style={{ textAlign: "center", padding: "60px 24px", color: T.textMuted, fontSize: 15 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <p>Failed to load episodes. Please check your connection and try again.</p>
          </div>
        )}

        {/* Grid */}
        {!error && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
            gap: "clamp(16px,2.5vw,28px)",
          }}>
            {loading
              ? Array.from({ length: PER_PAGE }).map((_, i) => <SkeletonCard key={i} />)
              : podcasts.map((item) => <PodcastCard key={item.id} item={item} onPlay={setPlaying} />)
            }
          </div>
        )}

        {/* Empty */}
        {!loading && !error && podcasts.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 24px", color: T.textMuted }}>
            <div style={{
              width: 60, height: 60, borderRadius: 14, background: T.accentSub,
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 16px", color: T.accent,
            }}>
              {Icons.podcast}
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: T.textPrimary, marginBottom: 8 }}>
              {query ? "No results found" : "No episodes yet"}
            </h3>
            <p style={{ fontSize: 14, color: T.textMuted }}>
              {query ? "Try a different search term." : "Check back soon for new episodes."}
            </p>
          </div>
        )}

        {/* Pagination */}
        <Pager
          meta={meta}
          onPage={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        />
      </section>

      <style>{`.act-container{max-width:1160px;margin:0 auto;padding:0 clamp(18px,4vw,48px)}`}</style>

      {/* ── Modal with backdrop closing disabled ── */}
      {playing && (
        <PodcastPlayerModal
          item={playing}
          onClose={() => setPlaying(null)}
          closeOnBackdrop={false}   // ← prevents closing on backdrop click
        />
      )}
    </div>
  );
}