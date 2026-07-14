/**
 * EventDetails.jsx — KUBAA Event Details Page
 *
 * REDESIGNED LAYOUT (2026-06-24):
 *   - PageTitle (from Committee) added at the very top
 *   - Existing hero section preserved below
 *   - Main content (overview, schedule, speakers)
 *   - Related Events full-width below
 *   - All original data fetching and logic remain untouched
 */

import { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import PageTitle from "./components/PageTitle";
import Breadcrumb from "./components/Breadcrumb";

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

  accent:       "#f39c12",
  accentDim:    "#d68910",
  accentGlow:   "rgba(243, 156, 18, 0.25)",

  green:        "#27ae60",
  greenDim:     "#1e8449",
  greenGlow:    "rgba(39, 174, 96, 0.20)",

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
   FIELD NORMALISER – unchanged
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
  if (!raw) return null;
  const dateStr = raw.event_date ?? null;
  const displayDate = dateStr
    ? new Date(dateStr).toLocaleDateString("en-GB", {
        day: "numeric", month: "long", year: "numeric",
      })
    : "";
  const status = raw.status ?? (
    dateStr && dateStr >= new Date().toISOString().slice(0, 10)
      ? "upcoming"
      : "past"
  );
  const plainDetail = stripHtml(raw.event_detail ?? "");
  return {
    id:          raw.event_id,
    slug:        raw.slug ?? `event-${raw.event_id}`,
    title:       raw.event_title   ?? "",
    category:    raw.event_category ?? "Event",
    status,
    coverImage:  raw.image_url     ?? null,
    shortDescription: plainDetail
      ? plainDetail.slice(0, 180) + (plainDetail.length > 180 ? "…" : "")
      : "",
    date:        dateStr,
    displayDate,
    time:                  raw.event_time               ?? null,
    venue:                 raw.event_location           ?? "",
    organizer:             raw.organizer                ?? "KUBAA",
    registrationDeadline:  raw.registration_deadline    ?? null,
    eventType:             raw.event_type               ?? raw.event_category ?? "Event",
    expectedParticipants:  raw.expected_participants    ?? null,
    registrationStatus:    raw.registration_status      ?? "closed",
    overview:              plainDetail,
    purpose:               raw.event_purpose            ?? null,
    activities:            Array.isArray(raw.activities) ? raw.activities : [],
    outcomes:              Array.isArray(raw.outcomes)   ? raw.outcomes   : [],
    schedule:   Array.isArray(raw.schedules)
      ? raw.schedules.map((s) => ({
          time:     s.time_range       ?? "",
          activity: s.schedule_title   ?? "",
          details:  s.schedule_details ?? "",
        }))
      : [],
    speakers:   Array.isArray(raw.speakers) ? raw.speakers : [],
    contactEmail: raw.contact_email ?? "info@kubaa.org",
    contactPhone: raw.contact_phone ?? null,
  };
}

/* ─────────────────────────────────────────────────────────────────────────
   DATA HOOK – unchanged
   ───────────────────────────────────────────────────────────────────────── */
function useEventData(id) {
  const [event, setEvent]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError]     = useState(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const fetchEvent = async () => {
      setLoading(true);
      setNotFound(false);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/public/events/${id}`, {
          headers: { Accept: "application/json" },
        });
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const raw = json.data ?? json;
        if (!cancelled) setEvent(normaliseEvent(raw));
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchEvent();
    return () => { cancelled = true; };
  }, [id]);

  return { event, loading, notFound, error };
}

/* ─────────────────────────────────────────────────────────────────────────
   STATUS / REGISTRATION METADATA
   ───────────────────────────────────────────────────────────────────────── */
function statusMeta(status) {
  switch (status) {
    case "upcoming": return { label: "Upcoming", color: T.blue, bg: T.blueGlow };
    case "ongoing":  return { label: "Ongoing", color: T.green, bg: T.greenGlow };
    case "past":
    case "completed": return { label: "Past Event", color: T.textMuted, bg: "rgba(0,0,0,0.06)" };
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
      ([e]) => { if (e.isIntersecting) el.classList.add("evd-visible"); },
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
  calendar: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  clock: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" /><path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  clockSm: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" /><path d="M12 7.5v5l3.2 1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  location: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" /></svg>,
  user: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  tag: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="7" cy="7" r="1.5" fill="currentColor" /></svg>,
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M15.5 6.2c1.4.4 2.5 1.7 2.5 3.3 0 1.5-1 2.8-2.4 3.2M17.5 14.3c2 .5 3.5 2.4 3.5 4.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  mail: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="1.5" /><polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="1.5" /></svg>,
  phone: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="1.5" /></svg>,
  arrowRight: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  arrowLeft: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M19 12H5M11 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  checkCircle: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" /><path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  newspaper: <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="7" width="26" height="26" rx="2.5" stroke="currentColor" strokeWidth="1.8" /><rect x="9" y="12" width="8" height="8" rx="1.2" stroke="currentColor" strokeWidth="1.6" /><path d="M20 12h7M20 16h7M9 24h18M9 28h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><path d="M33 11v18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  bookOpen: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 7v14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>,
  calendarHeart: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 10h18V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M21.29 14.7a2.43 2.43 0 0 0-2.65-.52c-.3.12-.57.3-.8.53l-.34.34-.35-.34a2.43 2.43 0 0 0-2.65-.53c-.3.12-.56.3-.79.53-.95.94-1 2.53.2 3.74L17.5 22l3.6-3.55c1.2-1.21 1.14-2.8.19-3.74Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>,
};

/* ─────────────────────────────────────────────────────────────────────────
   HERO – unchanged
   ───────────────────────────────────────────────────────────────────────── */
function EventHero({ event }) {
  const sm = statusMeta(event.status);
  const dayOfWeek = event.date
    ? new Date(event.date).toLocaleDateString("en-GB", { weekday: "long" })
    : null;

  const infoItems = [
    { icon: Icon.calendar, label: "Date", value: event.displayDate, iconBg: "rgba(243,156,18,0.10)", iconColor: T.accent },
    { icon: Icon.clock,    label: "Day",  value: dayOfWeek, iconBg: "rgba(52,152,219,0.10)", iconColor: T.blue },
    { icon: Icon.location, label: "Location", value: event.venue, iconBg: "rgba(243,156,18,0.10)", iconColor: T.accent },
    { icon: Icon.tag,      label: "Status", value: sm.label, iconBg: sm.bg, iconColor: sm.color },
  ].filter(it => it.value);

  return (
    <section className="evd-hero">
      <div className="evd-hero-inner-grid">
        <div className="evd-hero-image-wrap">
          {event.coverImage ? (
            <div className="evd-hero-image" style={{ backgroundImage: `url(${event.coverImage})` }} />
          ) : (
            <div className="evd-hero-image-placeholder" />
          )}
        </div>
        <div className="evd-hero-info">
          <div className="evd-hero-top-row">
            <div className="evd-hero-badges">
              {event.category && <span className="evd-cat-badge">{event.category}</span>}
              <span className="evd-status-badge" style={{ color: sm.color, background: sm.bg }}>{sm.label}</span>
            </div>
            <Link to="/events" className="evd-back-link">{Icon.arrowLeft} Back to Events</Link>
          </div>
          <h1 className="evd-hero-title">{event.title}</h1>
          {event.shortDescription && <p className="evd-hero-subtitle">{event.shortDescription}</p>}
          <div className="evd-hero-info-cards">
            {infoItems.map((it, i) => (
              <div key={i} className="evd-hero-info-card">
                <div className="evd-hero-info-icon" style={{ background: it.iconBg, color: it.iconColor }}>
                  {it.icon}
                </div>
                <div>
                  <div className="evd-hero-info-label">{it.label}</div>
                  <div className="evd-hero-info-value" style={{ color: it.iconColor }}>{it.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   EVENT OVERVIEW (unchanged)
   ───────────────────────────────────────────────────────────────────────── */
function EventDescription({ event }) {
  const ref = useReveal();
  const hasContent = event.overview || event.purpose || event.activities.length || event.outcomes.length;
  if (!hasContent) return null;
  return (
    <section className="evd-section evd-section-alt">
      <div className="evd-desc-wrap evd-reveal" ref={ref}>
        <div className="evd-desc-header">
          <div className="evd-desc-icon">{Icon.bookOpen}</div>
          <div>
            <p className="evd-section-eyebrow">About This Event</p>
            <h2 className="evd-section-title">Event Overview</h2>
          </div>
        </div>
        <div className="evd-desc-divider" />
        {event.overview && <div className="evd-desc-prose" dangerouslySetInnerHTML={{ __html: event.overview }} />}
        {event.purpose && (
          <>
            <h3 className="evd-desc-subtitle">Purpose of the Event</h3>
            <p className="evd-desc-text">{event.purpose}</p>
          </>
        )}
        {(event.activities.length > 0 || event.outcomes.length > 0) && (
          <div className="evd-desc-two-col">
            {event.activities.length > 0 && (
              <div>
                <h3 className="evd-desc-subtitle">Activities</h3>
                <ul className="evd-check-list">
                  {event.activities.map((a, i) => (
                    <li key={i}>
                      <span className="evd-check-icon" style={{ color: T.accent }}>{Icon.checkCircle}</span>
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {event.outcomes.length > 0 && (
              <div>
                <h3 className="evd-desc-subtitle">Expected Outcomes</h3>
                <ul className="evd-check-list">
                  {event.outcomes.map((o, i) => (
                    <li key={i}>
                      <span className="evd-check-icon" style={{ color: T.green }}>{Icon.checkCircle}</span>
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCHEDULE (unchanged)
   ───────────────────────────────────────────────────────────────────────── */
function ScheduleSection({ event }) {
  const ref = useReveal();
  if (!event.schedule || event.schedule.length === 0) return null;
  const colors = [T.accent, T.blue, T.green];
  return (
    <section className="evd-section">
      <div className="evd-reveal" ref={ref} style={{ marginBottom: "clamp(28px,3.5vw,40px)" }}>
        <div className="evd-schedule-header">
          <div className="evd-schedule-icon" style={{ background: "rgba(52,152,219,0.10)", color: T.blue }}>
            {Icon.calendar}
          </div>
          <div>
            <p className="evd-section-eyebrow">Event Highlights</p>
            <h2 className="evd-section-title">Event Timeline</h2>
          </div>
        </div>
        <div className="evd-schedule-divider" />
      </div>
      <div className="evd-timeline">
        {event.schedule.map((item, i) => {
          const color = colors[i % colors.length];
          const isLast = i === event.schedule.length - 1;
          return (
            <div key={i} className="evd-tl-item" style={{ paddingBottom: isLast ? 0 : 26 }}>
              {!isLast && <div className="evd-tl-line" />}
              <div className="evd-tl-dot-col">
                <div className="evd-tl-dot" style={{ background: `linear-gradient(135deg, ${color}20, ${color}40)`, borderColor: `${color}55` }}>
                  <div className="evd-tl-dot-inner" style={{ background: color }} />
                </div>
              </div>
              <div className="evd-tl-content">
                {item.time && <span className="evd-tl-time" style={{ color }}>{item.time}</span>}
                {item.activity && <h3 className="evd-tl-activity">{item.activity}</h3>}
                {item.details && <div className="evd-tl-speaker evd-tl-speaker-rich" dangerouslySetInnerHTML={{ __html: item.details }} />}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SPEAKERS (unchanged)
   ───────────────────────────────────────────────────────────────────────── */
function SpeakersSection({ event }) {
  const ref = useReveal();
  if (!event.speakers || event.speakers.length === 0) return null;
  return (
    <section className="evd-section evd-section-alt">
      <div className="evd-reveal" ref={ref} style={{ marginBottom: "clamp(28px,3.5vw,40px)" }}>
        <div className="evd-section-eyebrow"><span className="evd-eyebrow-line" /> Featured Guests</div>
        <h2 className="evd-section-title">Speakers &amp; Guests</h2>
      </div>
      <div className="evd-speaker-grid">
        {event.speakers.map((sp, i) => (
          <article key={i} className="evd-speaker-card">
            <div className="evd-speaker-avatar">
              {sp.image ? <img src={sp.image} alt={sp.name} /> : <span style={{ color: T.accent }}>{Icon.user}</span>}
            </div>
            <h3 className="evd-speaker-name">{sp.name}</h3>
            <p className="evd-speaker-role">{sp.designation}{sp.organization ? ` · ${sp.organization}` : ""}</p>
            {sp.bio && <p className="evd-speaker-bio">{sp.bio}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   RELATED EVENTS – full-width below (unchanged)
   ───────────────────────────────────────────────────────────────────────── */
function RelatedEvents({ currentId }) {
  const [related, setRelated] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetch_ = async () => {
      setLoadingRelated(true);
      try {
        const res = await fetch(`${API_BASE}/public/events?per_page=5`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const items = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
        if (!cancelled) {
          const filtered = items
            .filter((e) => e.event_id !== currentId)
            .slice(0, 3)
            .map((e) => ({
              id:          e.event_id,
              title:       e.event_title    ?? "",
              category:    e.event_category ?? "Event",
              displayDate: e.event_date
                ? new Date(e.event_date).toLocaleDateString("en-GB", {
                    day: "numeric", month: "long", year: "numeric",
                  })
                : "",
              time:        e.event_time ?? null,
              location:    e.event_location ?? "",
              description: stripHtml(e.event_detail ?? ""),
              imageUrl:    e.image_url      ?? null,
              status:      e.status ?? (
                e.event_date && e.event_date >= new Date().toISOString().slice(0, 10)
                  ? "upcoming"
                  : "past"
              ),
            }));
          setRelated(filtered);
        }
      } catch (_) {
        // Keep related empty
      } finally {
        if (!cancelled) setLoadingRelated(false);
      }
    };
    fetch_();
    return () => { cancelled = true; };
  }, [currentId]);

  return (
    <section className="evd-section evd-related-wrapper">
      <div className="evd-container" style={{ padding: 0 }}>
        <div style={{ marginBottom: "clamp(24px,3vw,32px)" }}>
          <div className="evd-related-header">
            <div className="evd-related-icon-header" style={{ background: "rgba(243,156,18,0.10)", color: T.accent }}>
              {Icon.calendarHeart}
            </div>
            <div>
              <p className="evd-section-eyebrow" style={{ color: T.textMuted }}>Explore More</p>
              <h2 className="evd-section-title" style={{ color: T.textPrimary }}>Related Events</h2>
            </div>
          </div>
          <div className="evd-related-divider" />
        </div>

        {loadingRelated ? (
          <div style={{ textAlign: "center", padding: "2rem", color: T.textMuted }}>
            Loading related events…
          </div>
        ) : related.length === 0 ? (
          <div style={{ textAlign: "center", padding: "2rem", color: T.textMuted }}>
            No other events at the moment.
          </div>
        ) : (
          <div className="evd-related-grid">
            {related.map((ev) => {
              const sm = statusMeta(ev.status);
              return (
                <article key={ev.id} className="evd-related-card">
                  <Link
                    to={`/events/${ev.id}`}
                    className="evd-related-thumb"
                    aria-label={`View details for ${ev.title}`}
                  >
                    {ev.imageUrl ? (
                      <img src={ev.imageUrl} alt={ev.title} loading="lazy" />
                    ) : (
                      <div className="evd-related-thumb-fallback" style={{ color: T.accent }}>
                        {Icon.newspaper}
                      </div>
                    )}
                    <span className="evd-related-media-badge" style={{ color: sm.color, background: sm.bg }}>
                      {sm.label}
                    </span>
                  </Link>

                  <div className="evd-related-body">
                    <div className="evd-related-top-row">
                      {ev.category && (
                        <span className="evd-related-cat-badge">
                          {Icon.tag} {ev.category}
                        </span>
                      )}
                      {ev.time && (
                        <span className="evd-related-time-pill">
                          {Icon.clockSm} {ev.time}
                        </span>
                      )}
                    </div>

                    <h3 className="evd-related-title">{ev.title}</h3>

                    {ev.description && (
                      <p className="evd-related-desc">{ev.description}</p>
                    )}

                    <div className="evd-related-meta">
                      {ev.displayDate && (
                        <span className="evd-meta-item">
                          <span className="evd-meta-icon">{Icon.calendar}</span>
                          {ev.displayDate}
                        </span>
                      )}
                      {ev.location && (
                        <span className="evd-meta-item">
                          <span className="evd-meta-icon">{Icon.location}</span>
                          {ev.location}
                        </span>
                      )}
                    </div>

                    <Link to={`/events/${ev.id}`} className="evd-card-link">
                      View Details {Icon.arrowRight}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   NOT FOUND + ERROR STATES
   ───────────────────────────────────────────────────────────────────────── */
function EventNotFound() {
  return (
    <div className="evd-not-found">
      <span style={{ color: T.textMuted }}>{Icon.calendar}</span>
      <h2>Event Not Found</h2>
      <p>The event you're looking for doesn't exist or may have been removed.</p>
      <Link to="/events" className="evd-btn-primary">{Icon.arrowLeft} Back to Events</Link>
    </div>
  );
}

function EventError({ message }) {
  return (
    <div className="evd-not-found">
      <span style={{ color: T.textMuted }}>{Icon.calendar}</span>
      <h2>Could Not Load Event</h2>
      <p>There was a problem fetching this event ({message}). Please try again shortly.</p>
      <Link to="/events" className="evd-btn-primary">{Icon.arrowLeft} Back to Events</Link>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   STYLESHEET – includes PageTitle reveal styles
   ───────────────────────────────────────────────────────────────────────── */
function EventDetailsStyles() {
  return (
    <style>{`
      /* ── Reset & base ── */
      .evd-page {
        font-family: ${T.fontDisplay};
        color: ${T.textPrimary};
        background: ${T.bg};
        min-height: 100vh;
        -webkit-font-smoothing: antialiased;
        padding-top: var(--header-h, clamp(56px, 8vw, 80px));
      }
      @media (max-width: 1024px) { .evd-page { padding-top: var(--header-h, clamp(56px, 8vw, 72px)); } }
      @media (max-width: 640px)  { .evd-page { padding-top: var(--header-h, 56px); } }
      .evd-container {
        max-width: 1160px;
        margin: 0 auto;
        padding: 0 clamp(16px, 4vw, 48px);
      }
      .evd-reveal {
        opacity: 0;
        transform: translateY(22px);
        transition: opacity 0.55s ease, transform 0.55s ease;
      }
      .evd-reveal.evd-visible { opacity: 1; transform: none; }
      @media (prefers-reduced-motion: reduce) {
        .evd-reveal { transition: none; opacity: 1; transform: none; }
      }

      /* ── PageTitle reveal (from Committee) ── */
      .og-fade {
        opacity: 0;
        transform: translateY(14px);
        transition: opacity 0.42s ease, transform 0.42s ease;
      }
      .og-fade.og-vis { opacity: 1; transform: translateY(0); }

      /* ── Hero (unchanged) ── */
      .evd-hero {
        background: ${T.bgDeep};
        border-radius: ${T.radiusLg};
        overflow: hidden;
        box-shadow: 0 4px 20px rgba(0,0,0,0.06);
        margin-bottom: clamp(16px, 2vw, 26px);
      }
      .evd-hero-inner-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0;
      }
      .evd-hero-image-wrap {
        position: relative;
        min-height: 195px;
        background: ${T.surfaceHigh};
        overflow: hidden;
      }
      .evd-hero-image {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center;
        transition: transform 0.5s ease;
      }
      .evd-hero-image-placeholder {
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(52,152,219,0.08));
      }
      .evd-hero-info {
        padding: clamp(16px, 2vw, 26px);
        display: flex;
        flex-direction: column;
        gap: 8px;
        background: ${T.bgDeep};
      }
      .evd-hero-top-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 2px;
      }
      .evd-hero-badges {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .evd-cat-badge {
        display: inline-flex;
        align-items: center;
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.4px;
        color: ${T.accent};
        background: rgba(243,156,18,0.10);
        border: 1px solid rgba(243,156,18,0.25);
      }
      .evd-status-badge {
        display: inline-flex;
        align-items: center;
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.4px;
      }
      .evd-back-link {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        color: ${T.textMuted};
        text-decoration: none;
        transition: color 0.2s, gap 0.18s;
        margin-left: auto;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid ${T.border};
        white-space: nowrap;
      }
      .evd-back-link:hover { color: ${T.textPrimary}; gap: 11px; border-color: ${T.borderMid}; }
      .evd-hero-title {
        font-size: clamp(18px, 2.5vw, 26px);
        font-weight: 800;
        line-height: 1.15;
        letter-spacing: -0.02em;
        color: ${T.textPrimary};
        margin-bottom: 2px;
      }
      .evd-hero-subtitle {
        font-size: clamp(12px, 1vw, 13.5px);
        line-height: 1.55;
        color: ${T.textSec};
        margin-bottom: 4px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .evd-hero-info-cards {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin-top: 4px;
      }
      .evd-hero-info-card {
        display: flex;
        align-items: center;
        gap: 10px;
        background: ${T.bg};
        padding: 7px 12px;
        border-radius: 10px;
        border: 1px solid ${T.border};
      }
      .evd-hero-info-icon {
        width: 28px; height: 28px;
        border-radius: 8px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .evd-hero-info-label {
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 0.8px;
        text-transform: uppercase;
        color: ${T.textMuted};
      }
      .evd-hero-info-value {
        font-size: 13px;
        font-weight: 700;
        color: ${T.textPrimary};
      }

      /* ── Section common ── */
      .evd-section {
        padding: 3rem;
        background: ${T.bgDeep};
        border-radius: 18px;
        margin-bottom: clamp(24px, 3vw, 40px);
        border: 1px solid ${T.border};
      }
      .evd-section-alt { background: ${T.bg}; border-color: transparent; }
      .evd-related-wrapper {
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        margin-bottom: 0;
      }

      .evd-section-eyebrow {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 2px;
        text-transform: uppercase;
        margin-bottom: 4px;
        color: ${T.textMuted};
        font-family: ${T.fontDisplay};
      }
      .evd-section-title {
        font-size: clamp(22px, 3vw, 30px);
        font-weight: 800;
        letter-spacing: -0.02em;
        color: ${T.textPrimary};
        line-height: 1.2;
        font-family: ${T.fontDisplay};
      }

      /* ── Event Description ── */
      .evd-desc-wrap { max-width: 100%; }
      .evd-desc-header {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
      }
      .evd-desc-icon {
        width: 48px; height: 48px;
        border-radius: 14px;
        background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(243,156,18,0.15));
        display: flex; align-items: center; justify-content: center;
        color: ${T.accent};
        flex-shrink: 0;
      }
      .evd-desc-divider {
        height: 2px;
        width: 60px;
        background: ${T.accent};
        border-radius: 2px;
        margin-bottom: 24px;
      }
      .evd-desc-prose {
        font-size: clamp(14px, 1.4vw, 16px);
        line-height: 1.8;
        color: ${T.textSec};
        margin-bottom: 20px;
        font-family: ${T.fontBody};
      }
      .evd-desc-prose h2, .evd-desc-prose h3 {
        color: ${T.textPrimary};
        font-weight: 700;
        margin-top: 1.5em;
        margin-bottom: 0.5em;
        font-family: ${T.fontDisplay};
      }
      .evd-desc-prose ul, .evd-desc-prose ol {
        padding-left: 1.5em;
        margin: 0.5em 0 1em;
      }
      .evd-desc-prose li { margin-bottom: 0.25em; }
      .evd-desc-text {
        font-size: clamp(14px, 1.4vw, 16px);
        line-height: 1.8;
        color: ${T.textSec};
        margin-bottom: 20px;
        font-family: ${T.fontBody};
      }
      .evd-desc-subtitle {
        font-size: 18px; font-weight: 800;
        color: ${T.textPrimary}; margin-bottom: 12px; margin-top: 28px;
        font-family: ${T.fontDisplay};
      }
      .evd-desc-two-col {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: clamp(24px, 4vw, 48px);
        margin-top: 32px;
      }
      .evd-check-list {
        list-style: none; padding: 0; margin: 0;
        display: flex; flex-direction: column; gap: 10px;
      }
      .evd-check-list li {
        display: flex; align-items: flex-start; gap: 10px;
        font-size: 14.5px; color: ${T.textSec}; line-height: 1.55;
        font-family: ${T.fontBody};
      }
      .evd-check-icon { flex-shrink: 0; margin-top: 1px; }

      /* ── Schedule ── */
      .evd-schedule-header {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
      }
      .evd-schedule-icon {
        width: 48px; height: 48px;
        border-radius: 14px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .evd-schedule-divider {
        height: 2px;
        width: 60px;
        background: ${T.blue};
        border-radius: 2px;
        margin-bottom: 24px;
      }
      .evd-timeline { max-width: 100%; }
      .evd-tl-item {
        display: grid;
        grid-template-columns: 52px 1fr;
        gap: 0 18px;
        position: relative;
      }
      .evd-tl-line {
        position: absolute;
        left: 24px;
        top: 42px;
        bottom: 0;
        width: 1.5px;
        background: ${T.border};
      }
      .evd-tl-dot-col { display: flex; flex-direction: column; align-items: center; }
      .evd-tl-dot {
        width: 36px; height: 36px;
        border-radius: 50%;
        border: 1.5px solid;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .evd-tl-dot-inner { width: 10px; height: 10px; border-radius: 50%; }
      .evd-tl-time {
        font-size: 11.5px; font-weight: 800;
        letter-spacing: 0.6px; text-transform: uppercase;
        display: block; margin-bottom: 4px;
        font-family: ${T.fontDisplay};
      }
      .evd-tl-activity {
        font-size: 16px; font-weight: 800;
        color: ${T.textPrimary}; margin-bottom: 4px;
        font-family: ${T.fontDisplay};
      }
      .evd-tl-speaker { font-size: 13.5px; color: ${T.textSec}; font-family: ${T.fontBody}; }
      .evd-tl-speaker-rich > :first-child { margin-top: 0; }
      .evd-tl-speaker-rich > :last-child { margin-bottom: 0; }
      .evd-tl-speaker-rich ul, .evd-tl-speaker-rich ol { padding-left: 18px; margin: 6px 0; }

      /* ── Speakers ── */
      .evd-speaker-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: clamp(16px, 2vw, 24px);
      }
      .evd-speaker-card {
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        border-radius: 16px;
        padding: clamp(16px, 2vw, 24px);
        display: flex; flex-direction: column; gap: 8px;
        transition: box-shadow 0.22s, transform 0.22s;
      }
      .evd-speaker-card:hover { box-shadow: 0 6px 22px rgba(0,0,0,0.06); transform: translateY(-2px); }
      .evd-speaker-avatar {
        width: 60px; height: 60px;
        border-radius: 50%;
        background: rgba(243,156,18,0.10);
        display: flex; align-items: center; justify-content: center;
        overflow: hidden;
        flex-shrink: 0;
        border: 2px solid ${T.accent};
      }
      .evd-speaker-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .evd-speaker-name { font-size: 16px; font-weight: 800; color: ${T.textPrimary}; font-family: ${T.fontDisplay}; }
      .evd-speaker-role { font-size: 13px; color: ${T.accent}; font-weight: 600; font-family: ${T.fontDisplay}; }
      .evd-speaker-bio  { font-size: 13.5px; color: ${T.textSec}; line-height: 1.65; font-family: ${T.fontBody}; }

      /* ── Related Events ── */
      .evd-related-header {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
      }
      .evd-related-icon-header {
        width: 48px; height: 48px;
        border-radius: 14px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .evd-related-divider {
        height: 2px;
        width: 60px;
        background: ${T.accent};
        border-radius: 2px;
        margin-bottom: 24px;
      }
      .evd-related-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: clamp(16px, 2.2vw, 24px);
      }

      .evd-related-card {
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
      .evd-related-card:hover {
        box-shadow: 0 10px 32px rgba(0,0,0,0.08);
        transform: translateY(-3px);
        border-color: ${T.borderMid};
      }

      .evd-related-thumb {
        position: relative;
        display: block;
        flex: 0 0 160px;
        width: 160px;
        height: 140px;
        border-radius: ${T.radius};
        overflow: hidden;
        background: ${T.surfaceHigh};
        text-decoration: none;
        color: inherit;
        flex-shrink: 0;
      }
      .evd-related-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        display: block;
        transition: transform 0.5s ease;
      }
      .evd-related-card:hover .evd-related-thumb img { transform: scale(1.05); }
      .evd-related-thumb-fallback {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(160deg, rgba(243,156,18,0.08), rgba(243,156,18,0.04));
      }
      .evd-related-media-badge {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 2;
        display: inline-flex;
        align-items: center;
        padding: 3px 8px;
        border-radius: 20px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.4px;
        white-space: nowrap;
        font-family: ${T.fontDisplay};
      }

      .evd-related-body {
        flex: 1 1 0;
        min-width: 0;
        align-self: stretch;
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 0;
      }
      .evd-related-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px;
        min-height: 24px;
      }
      .evd-related-cat-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 10.5px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 8px;
        letter-spacing: 0.2px;
        color: ${T.accent};
        background: rgba(243,156,18,0.10);
        font-family: ${T.fontDisplay};
      }
      .evd-related-time-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        font-weight: 600;
        color: ${T.textSec};
        background: ${T.surfaceHigh};
        border: 1px solid ${T.border};
        border-radius: 20px;
        padding: 3px 9px;
        white-space: nowrap;
        margin-left: auto;
        flex-shrink: 0;
        font-family: ${T.fontDisplay};
      }
      .evd-related-title {
        font-size: clamp(14px, 1.3vw, 16px);
        font-weight: 800;
        color: ${T.textPrimary};
        letter-spacing: -0.01em;
        line-height: 1.3;
        font-family: ${T.fontDisplay};
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .evd-related-desc {
        font-size: 13px;
        line-height: 1.6;
        color: ${T.textSec};
        font-family: ${T.fontBody};
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        margin: 0;
      }
      .evd-related-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 16px;
        margin-top: auto;
        padding-top: 10px;
        border-top: 1px solid ${T.border};
      }
      .evd-meta-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12.5px;
        color: ${T.textSec};
        font-weight: 500;
        font-family: ${T.fontBody};
      }
      .evd-meta-icon { display: inline-flex; flex-shrink: 0; }
      .evd-card-link {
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
        font-family: ${T.fontDisplay};
      }
      .evd-card-link:hover { gap: 10px; }

      /* ── Buttons ── */
      .evd-btn-primary {
        display: inline-flex; align-items: center; gap: 7px;
        padding: 13px 24px;
        background: ${T.accent}; color: #fff;
        font-family: ${T.fontDisplay}; font-size: 14px; font-weight: 700;
        border-radius: 10px; border: none; text-decoration: none; cursor: pointer;
        transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
        min-height: 44px; letter-spacing: 0.2px;
        box-shadow: 0 2px 12px ${T.accentGlow};
      }
      .evd-btn-primary:hover {
        background: ${T.accentDim};
        transform: translateY(-2px);
        box-shadow: 0 6px 22px ${T.accentGlow};
      }
      .evd-btn-primary:active { transform: translateY(0); }

      /* ── Not Found / Error ── */
      .evd-not-found {
        min-height: 60vh;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 14px; padding: 80px 24px; text-align: center;
      }
      .evd-not-found h2 { font-size: 24px; font-weight: 800; color: ${T.textPrimary}; font-family: ${T.fontDisplay}; }
      .evd-not-found p  { font-size: 14.5px; color: ${T.textMuted}; max-width: 360px; margin-bottom: 8px; font-family: ${T.fontBody}; }

      /* ── Skeleton ── */
      @keyframes evd-shimmer {
        0%   { background-position: -500px 0; }
        100% { background-position:  500px 0; }
      }
      .skel-line {
        border-radius: 8px;
        background: linear-gradient(90deg, ${T.surfaceHigh} 25%, ${T.bgDeep} 50%, ${T.surfaceHigh} 75%);
        background-size: 1000px 100%;
        animation: evd-shimmer 1.4s infinite linear;
      }

      /* ── Responsive ── */
      @media (max-width: 860px) {
        .evd-hero-inner-grid { grid-template-columns: 1fr; }
        .evd-hero-image-wrap { min-height: 220px; }
        .evd-desc-two-col { grid-template-columns: 1fr; gap: 24px; }
        .evd-related-grid { grid-template-columns: 1fr; }
        .evd-related-thumb {
          flex: 0 0 150px;
          width: 150px;
          height: 130px;
        }
      }
      @media (max-width: 640px) {
        .evd-container { padding: 0 16px; }
        .evd-hero {
          border-radius: 12px;
          margin-left: 0;
          margin-right: 0;
        }
        .evd-hero-image-wrap { min-height: 180px; }
        .evd-hero-info { padding: 16px; }
        .evd-section { padding: 1.5rem; border-radius: 12px; }
        .evd-hero-info-cards { gap: 6px; }
        .evd-hero-info-card { padding: 6px 10px; }
        .evd-back-link { font-size: 12px; padding: 4px 10px; }
        .evd-desc-header, .evd-schedule-header, .evd-related-header {
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
        }
        .evd-related-card {
          flex-direction: column;
          align-items: stretch;
          gap: 0;
          padding: 0;
          overflow: hidden;
        }
        .evd-related-thumb {
          width: 100%;
          flex: none;
          height: 180px;
          border-radius: 0;
        }
        .evd-related-body {
          padding: 14px 16px 16px;
        }
      }
      @media (max-width: 480px) {
        .evd-container { padding: 0 12px; }
        .evd-hero { border-radius: 10px; }
        .evd-section { padding: 1.25rem; }
        .evd-hero-title { font-size: clamp(16px, 5vw, 22px); }
      }
    `}</style>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   LOADING SKELETON – with PageTitle placeholder
   ───────────────────────────────────────────────────────────────────────── */
function DetailSkeleton() {
  return (
    <div className="evd-page">
      <EventDetailsStyles />
      <div className="evd-container">
        <div className="og-fade" style={{ padding: "18px 0 14px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div className="skel-line" style={{ width: "50%", height: "clamp(32px, 4.5vw, 54px)", marginBottom: 8 }} />
              <div className="skel-line" style={{ width: "30%", height: 14 }} />
            </div>
            <div className="skel-line" style={{ width: 200, height: 30, borderRadius: 20 }} />
          </div>
        </div>
        <div className="evd-hero" style={{ marginTop: 24 }} />
        <div style={{ marginTop: 40 }}>
          <div className="skel-line" style={{ width: "60%", height: 28, marginBottom: 16 }} />
          <div className="skel-line" style={{ width: "100%", height: 16, marginBottom: 8 }} />
          <div className="skel-line" style={{ width: "100%", height: 16, marginBottom: 8 }} />
          <div className="skel-line" style={{ width: "70%", height: 16 }} />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MAIN EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export default function EventDetails() {
  const { id } = useParams();
  const { event, loading, notFound, error } = useEventData(id);

  if (loading) return <DetailSkeleton />;
  if (error) {
    return (
      <div className="evd-page">
        <EventDetailsStyles />
        <EventError message={error} />
      </div>
    );
  }
  if (notFound || !event) {
    return (
      <div className="evd-page">
        <EventDetailsStyles />
        <EventNotFound />
      </div>
    );
  }

  const breadcrumbItems = [
    { label: "Home", to: "/" },
    { label: "Events", to: "/events" },
    { label: "Event Details" },
  ];

  return (
    <div className="evd-page">
      <EventDetailsStyles />
      <div className="evd-container">
        <PageTitle
          title="Event"
          highlight="Details"
          subtitle={event.title}
          rightContent={<Breadcrumb items={breadcrumbItems} />}
        />
        <EventHero event={event} />
        <EventDescription event={event} />
        <ScheduleSection event={event} />
        <SpeakersSection event={event} />
        <RelatedEvents currentId={event.id} />
      </div>
    </div>
  );
}