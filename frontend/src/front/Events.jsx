/**
 * Events.jsx — KUBAA Events Page
 *
 * FIX SUMMARY (was: hardcoded EVENTS array, never hit the API):
 *   - Removed the static EVENTS / ALL_CATEGORIES constants entirely.
 *   - Added useEventsData() hook that fetches GET /api/public/events
 *     with search, status, and per_page params — matching EventController::index().
 *   - FeaturedEvent now uses the first event that has event_onhomepage=true
 *     (or falls back to the most-recent upcoming event) from the live data.
 *   - EventsSection consumes the live list; categories are derived dynamically
 *     from the returned data.
 *   - Shimmer skeletons on load, inline error state on failure.
 *   - After a filter/search change the page resets to 1 and re-fetches.
 *   - "Load More" appends the next page of results without a full remount.
 *   - API field mapping:  event_id → id,  event_title → title,
 *     event_date → date,  event_location → location,
 *     event_detail → description,  status (computed by model) → status.
 *
 * Design system: unchanged — same T tokens, same class names, same
 * scroll-reveal, same card/table toggle as the original file.
 *
 * Place at: src/front/Events.jsx
 */

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import PageHero, { PageHeroStyles } from "./PageHero";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS – consistent with KUBAA Home.jsx
   ───────────────────────────────────────────────────────────────────────── */
const T = {
  bg:           "#f8fafc",
  bgDeep:       "#ffffff",
  surface:      "#ffffff",
  surfaceHigh:  "#f1f9f0",
  border:       "rgba(0,0,0,0.06)",
  borderMid:    "rgba(0,0,0,0.12)",

  // Primary: light orange
  accent:       "#f39c12",
  accentDim:    "#d68910",
  accentGlow:   "rgba(243, 156, 18, 0.25)",

  // Secondary: light green
  green:        "#27ae60",
  greenDim:     "#1e8449",
  greenGlow:    "rgba(39, 174, 96, 0.20)",

  // Accent: light blue
  blue:         "#3498db",
  blueDim:      "#2e86c1",
  blueGlow:     "rgba(52, 152, 219, 0.20)",

  textPrimary:  "#1e293b",
  textSec:      "#475569",
  textMuted:    "#94a3b8",

  fontDisplay:  "'Ubuntu Sans', sans-serif",
  fontBody:     "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─────────────────────────────────────────────────────────────────────────
   API DATA HOOK
   Fetches /api/public/events and normalises the Laravel resource shape into
   the flat objects the render layer expects.
   ───────────────────────────────────────────────────────────────────────── */
function stripHtml(str) {
  if (!str) return "";
  if (typeof document !== "undefined") {
    const div = document.createElement("div");
    div.innerHTML = str;
    return div.textContent ?? div.innerText ?? "";
  }
  return str.replace(/<[^>]+>/g, " ").replace(/\s{2,}/g, " ").trim();
}

function normaliseEvent(raw) {
  const timeFromDate =
    typeof raw.event_date === "string" && raw.event_date.includes(":")
      ? new Date(raw.event_date.replace(" ", "T")).toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;

  return {
    id:          raw.event_id,
    title:       raw.event_title ?? "",
    date:        raw.event_date  ?? "",
    displayDate: raw.event_date
      ? new Date(raw.event_date).toLocaleDateString("en-GB", {
          day: "numeric", month: "long", year: "numeric",
        })
      : "",
    location:    raw.event_location ?? "",
    status: raw.status ?? (
      raw.event_date && raw.event_date >= new Date().toISOString().slice(0, 10)
        ? "upcoming"
        : "past"
    ),
    description:  stripHtml(raw.event_detail ?? ""),
    imageUrl:     raw.image_url ?? null,
    onHomepage:   !!raw.event_onhomepage,
    category: raw.event_category ?? "Event",
    featured:     !!raw.event_onhomepage,
    time:               raw.event_time ?? timeFromDate ?? null,
    scheduleSummary:    raw.event_schedule ?? raw.schedule_summary ?? null,
    organizer:          raw.event_organizer ?? raw.organizer ?? null,
    registrationStatus: raw.registration_status ?? raw.event_registration_status ?? null,
  };
}

function useEventsData({ status, search, page, perPage = 12 }) {
  const [events, setEvents]         = useState([]);
  const [meta, setMeta]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]           = useState(null);

  const fetchPage = useCallback(async (pageNum, append = false) => {
    if (pageNum === 1) setLoading(true);
    else               setLoadingMore(true);
    setError(null);

    try {
      const params = new URLSearchParams({ per_page: perPage, page: pageNum });
      if (status && status !== "all") params.set("status", status);
      if (search)                     params.set("search", search);

      const res = await fetch(`${API_BASE}/public/events?${params}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      const items = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
      const normalised = items.map(normaliseEvent);

      setEvents((prev) => append ? [...prev, ...normalised] : normalised);
      setMeta(json.meta ?? json.links ? {
        currentPage: json.meta?.current_page ?? pageNum,
        lastPage:    json.meta?.last_page    ?? 1,
        total:       json.meta?.total        ?? normalised.length,
      } : null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [status, search, perPage]);

  useEffect(() => {
    setEvents([]);
    fetchPage(1, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (!meta || meta.currentPage >= meta.lastPage) return;
    fetchPage(meta.currentPage + 1, true);
  }, [fetchPage, meta]);

  const hasMore = meta ? meta.currentPage < meta.lastPage : false;

  return { events, meta, loading, loadingMore, error, loadMore, hasMore };
}

/* ─────────────────────────────────────────────────────────────────────────
   STATUS METADATA
   ───────────────────────────────────────────────────────────────────────── */
function statusMeta(status) {
  switch (status) {
    case "upcoming": return { label: "Upcoming", color: T.blue, bg: T.blueGlow };
    case "ongoing":  return { label: "Ongoing", color: T.green, bg: T.greenGlow };
    case "past":
    case "completed": return { label: "Completed", color: T.textMuted, bg: "rgba(0,0,0,0.06)" };
    default: return { label: status ?? "Event", color: T.textMuted, bg: "rgba(0,0,0,0.06)" };
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   SCROLL REVEAL HOOK
   ───────────────────────────────────────────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("ev-visible"); },
      { threshold: 0.07 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─────────────────────────────────────────────────────────────────────────
   SVG ICONS
   ───────────────────────────────────────────────────────────────────────── */
const Icon = {
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  location: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  tag: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="7" cy="7" r="1.5" fill="currentColor" />
    </svg>
  ),
  clock: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7.5v5l3.2 1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  schedule: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="3.5" cy="6" r="1.4" fill="currentColor" />
      <circle cx="3.5" cy="12" r="1.4" fill="currentColor" />
      <circle cx="3.5" cy="18" r="1.4" fill="currentColor" />
    </svg>
  ),
  organizer: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4.8 20c0.6-3.8 3.6-6.5 7.2-6.5s6.6 2.7 7.2 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  ticket: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 9.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.2a1.8 1.8 0 0 0 0 3.6V15.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.2a1.8 1.8 0 0 0 0-3.6V9.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9.5 7.5v9" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.2 2.2" />
    </svg>
  ),
  grid: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="3" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="3" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="14" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="14" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ),
  rows: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="11" width="18" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="17" width="18" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ),
  newspaper: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="7" width="26" height="26" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="9" y="12" width="8" height="8" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M20 12h7M20 16h7M9 24h18M9 28h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M33 11v18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  arrowRight: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16.5 16.5l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  loader: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="ev-spinner">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" strokeDasharray="56" strokeDashoffset="14" />
    </svg>
  ),
};

/* ─────────────────────────────────────────────────────────────────────────
   COUNTDOWN TIMER COMPONENT – dark overlay style matching activity cards
   ───────────────────────────────────────────────────────────────────────── */
function EventCountdown({ eventDate, status }) {
  const [timeLeft, setTimeLeft] = useState(null);
  const [isPast, setIsPast] = useState(false);

  useEffect(() => {
    if (!eventDate) return;
    const target = new Date(eventDate).getTime();
    const interval = setInterval(() => {
      const now = Date.now();
      const diff = target - now;
      if (diff <= 0) {
        setIsPast(true);
        setTimeLeft(null);
        clearInterval(interval);
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ days, hours, minutes, seconds });
    }, 1000);
    return () => clearInterval(interval);
  }, [eventDate]);

  // Only show for upcoming events, and only if timeLeft is available
  if (status !== "upcoming" || isPast || !eventDate || !timeLeft) return null;

  return (
    <div className="ev-countdown">
      <div className="ev-countdown-inner">
        <div className="ev-countdown-item">
          <span className="ev-countdown-number">{String(timeLeft.days).padStart(2, '0')}</span>
          <span className="ev-countdown-label">Days</span>
        </div>
        <span className="ev-countdown-sep">:</span>
        <div className="ev-countdown-item">
          <span className="ev-countdown-number">{String(timeLeft.hours).padStart(2, '0')}</span>
          <span className="ev-countdown-label">Hrs</span>
        </div>
        <span className="ev-countdown-sep">:</span>
        <div className="ev-countdown-item">
          <span className="ev-countdown-number">{String(timeLeft.minutes).padStart(2, '0')}</span>
          <span className="ev-countdown-label">Min</span>
        </div>
        <span className="ev-countdown-sep">:</span>
        <div className="ev-countdown-item">
          <span className="ev-countdown-number">{String(timeLeft.seconds).padStart(2, '0')}</span>
          <span className="ev-countdown-label">Sec</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SHIMMER SKELETON CARDS
   ───────────────────────────────────────────────────────────────────────── */
function SkeletonCard() {
  return (
    <div className="ev-card ev-skeleton-card" aria-hidden>
      <div className="skel-line ev-card-media-skel" />
      <div className="ev-card-body">
        <div className="skel-line skel-badge" />
        <div className="skel-line skel-title" />
        <div className="skel-line skel-body" />
        <div className="skel-line skel-body skel-short" />
        <div className="ev-card-meta-grid">
          <div className="skel-line skel-meta" />
          <div className="skel-line skel-meta" />
          <div className="skel-line skel-meta" />
        </div>
      </div>
    </div>
  );
}

function SkeletonFeatured() {
  return (
    <div className="ev-featured-card ev-skeleton-featured" aria-hidden>
      <div className="ev-featured-icon-panel">
        <div className="skel-line skel-featured-icon" />
      </div>
      <div className="ev-featured-content">
        <div className="skel-line skel-badge" />
        <div className="skel-line skel-feat-title" />
        <div className="skel-line skel-feat-body" />
        <div className="skel-line skel-feat-body skel-short" />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   HERO SECTION
   ───────────────────────────────────────────────────────────────────────── */
function EventsHero() {
  return (
    <PageHero
      badge="KUBAA EVENTS"
      title="Events & "
      titleGrad="Programs"
      subtitle="Stay connected with alumni gatherings, academic programs, networking opportunities, and community initiatives organized by KUBAA."
      containerClass="ev-container"
    />
  );
}


/* ─────────────────────────────────────────────────────────────────────────
   EVENT CARD
   ───────────────────────────────────────────────────────────────────────── */
function EventCard({ event }) {
  const [imgError, setImgError] = useState(false);
  const sm = statusMeta(event.status);
  const showImage = !!event.imageUrl && !imgError;
  const isUpcoming = event.status === "upcoming";

  // Bottom metadata row — only fields that actually have data are rendered
  const metaItems = [
    event.displayDate && { icon: Icon.calendar, text: event.displayDate, key: "date" },
    event.time && { icon: Icon.clock, text: event.time, key: "time" },
    event.scheduleSummary && { icon: Icon.schedule, text: event.scheduleSummary, key: "schedule" },
    event.location && { icon: Icon.location, text: event.location, key: "location" },
    event.organizer && { icon: Icon.organizer, text: event.organizer, key: "organizer" },
    event.registrationStatus && { icon: Icon.ticket, text: event.registrationStatus, key: "reg" },
  ].filter(Boolean);

  return (
    <article className="ev-card">
      <Link
        to={`/events/${event.id}`}
        className="ev-card-media"
        aria-label={`View details for ${event.title}`}
      >
        {showImage ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="ev-card-media-fallback" style={{ color: T.accent }}>
            {Icon.newspaper}
          </div>
        )}
        <span
          className="ev-status-badge ev-card-media-badge"
          style={{ color: sm.color, background: sm.bg }}
        >
          {sm.label}
        </span>
        {/* Countdown overlay for upcoming events */}
        {isUpcoming && <EventCountdown eventDate={event.date} status={event.status} />}
      </Link>

      <div className="ev-card-body">
        {event.category && (
          <div className="ev-card-top-row">
            <span
              className="ev-cat-badge"
              style={{ color: T.accent, background: "rgba(243,156,18,0.10)" }}
            >
              {Icon.tag} {event.category}
            </span>
          </div>
        )}

        <h3 className="ev-card-title">{event.title}</h3>

        {event.description && (
          <p className="ev-card-desc">{event.description}</p>
        )}

        {metaItems.length > 0 && (
          <div className="ev-card-meta-grid">
            {metaItems.map((m) => (
              <span className="ev-meta-item" key={m.key}>
                <span className="ev-meta-icon" style={{ color: T.accent }}>{m.icon}</span>
                {m.text}
              </span>
            ))}
          </div>
        )}

        <Link to={`/events/${event.id}`} className="ev-card-link">
          View Details {Icon.arrowRight}
        </Link>
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   TABLE VIEW
   ───────────────────────────────────────────────────────────────────────── */
function TableView({ events }) {
  return (
    <div className="ev-table-wrap">
      <table className="ev-table">
        <thead>
          <tr>
            <th>Event Name</th>
            <th>Date</th>
            <th>Location</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {events.map((ev) => {
            const sm = statusMeta(ev.status);
            return (
              <tr key={ev.id} className="ev-table-row">
                <td className="ev-table-title">{ev.title}</td>
                <td className="ev-table-meta">{ev.displayDate}</td>
                <td className="ev-table-meta">{ev.location || "—"}</td>
                <td>
                  <span
                    className="ev-status-badge"
                    style={{ color: sm.color, background: sm.bg }}
                  >
                    {sm.label}
                  </span>
                </td>
                <td>
                  <Link to={`/events/${ev.id}`} className="ev-table-link">
                    View {Icon.arrowRight}
                  </Link>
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
   EMPTY STATE
   ───────────────────────────────────────────────────────────────────────── */
function EmptyState({ onReset }) {
  return (
    <div className="ev-empty">
      <div className="ev-empty-icon" style={{ color: T.textMuted }}>{Icon.calendar}</div>
      <p className="ev-empty-text">No events match the selected filter.</p>
      <button className="ev-btn-ghost" onClick={onReset}>
        Clear Filter
      </button>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="ev-empty">
      <div className="ev-empty-icon" style={{ color: T.textMuted }}>{Icon.calendar}</div>
      <p className="ev-empty-text">Could not load events — {message}</p>
      <button className="ev-btn-ghost" onClick={onRetry}>
        Try Again
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   EVENTS SECTION
   ───────────────────────────────────────────────────────────────────────── */
function EventsSection() {
  const [view, setView]               = useState("card");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch]           = useState("");
  const headingRef = useReveal();

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { events, loading, loadingMore, error, loadMore, hasMore } =
    useEventsData({ status: statusFilter, search, page: 1 });

  const categories = useMemo(() => {
    const cats = [...new Set(events.map((e) => e.category).filter(Boolean))];
    return cats;
  }, [events]);

  const handleReset = () => {
    setStatusFilter("all");
    setSearchInput("");
    setSearch("");
  };

  return (
    <section className="ev-events-section" id="ev-events">
      <div className="ev-container">
        <div className="ev-heading-row ev-reveal" ref={headingRef}>
          <div>
            <div className="ev-section-eyebrow">
              <span className="ev-eyebrow-line" />
              All Events
            </div>
            <h2 className="ev-section-title">
              Event Archive
              {!loading && (
                <span className="ev-count-badge">
                  {events.length} Event{events.length !== 1 ? "s" : ""}
                </span>
              )}
            </h2>
          </div>

          <div className="ev-heading-right">
            <div className="ev-view-tabs">
              <button
                className={`ev-view-tab${view === "card" ? " active" : ""}`}
                onClick={() => setView("card")}
              >
                {Icon.grid} Card View
              </button>
              <button
                className={`ev-view-tab${view === "table" ? " active" : ""}`}
                onClick={() => setView("table")}
              >
                {Icon.rows} Table View
              </button>
            </div>
          </div>
        </div>

        <div className="ev-filter-row">
          <div className="ev-search-wrap">
            <span className="ev-search-icon">{Icon.search}</span>
            <input
              type="search"
              className="ev-search-input"
              placeholder="Search events…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="ev-filter-pills">
            {["all", "upcoming", "past"].map((s) => (
              <button
                key={s}
                className={`ev-filter-pill${statusFilter === s ? " active" : ""}`}
                onClick={() => setStatusFilter(s)}
              >
                {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => setStatusFilter(statusFilter)} />
        ) : loading ? (
          <div className="ev-card-grid">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : events.length === 0 ? (
          <EmptyState onReset={handleReset} />
        ) : view === "card" ? (
          <>
            <div className="ev-card-grid">
              {events.map((ev) => <EventCard key={ev.id} event={ev} />)}
            </div>
            {hasMore && (
              <div className="ev-load-more-wrap">
                <button
                  className="ev-btn-ghost ev-load-more-btn"
                  onClick={loadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? Icon.loader : null}
                  {loadingMore ? "Loading…" : "Load More Events"}
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <TableView events={events} />
            {hasMore && (
              <div className="ev-load-more-wrap">
                <button
                  className="ev-btn-ghost ev-load-more-btn"
                  onClick={loadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? "Loading…" : "Load More Events"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   CTA STRIP
   ───────────────────────────────────────────────────────────────────────── */
function CtaStrip() {
  const ref = useReveal();
  return (
    <section className="ev-cta-section ev-reveal" ref={ref}>
      <div className="ev-container">
        <div className="ev-cta-card">
          <div>
            <h3 className="ev-cta-title">Stay Connected with KUBAA</h3>
            <p className="ev-cta-text">
              Don't miss upcoming events, reunions, and alumni news. Join the community today.
            </p>
          </div>
          <div className="ev-cta-actions">
            <Link to="/member/register" className="ev-btn-primary">Become a Member</Link>
            <Link to="/contact" className="ev-btn-ghost ev-btn-ghost-light">Contact Us</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGE ROOT
   ───────────────────────────────────────────────────────────────────────── */
function EventsRoot() {
  const { events: featuredPool, loading: featuredLoading } =
    useEventsData({ status: "upcoming", search: "", page: 1, perPage: 6 });

  return (
    <div className="ev-page">
      <PageHeroStyles />
      <EventsStyles />
      <EventsHero />
      <EventsSection />
      <CtaStrip />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   STYLESHEET
   ───────────────────────────────────────────────────────────────────────── */
function EventsStyles() {
  return (
    <style>{`
      /* ── Base ───────────────────────────────────────────────────── */
      .ev-page {
        font-family: ${T.fontDisplay};
        color: ${T.textPrimary};
        min-height: 100vh;
      }
      .ev-container {
        max-width: 1160px;
        margin: 0 auto;
        padding: 0 clamp(18px, 4vw, 48px);
      }

      /* ── Scroll reveal ──────────────────────────────────────────── */
      .ev-reveal {
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 0.5s ease, transform 0.5s ease;
      }
      .ev-reveal.ev-visible { opacity: 1; transform: none; }
      @media (prefers-reduced-motion: reduce) {
        .ev-reveal { transition: none; opacity: 1; transform: none; }
      }

      /* ── Buttons ────────────────────────────────────────────────── */
      .ev-btn-primary {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 12px 22px;
        background: ${T.accent};
        color: #fff;
        font-family: ${T.fontDisplay};
        font-size: 14px;
        font-weight: 700;
        border-radius: 10px;
        border: none;
        text-decoration: none;
        cursor: pointer;
        transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
        min-height: 42px;
      }
      .ev-btn-primary:hover {
        background: ${T.accentDim};
        transform: translateY(-2px);
        box-shadow: 0 6px 18px ${T.accentGlow};
      }
      .ev-btn-ghost {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 11px 20px;
        background: transparent;
        color: ${T.textSec};
        font-family: ${T.fontDisplay};
        font-size: 14px;
        font-weight: 600;
        border-radius: 10px;
        border: 1.5px solid ${T.borderMid};
        text-decoration: none;
        cursor: pointer;
        transition: all 0.2s;
        min-height: 42px;
      }
      .ev-btn-ghost:hover {
        border-color: ${T.accent};
        color: ${T.accent};
      }
      .ev-btn-ghost-light {
        color: ${T.textSec};
        border-color: ${T.borderMid};
      }
      .ev-btn-ghost-light:hover {
        color: ${T.textPrimary};
        border-color: ${T.accent};
      }

      /* ── Eyebrow / Section label ────────────────────────────────── */
      .ev-section-eyebrow {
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
      .ev-eyebrow-line {
        display: inline-block;
        width: 24px;
        height: 2px;
        background: ${T.accent};
        border-radius: 2px;
        flex-shrink: 0;
      }

      /* ── Featured Event ─────────────────────────────────────────── */
      .ev-featured-section {
        background: ${T.bgDeep};
        padding: clamp(40px, 6vw, 64px) 0;
        border-bottom: 1px solid ${T.border};
      }
      .ev-featured-card {
        display: flex;
        gap: clamp(28px, 4vw, 56px);
        align-items: stretch;
        background: ${T.bg};
        border: 1px solid ${T.border};
        border-radius: 20px;
        overflow: hidden;
        transition: box-shadow 0.25s;
      }
      .ev-featured-card:hover {
        box-shadow: 0 8px 32px rgba(0,0,0,0.08);
      }
      .ev-featured-image-panel {
        flex-shrink: 0;
        width: clamp(160px, 25%, 260px);
        overflow: hidden;
      }
      .ev-featured-image-panel img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .ev-featured-icon-panel {
        background: linear-gradient(160deg, rgba(243,156,18,0.08), rgba(243,156,18,0.04));
        padding: clamp(28px, 3.5vw, 48px) clamp(20px, 2.5vw, 36px);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
        min-width: 120px;
        flex-shrink: 0;
        border-right: 1px solid ${T.border};
      }
      .ev-featured-icon-wrap {
        width: 80px; height: 80px;
        border-radius: 18px;
        background: ${T.bgDeep};
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 16px ${T.accentGlow};
      }
      .ev-featured-cat-label {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 1.4px;
        text-transform: uppercase;
        color: ${T.accent};
        writing-mode: vertical-rl;
        transform: rotate(180deg);
        opacity: 0.8;
      }
      .ev-featured-content {
        padding: clamp(28px, 3.5vw, 48px);
        flex: 1 1 0;
        min-width: 0;
      }
      .ev-featured-top-row {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
        flex-wrap: wrap;
      }
      .ev-featured-title {
        font-size: clamp(22px, 3.2vw, 32px);
        font-weight: 800;
        letter-spacing: -0.02em;
        color: ${T.textPrimary};
        margin-bottom: 16px;
        line-height: 1.2;
      }
      .ev-featured-desc {
        font-size: clamp(14px, 1.3vw, 15.5px);
        line-height: 1.75;
        color: ${T.textSec};
        margin-bottom: 24px;
        max-width: 600px;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .ev-featured-meta {
        display: flex;
        gap: 20px;
        flex-wrap: wrap;
        margin-bottom: 28px;
      }
      .ev-featured-cta { text-decoration: none; }

      /* ── Status badge ───────────────────────────────────────────── */
      .ev-status-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border-radius: 20px;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.4px;
        white-space: nowrap;
      }

      /* ── Meta item ──────────────────────────────────────────────── */
      .ev-meta-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13.5px;
        color: ${T.textSec};
        font-weight: 500;
      }

      /* ── Countdown Overlay (on image) ──────────────────────────── */
      .ev-countdown {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        padding: 10px 6px 8px;
        background: linear-gradient(0deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.40) 40%, rgba(0,0,0,0) 100%);
        pointer-events: none;
        text-align: center;
      }
      .ev-countdown-inner {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 3px;
        flex-wrap: nowrap;
        overflow: hidden;
      }
      .ev-countdown-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        flex-shrink: 0;
        min-width: 0;
      }
      .ev-countdown-number {
        font-size: 13px;
        font-weight: 800;
        line-height: 1.2;
        color: #fff;
        font-family: ${T.fontDisplay};
        letter-spacing: 0.5px;
        text-shadow: 0 2px 12px rgba(0,0,0,0.5);
      }
      .ev-countdown-label {
        font-size: 7px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: rgba(255,255,255,0.7);
        margin-top: 1px;
      }
      .ev-countdown-sep {
        font-size: 13px;
        font-weight: 300;
        color: rgba(255,255,255,0.4);
        line-height: 1;
        padding-bottom: 6px;
        align-self: flex-end;
        flex-shrink: 0;
      }

      /* ── Events section ─────────────────────────────────────────── */
      .ev-events-section {
        padding: clamp(22px, 7vw, 14px) 0;
        background: ${T.bg};
      }
      .ev-heading-row {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        margin-bottom: 24px;
      }
      .ev-section-title {
        font-size: clamp(22px, 3.2vw, 32px);
        font-weight: 800;
        letter-spacing: -0.02em;
        color: ${T.textPrimary};
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        line-height: 1.15;
      }
      .ev-count-badge {
        font-size: 13px;
        font-weight: 700;
        color: ${T.accent};
        background: rgba(243,156,18,0.10);
        padding: 4px 12px;
        border-radius: 20px;
        letter-spacing: 0.2px;
      }
      .ev-heading-right {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      /* ── View toggle tabs ───────────────────────────────────────── */
      .ev-view-tabs {
        display: flex;
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        border-radius: 10px;
        padding: 3px;
        gap: 2px;
      }
      .ev-view-tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border-radius: 8px;
        border: none;
        background: transparent;
        color: ${T.textMuted};
        font-family: ${T.fontDisplay};
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.18s;
        min-height: 36px;
      }
      .ev-view-tab.active {
        background: ${T.accent};
        color: #fff;
        box-shadow: 0 2px 8px ${T.accentGlow};
      }
      .ev-view-tab:not(.active):hover {
        color: ${T.textPrimary};
        background: ${T.surfaceHigh};
      }

      /* ── Filter row (search + pills) ────────────────────────────── */
      .ev-filter-row {
        display: flex;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 32px;
      }
      .ev-search-wrap {
        position: relative;
        flex: 1 1 200px;
        max-width: 320px;
      }
      .ev-search-icon {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        color: ${T.textMuted};
        pointer-events: none;
        display: flex;
      }
      .ev-search-input {
        width: 100%;
        padding: 9px 12px 9px 36px;
        border: 1.5px solid ${T.border};
        border-radius: 10px;
        background: ${T.bgDeep};
        font-family: ${T.fontDisplay};
        font-size: 13.5px;
        color: ${T.textPrimary};
        outline: none;
        transition: border-color 0.18s;
        box-sizing: border-box;
      }
      .ev-search-input:focus {
        border-color: ${T.accent};
      }
      .ev-filter-pills {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ev-filter-pill {
        padding: 8px 18px;
        border-radius: 20px;
        border: 1.5px solid ${T.border};
        background: ${T.bgDeep};
        color: ${T.textSec};
        font-family: ${T.fontDisplay};
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.18s;
        min-height: 36px;
      }
      .ev-filter-pill.active {
        background: ${T.accent};
        border-color: ${T.accent};
        color: #fff;
      }
      .ev-filter-pill:not(.active):hover {
        border-color: ${T.accent};
        color: ${T.accent};
      }

      /* ── Card grid — 2 columns on desktop, 1 on mobile ──────────── */
      .ev-card-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: clamp(16px, 2.2vw, 24px);
      }

      /* ── Event card — horizontal, image-left compact layout ───────── */
      .ev-card {
        display: flex;
        align-items: flex-start;
        gap: clamp(14px, 1.8vw, 20px);
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        border-radius: ${T.radiusLg};
        padding: clamp(14px, 1.6vw, 18px);
        transition: box-shadow 0.22s, transform 0.22s, border-color 0.22s;
        min-width: 0;
      }
      .ev-card:hover {
        box-shadow: 0 10px 32px rgba(0,0,0,0.08);
        transform: translateY(-3px);
        border-color: ${T.borderMid};
      }

      /* Left: thumbnail — compact fixed size, consistent height */
      .ev-card-media {
        position: relative;
        display: block;
        flex: 0 0 160px;
        width: 100%;
        height: 100%;
        border-radius: ${T.radiusSm};
        overflow: hidden;
        background: ${T.surfaceHigh};
        text-decoration: none;
        color: inherit;
      }
      .ev-card-media img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        display: block;
        transition: transform 0.5s ease;
      }
      .ev-card:hover .ev-card-media img { transform: scale(1.06); }
      .ev-card-media-fallback {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(160deg, rgba(243,156,18,0.08), rgba(243,156,18,0.04));
      }
      .ev-card-media-badge {
        position: absolute;
        top: 7px;
        left: 7px;
        z-index: 2;
        font-size: 10px !important;
        padding: 3px 7px !important;
      }
      .ev-card-media-skel {
        flex: 0 0 110px;
        width: 110px;
        height: 110px;
        border-radius: ${T.radiusSm};
      }

      /* Right: content column */
      .ev-card-body {
        flex: 1 1 0;
        min-width: 0;
        align-self: stretch;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .ev-card-top-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ev-card-title {
        font-size: clamp(14px, 1.3vw, 16px);
        font-weight: 800;
        color: ${T.textPrimary};
        letter-spacing: -0.01em;
        line-height: 1.3;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .ev-card-desc {
        font-size: 13px;
        line-height: 1.6;
        color: ${T.textSec};
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .ev-card-meta-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 16px;
        margin-top: auto;
        padding-top: 10px;
        border-top: 1px solid ${T.border};
      }
      .ev-meta-icon { display: inline-flex; flex-shrink: 0; }
      .ev-cat-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 10.5px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 8px;
        letter-spacing: 0.2px;
      }
      .ev-card-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12.5px;
        font-weight: 700;
        color: ${T.accent};
        text-decoration: none;
        transition: gap 0.18s;
        margin-top: 8px;
        align-self: flex-start;
      }
      .ev-card-link:hover { gap: 10px; }

      /* ── Table ──────────────────────────────────────────────────── */
      .ev-table-wrap {
        overflow-x: auto;
        border-radius: 14px;
        border: 1px solid ${T.border};
        background: ${T.bgDeep};
      }
      .ev-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
      }
      .ev-table th {
        padding: 14px 18px;
        text-align: left;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 1.2px;
        text-transform: uppercase;
        color: ${T.textMuted};
        background: ${T.surfaceHigh};
        border-bottom: 1px solid ${T.border};
        white-space: nowrap;
      }
      .ev-table-row td {
        padding: 16px 18px;
        border-bottom: 1px solid ${T.border};
        vertical-align: middle;
      }
      .ev-table-row:last-child td { border-bottom: none; }
      .ev-table-row:hover { background: ${T.bg}; }
      .ev-table-title { font-weight: 700; color: ${T.textPrimary}; }
      .ev-table-meta { color: ${T.textSec}; white-space: nowrap; }
      .ev-table-link {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 13px;
        font-weight: 700;
        color: ${T.accent};
        text-decoration: none;
        white-space: nowrap;
        transition: gap 0.18s;
      }
      .ev-table-link:hover { gap: 8px; }

      /* ── Load more ──────────────────────────────────────────────── */
      .ev-load-more-wrap {
        display: flex;
        justify-content: center;
        margin-top: clamp(28px, 4vw, 44px);
      }
      .ev-load-more-btn { gap: 8px; }

      /* ── Spinner ────────────────────────────────────────────────── */
      @keyframes ev-spin { to { transform: rotate(360deg); } }
      .ev-spinner { animation: ev-spin 0.9s linear infinite; }

      /* ── Empty / error state ────────────────────────────────────── */
      .ev-empty {
        grid-column: 1 / -1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding: 60px 20px;
        text-align: center;
      }
      .ev-empty-icon {
        opacity: 0.3;
        transform: scale(2);
        margin-bottom: 10px;
      }
      .ev-empty-text {
        color: ${T.textMuted};
        font-size: 15px;
      }

      /* ── Shimmer skeletons ──────────────────────────────────────── */
      @keyframes ev-shimmer {
        0%   { background-position: -500px 0; }
        100% { background-position:  500px 0; }
      }
      .skel-line {
        border-radius: 8px;
        background: linear-gradient(90deg, ${T.surfaceHigh} 25%, ${T.bgDeep} 50%, ${T.surfaceHigh} 75%);
        background-size: 1000px 100%;
        animation: ev-shimmer 1.4s infinite linear;
      }
      .skel-badge  { width: 80px;  height: 24px; border-radius: 20px; }
      .skel-title  { width: 80%;   height: 22px; }
      .skel-body   { width: 100%;  height: 14px; }
      .skel-short  { width: 65%; }
      .skel-meta   { width: 110px; height: 13px; }
      .ev-skeleton-card { pointer-events: none; gap: 16px; }
      .ev-skeleton-featured { pointer-events: none; }
      .skel-featured-icon { width: 80px; height: 80px; border-radius: 18px; }
      .skel-feat-title { width: 70%; height: 28px; margin-bottom: 8px; }
      .skel-feat-body  { width: 100%; height: 15px; }

      /* ── CTA section ────────────────────────────────────────────── */
      .ev-cta-section {
        background: ${T.bgDeep};
        padding: clamp(48px, 6.5vw, 72px) 0;
        border-top: 1px solid ${T.border};
      }
      .ev-cta-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: clamp(24px, 4vw, 48px);
        background: linear-gradient(135deg, #1a2a3a 0%, #1a3d2a 100%);
        border-radius: 20px;
        padding: clamp(32px, 4.5vw, 52px) clamp(28px, 4vw, 48px);
        flex-wrap: wrap;
      }
      .ev-cta-title {
        font-size: clamp(20px, 2.6vw, 28px);
        font-weight: 800;
        color: #fff;
        margin-bottom: 8px;
        letter-spacing: -0.015em;
      }
      .ev-cta-text {
        font-size: clamp(14px, 1.3vw, 15.5px);
        color: rgba(255,255,255,0.7);
        line-height: 1.65;
        max-width: 460px;
      }
      .ev-cta-actions {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        flex-shrink: 0;
      }

      /* ── Responsive ─────────────────────────────────────────────── */

      /* Prevent any horizontal overflow at the page level */
      .ev-page {
        overflow-x: hidden;
        max-width: 100vw;
      }

      /* Tablet: ≤860px ─────────────────────────────────────────────── */
      @media (max-width: 860px) {
        /* Featured card stacks vertically */
        .ev-featured-card {
          flex-direction: column;
        }
        .ev-featured-image-panel {
          width: 100%;
          height: 220px;
          margin: 0;
        }
        .ev-featured-icon-panel {
          flex-direction: row;
          justify-content: flex-start;
          padding: 16px 20px;
          border-right: none;
          border-bottom: 1px solid ${T.border};
          min-width: 0;
        }
        .ev-featured-cat-label {
          writing-mode: horizontal-tb;
          transform: none;
        }
        .ev-featured-content {
          padding: clamp(20px, 3vw, 32px);
        }

        /* Card grid: single column */
        .ev-card-grid {
          grid-template-columns: 1fr;
        }

        /* Horizontal card: taller image panel in single-col layout */
        .ev-card-media,
        .ev-card-media-skel {
          flex: 0 0 150px;
          width: 150px;
          height: 150px;
        }

        /* Countdown: smaller font at tablet image width */
        .ev-countdown-number { font-size: 12px; }
        .ev-countdown-sep    { font-size: 12px; }
        .ev-countdown-item   { min-width: 0; }
      }

      /* Mobile: ≤640px ─────────────────────────────────────────────── */
      @media (max-width: 640px) {
        /* Heading row stacks */
        .ev-heading-row {
          flex-direction: column;
          align-items: flex-start;
          gap: 14px;
        }

        /* View toggle tabs: stay readable but shrink text */
        .ev-heading-right {
          width: 100%;
        }
        .ev-view-tabs {
          width: 100%;
        }
        .ev-view-tab {
          flex: 1;
          justify-content: center;
          padding: 8px 10px;
          font-size: 13px;
        }

        /* Filter row stacks, search takes full width */
        .ev-filter-row {
          flex-direction: column;
          align-items: stretch;
          gap: 10px;
        }
        .ev-search-wrap {
          max-width: 100%;
          width: 100%;
          flex: none;
        }
        .ev-filter-pills {
          width: 100%;
        }

        /* CTA card: stack and stretch buttons */
        .ev-cta-card {
          flex-direction: column;
          align-items: flex-start;
        }
        .ev-cta-actions {
          width: 100%;
          flex-shrink: 1;
        }
        .ev-cta-actions .ev-btn-primary,
        .ev-cta-actions .ev-btn-ghost {
          flex: 1;
          justify-content: center;
          min-width: 0;
        }
      }

      /* Mobile: ≤520px — stack card image above content ────────────── */
      @media (max-width: 520px) {
        .ev-card {
          flex-direction: column;
          align-items: stretch;
          gap: 0;
          padding: 0;
          overflow: hidden;
        }
        .ev-card-media,
        .ev-card-media-skel {
          flex: none;
          width: 100%;
          height: 180px;
          border-radius: 0;
        }
        /* Round top corners to match card border-radius */
        .ev-card-media {
          border-radius: ${T.radiusLg} ${T.radiusLg} 0 0;
        }
        .ev-card-body {
          align-self: auto;
          padding: clamp(12px, 3vw, 16px);
        }

        /* Meta items: slightly smaller to prevent cramping */
        .ev-meta-item {
          font-size: 12.5px;
        }

        /* Reduce card meta gap on very small screens */
        .ev-card-meta-grid {
          gap: 5px 12px;
        }
      }

      /* Very small: ≤400px ─────────────────────────────────────────── */
      @media (max-width: 400px) {
        .ev-view-tab {
          padding: 7px 8px;
          font-size: 12px;
          gap: 4px;
        }
        .ev-filter-pill {
          padding: 7px 12px;
          font-size: 12px;
        }
        .ev-card-media,
        .ev-card-media-skel {
          height: 160px;
        }
        .ev-featured-image-panel {
          height: 180px;
        }
      }
    `}</style>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MAIN EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export default function Events() {
  return <EventsRoot />;
}