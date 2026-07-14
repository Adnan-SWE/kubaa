/**
 * Courses.jsx  (frontend public page — route: /courses)
 */

import { useState, useEffect, useCallback, useRef } from "react";

/* ─── Config ─────────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens ───────────────────────────────────────────────────────── */
const T = {
  bg:           "#f6f9f7",
  bgDeep:       "#ffffff",
  surface:      "#ffffff",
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
  fontBody:     "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─── Reveal hook ────────────────────────────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Page-scoped styles ─────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: hidden; }
    body {
      font-family: ${T.fontBody};
      background: ${T.bg};
      color: ${T.textPrimary};
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    img { max-width: 100%; display: block; }
    a   { color: inherit; text-decoration: none; }

    .gw-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    @keyframes gw-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position:  400px 0; }
    }
    @keyframes gw-slide-down {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes gw-modal-in {
      from { opacity: 0; transform: translateY(20px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes gw-backdrop-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

    .gw-reveal {
      opacity: 0; transform: translateY(24px);
      transition: opacity 0.6s ease, transform 0.6s ease;
    }
    .gw-reveal.visible { opacity: 1; transform: translateY(0); }

    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    /* Course card */
    .co-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
      display: flex;
      flex-direction: column;
    }
    .co-card:hover {
      border-color: rgba(31,138,76,0.3);
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(15,42,30,0.08);
    }

    /* Search */
    .co-search {
      width: 100%;
      max-width: 420px;
      padding: 12px 18px;
      font-family: ${T.fontDisplay};
      font-size: 14px;
      color: ${T.textPrimary};
      background: #fff;
      border: 1px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .co-search:focus {
      border-color: ${T.accent};
      box-shadow: 0 0 0 3px rgba(31,138,76,0.12);
    }
    .co-search::placeholder { color: ${T.textMuted}; }

    /* Read more button */
    .co-read-btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 18px;
      border-radius: ${T.radiusSm};
      border: 1px solid rgba(31,138,76,0.25);
      background: transparent;
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .co-read-btn:hover {
      background: ${T.accentSubtle};
      border-color: ${T.accent};
    }

    /* Grid */
    .co-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 22px;
    }
    @media (max-width: 560px) {
      .co-grid { grid-template-columns: 1fr; }
    }

    /* ── Modal backdrop ─────────────────────────────────────────────────────── */
    .co-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(10, 26, 18, 0.55);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(16px, 4vw, 40px);
      animation: gw-backdrop-in 0.2s ease;
    }

    /* ── Modal box ──────────────────────────────────────────────────────────── */
    .co-modal {
      position: relative;
      background: ${T.surface};
      border-radius: ${T.radiusLg};
      border: 1px solid ${T.borderMid};
      box-shadow: 0 24px 60px rgba(10,26,18,0.22), 0 4px 16px rgba(10,26,18,0.1);
      width: 100%;
      max-width: 680px;
      max-height: 88vh;
      display: flex;
      flex-direction: column;
      animation: gw-modal-in 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      overflow: hidden;
    }

    /* ── Modal header ───────────────────────────────────────────────────────── */
    .co-modal-header {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: clamp(20px, 3vw, 28px) clamp(20px, 3vw, 28px) 18px;
      border-bottom: 1px solid ${T.border};
      background: ${T.surface};
      flex-shrink: 0;
    }
    .co-modal-header-text {
      flex: 1;
      min-width: 0;
    }
    .co-modal-close {
      flex-shrink: 0;
      width: 36px; height: 36px;
      border-radius: 50%;
      border: 1px solid ${T.borderMid};
      background: ${T.surfaceHigh};
      color: ${T.textSec};
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.18s, border-color 0.18s, color 0.18s;
      margin-top: 2px;
    }
    .co-modal-close:hover {
      background: rgba(31,138,76,0.1);
      border-color: ${T.accent};
      color: ${T.accentDim};
    }

    /* ── Modal body ─────────────────────────────────────────────────────────── */
    .co-modal-body {
      flex: 1;
      overflow-y: auto;
      padding: clamp(18px, 3vw, 28px);
      font-size: 14px;
      color: ${T.textSec};
      line-height: 1.78;
      -webkit-overflow-scrolling: touch;
    }
    .co-modal-body::-webkit-scrollbar { width: 6px; }
    .co-modal-body::-webkit-scrollbar-track { background: transparent; }
    .co-modal-body::-webkit-scrollbar-thumb {
      background: rgba(31,138,76,0.2);
      border-radius: 3px;
    }

    /* Force all inline-styled elements to readable dark colors */
    .co-modal-body *,
    .co-modal-body [style] {
      color: inherit !important;
      background-color: transparent !important;
    }
    .co-modal-body ol, .co-modal-body ul {
      padding-left: 22px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .co-modal-body li { color: ${T.textSec} !important; }
    .co-modal-body table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-top: 10px;
    }
    .co-modal-body table th, .co-modal-body table td {
      border: 1px solid ${T.borderMid};
      padding: 8px 12px;
      text-align: left;
      vertical-align: top;
      color: ${T.textSec} !important;
      background-color: transparent !important;
    }
    .co-modal-body table th {
      background: rgba(31,138,76,0.06) !important;
      font-weight: 700;
      color: ${T.accentDim} !important;
    }
    .co-modal-body h1, .co-modal-body h2, .co-modal-body h3,
    .co-modal-body h4, .co-modal-body h5, .co-modal-body h6 {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      color: ${T.textPrimary} !important;
      margin: 16px 0 8px;
      line-height: 1.3;
    }
    .co-modal-body p {
      margin-bottom: 10px;
      color: ${T.textSec} !important;
    }
    .co-modal-body p:last-child { margin-bottom: 0; }
    .co-modal-body span, .co-modal-body strong, .co-modal-body em,
    .co-modal-body b, .co-modal-body i, .co-modal-body a {
      color: inherit !important;
    }
    .co-modal-body strong, .co-modal-body b {
      font-weight: 700;
    }
    .co-modal-body a {
      color: ${T.accentDim} !important;
      text-decoration: underline;
    }

    /* ── Mobile header layout ───────────────────────────────────────────────── */
    @media (max-width: 640px) {
      .co-header-row {
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 20px !important;
      }
      .co-header-meta {
        width: 100%;
      }
      .co-search {
        max-width: 100% !important;
        width: 100% !important;
      }
      .co-search-wrapper {
        width: 100%;
      }
    }
  `}</style>
);

/* ─── Strip/render HTML helper ───────────────────────────────────────────── */
function truncateHtml(html, maxLen = 110) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  const text = (div.textContent || div.innerText || "").trim();
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

/* ─── Course Number badge colors ─────────────────────────────────────────── */
const BADGE_COLORS = [
  { bg: T.accentSubtle,    text: T.accentDim },
  { bg: "#e0f2fe",         text: "#0369a1" },
  { bg: "#fef3c7",         text: "#b45309" },
  { bg: "#fce7f3",         text: "#9d174d" },
  { bg: "#ede9fe",         text: "#6d28d9" },
  { bg: "#ecfdf5",         text: "#065f46" },
];

/* ─── Course Details Modal ───────────────────────────────────────────────── */
function CourseModal({ course, index, onClose }) {
  const badge = BADGE_COLORS[index % BADGE_COLORS.length];

  /* Close on Escape key */
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    /* Prevent body scroll while open */
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  /* Close on backdrop click */
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="co-modal-backdrop" onClick={handleBackdropClick} role="dialog" aria-modal="true" aria-label={course.title}>
      <div className="co-modal">

        {/* Modal header */}
        <div className="co-modal-header">
          <div className="co-modal-header-text">
            {/* Badge */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "3px 10px", borderRadius: 100,
              background: badge.bg, color: badge.text,
              fontSize: 11, fontFamily: T.fontDisplay, fontWeight: 700,
              letterSpacing: "0.5px", marginBottom: 8,
            }}>
              Course {String(index + 1).padStart(2, "0")}
            </div>
            {/* Title */}
            <h2 style={{
              fontFamily: T.fontDisplay, fontWeight: 700,
              fontSize: "clamp(15px,2vw,19px)",
              color: T.textPrimary, lineHeight: 1.35,
            }}>
              {course.title}
            </h2>
          </div>

          {/* Close button */}
          <button className="co-modal-close" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        {/* Top accent stripe */}
        <div style={{
          height: 3,
          background: `linear-gradient(90deg, ${T.accent}, ${T.accentDim})`,
          flexShrink: 0,
        }} />

        {/* Modal body — rich HTML content */}
        <div
          className="co-modal-body"
          dangerouslySetInnerHTML={{ __html: course.description }}
        />
      </div>
    </div>
  );
}

/* ─── Course Card ────────────────────────────────────────────────────────── */
function CourseCard({ course, index, onOpenModal }) {
  const badge = BADGE_COLORS[index % BADGE_COLORS.length];
  const preview = truncateHtml(course.description, 110);

  return (
    <div className="co-card">
      {/* Top stripe */}
      <div style={{
        height: 4,
        background: `linear-gradient(90deg, ${T.accent}, ${T.accentDim})`,
        opacity: 0.7,
      }} />

      {/* Card body */}
      <div style={{ padding: "clamp(18px,2.5vw,24px)", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Course number badge */}
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          alignSelf: "flex-start",
          padding: "4px 12px",
          borderRadius: 100,
          background: badge.bg,
          color: badge.text,
          fontSize: 11,
          fontFamily: T.fontDisplay,
          fontWeight: 700,
          letterSpacing: "0.5px",
        }}>
          Course {String(index + 1).padStart(2, "0")}
        </div>

        {/* Title */}
        <h3 style={{
          fontFamily: T.fontDisplay,
          fontWeight: 700,
          fontSize: "clamp(14px,1.4vw,16px)",
          color: T.textPrimary,
          lineHeight: 1.4,
        }}>
          {course.title}
        </h3>

        {/* Preview description */}
        {preview && (
          <p style={{ fontSize: 13.5, color: T.textSec, lineHeight: 1.7, flex: 1 }}>
            {preview}
          </p>
        )}

        {/* Read more button */}
        <div style={{ marginTop: "auto", paddingTop: 12 }}>
          <button
            className="co-read-btn"
            onClick={onOpenModal}
            aria-haspopup="dialog"
          >
            Read More ↗
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Skeleton ───────────────────────────────────────────────────────────── */
function CardSkeleton() {
  return (
    <div className="co-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="gw-skeleton" style={{ height: 20, width: "35%" }} />
      <div className="gw-skeleton" style={{ height: 18, width: "90%" }} />
      <div className="gw-skeleton" style={{ height: 14, width: "100%" }} />
      <div className="gw-skeleton" style={{ height: 14, width: "80%" }} />
      <div className="gw-skeleton" style={{ height: 36, width: "40%", borderRadius: 8, marginTop: 8 }} />
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────────────────── */
export default function CoursesPage() {
  const [courses,     setCourses]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);
  const [search,      setSearch]      = useState("");
  const [modalCourse, setModalCourse] = useState(null); // { course, index } | null
  const headerRef = useReveal();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}/public/courses?per_page=100&sort_field=created_at&sort_order=asc`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setCourses(Array.isArray(json) ? json : (json.data ?? []));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  /* Client-side search */
  const filtered = courses.filter(c => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.title?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <PageStyles />

      <section style={{ padding: "clamp(80px,10vw,140px) 0", background: T.bg }}>
        <div className="gw-container">

          {/* ── Header ─────────────────────────────────────────────────────── */}
          <div className="gw-reveal" ref={headerRef} style={{ marginBottom: "clamp(40px,5vw,60px)" }}>
            <div
              className="co-header-row"
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: 24,
              }}
            >
              {/* Left: title + count */}
              <div className="co-header-meta">
                <h2 style={{
                  fontFamily: T.fontDisplay, fontWeight: 800,
                  fontSize: "clamp(26px,3.8vw,46px)",
                  lineHeight: 1.1, letterSpacing: "-0.025em",
                  color: T.textPrimary,
                }}>
                  Our <span style={{ color: T.accentDim }}>Course</span> Offerings
                </h2>
                {!loading && !error && courses.length > 0 && (
                  <p style={{ marginTop: 10, fontSize: 14, color: T.textMuted }}>
                    {courses.length} course{courses.length !== 1 ? "s" : ""} available
                  </p>
                )}
              </div>

              {/* Right: search input */}
              <div className="co-search-wrapper">
                <input
                  type="search"
                  className="co-search"
                  placeholder="Search courses…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  aria-label="Search courses"
                />
              </div>
            </div>
          </div>

          {/* Loading skeletons */}
          {loading && (
            <div className="co-grid">
              {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div style={{ textAlign: "center", padding: "60px 16px", color: T.textMuted }}>
              <div style={{ fontSize: 36, marginBottom: 14 }}>⚠️</div>
              <p style={{ fontSize: 15, marginBottom: 18 }}>Could not load courses.</p>
              <button
                onClick={load}
                style={{
                  padding: "10px 24px", borderRadius: T.radiusSm,
                  background: T.accentSubtle, border: `1px solid rgba(31,138,76,0.2)`,
                  color: T.accentDim, fontFamily: T.fontDisplay,
                  fontWeight: 600, fontSize: 13, cursor: "pointer",
                }}
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && filtered.length === 0 && (
            <div style={{
              textAlign: "center", padding: "80px 16px",
              background: "#fff", borderRadius: T.radiusLg, border: `1px solid ${T.border}`,
            }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📚</div>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 20, color: T.textPrimary, marginBottom: 10 }}>
                {search ? "No courses match your search" : "No courses available yet"}
              </h3>
              <p style={{ fontSize: 14, color: T.textMuted, maxWidth: 360, margin: "0 auto" }}>
                {search ? "Try different keywords." : "Course content will be added soon."}
              </p>
              {search && (
                <button
                  onClick={() => setSearch("")}
                  style={{
                    marginTop: 20, padding: "8px 20px", borderRadius: T.radiusSm,
                    background: T.accentSubtle, border: `1px solid rgba(31,138,76,0.2)`,
                    color: T.accentDim, fontFamily: T.fontDisplay,
                    fontWeight: 600, fontSize: 13, cursor: "pointer",
                  }}
                >
                  Clear search
                </button>
              )}
            </div>
          )}

          {/* Grid */}
          {!loading && !error && filtered.length > 0 && (
            <div className="co-grid">
              {filtered.map((course, idx) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  index={idx}
                  onOpenModal={() => setModalCourse({ course, index: idx })}
                />
              ))}
            </div>
          )}

          {/* Search result count */}
          {!loading && !error && filtered.length > 0 && search && (
            <p style={{ marginTop: 24, fontSize: 13, color: T.textMuted, textAlign: "center" }}>
              Showing {filtered.length} result{filtered.length !== 1 ? "s" : ""} for "{search}"
            </p>
          )}
        </div>
      </section>

      {/* ── Course Details Modal ─────────────────────────────────────────────── */}
      {modalCourse && (
        <CourseModal
          course={modalCourse.course}
          index={modalCourse.index}
          onClose={() => setModalCourse(null)}
        />
      )}
    </>
  );
}