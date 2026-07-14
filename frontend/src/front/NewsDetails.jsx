/**
 * NewsDetails.jsx — KUBAA News Details Page
 *
 * REDESIGNED LAYOUT (2026-06-24):
 *   - PageTitle (from Committee) added at the very top
 *   - Existing hero section preserved below
 *   - "Back to News" button positioned absolutely (top-right)
 *   - News Summary sidebar COMPLETELY REMOVED
 *   - Content now full‑width (no right column)
 *   - Related News full‑width below
 *   - All original data fetching and logic remain untouched
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import PageTitle from "./components/PageTitle";
import Breadcrumb from "./components/Breadcrumb";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS – consistent with EventDetails.jsx and Home.jsx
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
   HELPERS
   ───────────────────────────────────────────────────────────────────────── */
const fmtDate = (raw) => {
  if (!raw) return "";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });
};

const stripHtml = (html) => {
  if (!html) return "";
  if (typeof document !== "undefined") {
    const div = document.createElement("div");
    div.innerHTML = html;
    return div.textContent ?? div.innerText ?? "";
  }
  return html.replace(/<[^>]+>/g, " ").trim();
};

const readingTime = (html) => {
  const words = stripHtml(html || "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
};

/* ─────────────────────────────────────────────────────────────────────────
   SVG ICONS – matching EventDetails.jsx
   ───────────────────────────────────────────────────────────────────────── */
const Icon = {
  calendar: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  clock: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" /><path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  location: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" /></svg>,
  user: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  tag: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="7" cy="7" r="1.5" fill="currentColor" /></svg>,
  arrowRight: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  arrowLeft: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M19 12H5M11 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  newspaper: <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="7" width="26" height="26" rx="2.5" stroke="currentColor" strokeWidth="1.8" /><rect x="9" y="12" width="8" height="8" rx="1.2" stroke="currentColor" strokeWidth="1.6" /><path d="M20 12h7M20 16h7M9 24h18M9 28h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><path d="M33 11v18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  bookOpen: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 7v14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>,
  calendarHeart: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 10h18V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M21.29 14.7a2.43 2.43 0 0 0-2.65-.52c-.3.12-.57.3-.8.53l-.34.34-.35-.34a2.43 2.43 0 0 0-2.65-.53c-.3.12-.56.3-.79.53-.95.94-1 2.53.2 3.74L17.5 22l3.6-3.55c1.2-1.21 1.14-2.8.19-3.74Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>,
  checkCircle: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" /><path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};

/* ─────────────────────────────────────────────────────────────────────────
   SCROLL REVEAL HOOK – matching EventDetails.jsx
   ───────────────────────────────────────────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("nd-visible"); },
      { threshold: 0.07 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─────────────────────────────────────────────────────────────────────────
   DATA HOOKS – unchanged
   ───────────────────────────────────────────────────────────────────────── */
function useArticle(slug) {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const load = useCallback(async () => {
    if (!slug) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/public/news/${slug}`, {
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) { 
        setArticle(null); setLoading(false); return; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setArticle(json.data ?? json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { load(); }, [load]);
  return { article, loading, error };
}

function useRelatedNews(currentId) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!currentId) return;
    fetch(`${API_BASE}/public/news?per_page=4&sort_field=created_at&sort_order=desc`, {
      headers: { Accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const all = json.data ?? [];
        setItems(all.filter((n) => n.id !== currentId).slice(0, 3));
      })
      .catch(() => {});
  }, [currentId]);

  return items;
}

/* ─────────────────────────────────────────────────────────────────────────
   HERO – left image + right info cards
   The "Back to News" link is positioned absolutely at the top‑right.
   ───────────────────────────────────────────────────────────────────────── */
function NewsHero({ article }) {
  const dateRaw = article.published_date || article.created_at;
  const rt = readingTime(article.description);
  const displayDate = fmtDate(dateRaw);

  const infoItems = [
    { icon: Icon.calendar, label: "Published", value: displayDate, iconBg: "rgba(243,156,18,0.10)", iconColor: T.accent },
    { icon: Icon.clock, label: "Read Time", value: `${rt} min read`, iconBg: "rgba(52,152,219,0.10)", iconColor: T.blue },
    { icon: Icon.tag, label: "Category", value: article.category || "News", iconBg: "rgba(243,156,18,0.10)", iconColor: T.accent },
  ].filter(it => it.value);

  return (
    <section className="nd-hero">
      <div className="nd-hero-inner-grid">
        <div className="nd-hero-image-wrap">
          {article.image_url ? (
            <div className="nd-hero-image" style={{ backgroundImage: `url(${article.image_url})` }} />
          ) : (
            <div className="nd-hero-image-placeholder" />
          )}
        </div>
        <div className="nd-hero-info" style={{ position: 'relative' }}>
          {/* ── Absolute "Back to News" button ── */}
          <Link to="/news" className="nd-back-link-abs">
            {Icon.arrowLeft} Back to News
          </Link>

          <div className="nd-hero-top-row">
            <div className="nd-hero-badges">
              {article.category && <span className="nd-cat-badge">{article.category}</span>}
            </div>
          </div>

          <h1 className="nd-hero-title">{article.title}</h1>
          {article.excerpt && <p className="nd-hero-subtitle">{article.excerpt}</p>}
          <div className="nd-hero-info-cards">
            {infoItems.map((it, i) => (
              <div key={i} className="nd-hero-info-card">
                <div className="nd-hero-info-icon" style={{ background: it.iconBg, color: it.iconColor }}>
                  {it.icon}
                </div>
                <div>
                  <div className="nd-hero-info-label">{it.label}</div>
                  <div className="nd-hero-info-value" style={{ color: it.iconColor }}>{it.value}</div>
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
   NEWS CONTENT – full article (unchanged)
   ───────────────────────────────────────────────────────────────────────── */
function NewsContent({ article }) {
  const ref = useReveal();
  const hasContent = article.description;

  if (!hasContent) return null;

  return (
    <section className="nd-section nd-section-alt">
      <div className="nd-content-wrap nd-reveal" ref={ref}>
        <div className="nd-content-header">
          <div className="nd-content-icon">{Icon.bookOpen}</div>
          <div>
            <p className="nd-section-eyebrow">Full Story</p>
            <h2 className="nd-section-title">Article Content</h2>
          </div>
        </div>
        <div className="nd-content-divider" />
        <div className="nd-content-prose" dangerouslySetInnerHTML={{ __html: article.description }} />
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   RELATED NEWS – full‑width below (unchanged)
   ───────────────────────────────────────────────────────────────────────── */
function RelatedNews({ currentId }) {
  const [related, setRelated] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(true);
  const ref = useReveal();

  useEffect(() => {
    let cancelled = false;
    const fetch_ = async () => {
      setLoadingRelated(true);
      try {
        const res = await fetch(`${API_BASE}/public/news?per_page=5&sort_field=created_at&sort_order=desc`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const items = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
        if (!cancelled) {
          const filtered = items
            .filter((n) => n.id !== currentId)
            .slice(0, 3)
            .map((n) => ({
              id: n.id,
              title: n.title ?? "",
              slug: n.slug,
              publishedDate: n.published_date || n.created_at,
              displayDate: n.published_date || n.created_at
                ? new Date(n.published_date || n.created_at).toLocaleDateString("en-GB", {
                    day: "numeric", month: "long", year: "numeric",
                  })
                : "",
              description: stripHtml(n.description ?? ""),
              imageUrl: n.image_url ?? null,
              excerpt: stripHtml(n.excerpt || n.description || "").slice(0, 120),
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
    <section className="nd-section nd-related-wrapper">
      <div className="nd-container" style={{ padding: 0 }}>
        <div className="nd-reveal" ref={ref} style={{ marginBottom: "clamp(24px,3vw,32px)" }}>
          <div className="nd-related-header">
            <div className="nd-related-icon-header" style={{ background: "rgba(243,156,18,0.10)", color: T.accent }}>
              {Icon.calendarHeart}
            </div>
            <div>
              <p className="nd-section-eyebrow" style={{ color: T.textMuted }}>Explore More</p>
              <h2 className="nd-section-title" style={{ color: T.textPrimary }}>Related News</h2>
            </div>
          </div>
          <div className="nd-related-divider" />
        </div>

        {loadingRelated ? (
          <div style={{ textAlign: "center", padding: "2rem", color: T.textMuted }}>
            Loading related news…
          </div>
        ) : related.length === 0 ? (
          <div style={{ textAlign: "center", padding: "2rem", color: T.textMuted }}>
            No other news at the moment.
          </div>
        ) : (
          <div className="nd-related-grid">
            {related.map((news) => (
              <article key={news.id} className="nd-related-card">
                <div className="nd-related-thumb">
                  {news.imageUrl ? (
                    <img src={news.imageUrl} alt={news.title} loading="lazy" />
                  ) : (
                    <div className="nd-related-icon-placeholder" style={{ color: T.accent }}>{Icon.newspaper}</div>
                  )}
                </div>
                <div className="nd-related-body">
                  <h3 className="nd-related-title">{news.title}</h3>
                  {news.excerpt && <p className="nd-related-desc">{news.excerpt}</p>}
                  <div className="nd-related-meta">
                    {news.displayDate && <span className="nd-meta-item">{Icon.calendar} {news.displayDate}</span>}
                  </div>
                  <Link to={`/news/${news.slug || news.id}`} className="nd-card-link">
                    Read More {Icon.arrowRight}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   NOT FOUND + ERROR STATES
   ───────────────────────────────────────────────────────────────────────── */
function NewsNotFound() {
  return (
    <div className="nd-not-found">
      <span style={{ color: T.textMuted }}>{Icon.newspaper}</span>
      <h2>Article Not Found</h2>
      <p>The article you're looking for doesn't exist or may have been removed.</p>
      <Link to="/news" className="nd-btn-primary">{Icon.arrowLeft} Back to News</Link>
    </div>
  );
}

function NewsError({ message }) {
  return (
    <div className="nd-not-found">
      <span style={{ color: T.textMuted }}>{Icon.newspaper}</span>
      <h2>Could Not Load Article</h2>
      <p>There was a problem fetching this article ({message}). Please try again shortly.</p>
      <Link to="/news" className="nd-btn-primary">{Icon.arrowLeft} Back to News</Link>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   STYLESHEET – includes absolute back link, removes summary styles
   ───────────────────────────────────────────────────────────────────────── */
function NewsDetailsStyles() {
  return (
    <style>{`
      /* ── Reset & base ── */
      .nd-page {
        font-family: ${T.fontDisplay};
        color: ${T.textPrimary};
        background: ${T.bg};
        min-height: 100vh;
        -webkit-font-smoothing: antialiased;
        padding-top: var(--header-h, clamp(56px, 8vw, 80px));
      }
      .nd-container {
        max-width: 1120px;
        margin: 0 auto;
        padding: 0 clamp(16px, 4vw, 48px);
      }
      .nd-reveal {
        opacity: 0;
        transform: translateY(22px);
        transition: opacity 0.55s ease, transform 0.55s ease;
      }
      .nd-reveal.nd-visible { opacity: 1; transform: none; }
      @media (prefers-reduced-motion: reduce) {
        .nd-reveal { transition: none; opacity: 1; transform: none; }
      }

      /* ── PageTitle reveal (from Committee) ── */
      .og-fade {
        opacity: 0;
        transform: translateY(14px);
        transition: opacity 0.42s ease, transform 0.42s ease;
      }
      .og-fade.og-vis { opacity: 1; transform: translateY(0); }

      /* ── Hero ── */
      .nd-hero {
        background: ${T.bgDeep};
        border-radius: ${T.radiusLg};
        overflow: hidden;
        box-shadow: 0 4px 20px rgba(0,0,0,0.06);
        margin-bottom: clamp(24px, 3vw, 40px);
      }
      .nd-hero-inner-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0;
      }
      .nd-hero-image-wrap {
        position: relative;
        min-height: 300px;
        background: ${T.surfaceHigh};
        overflow: hidden;
      }
      .nd-hero-image {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center;
        transition: transform 0.5s ease;
      }
      .nd-hero-image-placeholder {
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(52,152,219,0.08));
      }
      .nd-hero-info {
        padding: clamp(24px, 3vw, 40px);
        display: flex;
        flex-direction: column;
        gap: 12px;
        background: ${T.bgDeep};
        position: relative;
      }

      /* ── Absolute "Back to News" button ── */
      .nd-back-link-abs {
        position: absolute;
        top: 24px;
        right: 16px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        color: ${T.textMuted};
        text-decoration: none;
        transition: color 0.2s, gap 0.18s;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid ${T.border};
        background: ${T.bgDeep};
        white-space: nowrap;
        z-index: 2;
      }
      .nd-back-link-abs:hover {
        color: ${T.textPrimary};
        gap: 11px;
        border-color: ${T.borderMid};
        background: ${T.bg};
      }

      .nd-hero-top-row {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 4px;
      }
      .nd-hero-badges {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .nd-cat-badge {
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
      .nd-hero-title {
        font-size: clamp(24px, 3.5vw, 36px);
        font-weight: 800;
        line-height: 1.15;
        letter-spacing: -0.02em;
        color: ${T.textPrimary};
        margin-bottom: 4px;
      }
      .nd-hero-subtitle {
        font-size: clamp(14px, 1.2vw, 16px);
        line-height: 1.6;
        color: ${T.textSec};
        margin-bottom: 8px;
      }
      .nd-hero-info-cards {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-top: 8px;
      }
      .nd-hero-info-card {
        display: flex;
        align-items: center;
        gap: 14px;
        background: ${T.bg};
        padding: 12px 16px;
        border-radius: 12px;
        border: 1px solid ${T.border};
      }
      .nd-hero-info-icon {
        width: 36px; height: 36px;
        border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .nd-hero-info-label {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.8px;
        text-transform: uppercase;
        color: ${T.textMuted};
      }
      .nd-hero-info-value {
        font-size: 14px;
        font-weight: 700;
        color: ${T.textPrimary};
      }

      /* ── Section common ── */
      .nd-section {
        padding: 3rem;
        background: ${T.bgDeep};
        border-radius: 18px;
        margin-bottom: clamp(24px, 3vw, 40px);
        border: 1px solid ${T.border};
      }
      .nd-section-alt { background: ${T.bg}; border-color: transparent; }
      .nd-related-wrapper {
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        margin-bottom: 0;
      }

      .nd-section-eyebrow {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 2px;
        text-transform: uppercase;
        margin-bottom: 4px;
        color: ${T.textMuted};
        font-family: ${T.fontDisplay};
      }
      .nd-section-title {
        font-size: clamp(22px, 3vw, 30px);
        font-weight: 800;
        letter-spacing: -0.02em;
        color: ${T.textPrimary};
        line-height: 1.2;
        font-family: ${T.fontDisplay};
      }

      /* ── News Content ── */
      .nd-content-wrap { max-width: 100%; }
      .nd-content-header {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
      }
      .nd-content-icon {
        width: 48px; height: 48px;
        border-radius: 14px;
        background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(243,156,18,0.15));
        display: flex; align-items: center; justify-content: center;
        color: ${T.accent};
        flex-shrink: 0;
      }
      .nd-content-divider {
        height: 2px;
        width: 60px;
        background: ${T.accent};
        border-radius: 2px;
        margin-bottom: 24px;
      }
      .nd-content-prose {
        font-size: clamp(14px, 1.4vw, 16px);
        line-height: 1.8;
        color: ${T.textSec};
        margin-bottom: 20px;
        font-family: ${T.fontBody};
      }
      .nd-content-prose h1, .nd-content-prose h2, .nd-content-prose h3 {
        color: ${T.textPrimary};
        font-weight: 700;
        margin-top: 1.5em;
        margin-bottom: 0.5em;
        font-family: ${T.fontDisplay};
      }
      .nd-content-prose ul, .nd-content-prose ol {
        padding-left: 1.5em;
        margin: 0.5em 0 1em;
      }
      .nd-content-prose li { margin-bottom: 0.25em; }
      .nd-content-prose blockquote {
        margin: 1.5em 0;
        padding: 0.8em 1.5em;
        border-left: 4px solid ${T.accent};
        background: rgba(243,156,18,0.05);
        border-radius: 0 8px 8px 0;
        font-style: italic;
        color: ${T.textPrimary};
      }
      .nd-content-prose img {
        max-width: 100%;
        border-radius: ${T.radiusSm};
        margin: 1em 0;
      }
      .nd-content-prose a {
        color: ${T.accent};
        text-decoration: underline;
      }

      /* ── Related News ── */
      .nd-related-header {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
      }
      .nd-related-icon-header {
        width: 48px; height: 48px;
        border-radius: 14px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .nd-related-divider {
        height: 2px;
        width: 60px;
        background: ${T.accent};
        border-radius: 2px;
        margin-bottom: 24px;
      }
      .nd-related-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: clamp(18px, 2.5vw, 28px);
      }
      .nd-related-card {
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        border-radius: 16px;
        overflow: hidden;
        transition: box-shadow 0.22s, transform 0.22s, border-color 0.22s;
        display: flex;
        flex-direction: column;
      }
      .nd-related-card:hover {
        box-shadow: 0 8px 28px rgba(0,0,0,0.08);
        transform: translateY(-3px);
        border-color: ${T.borderMid};
      }
      .nd-related-thumb {
        width: 100%;
        height: 150px;
        background: ${T.surfaceHigh};
        overflow: hidden;
        flex-shrink: 0;
        position: relative;
      }
      .nd-related-thumb img {
        width: 100%; height: 100%; object-fit: cover;
        transition: transform 0.3s;
      }
      .nd-related-card:hover .nd-related-thumb img { transform: scale(1.04); }
      .nd-related-icon-placeholder {
        width: 100%; height: 100%;
        display: flex; align-items: center; justify-content: center;
        background: rgba(243,156,18,0.06);
        font-size: 40px;
      }
      .nd-related-body {
        padding: clamp(16px, 2vw, 22px);
        display: flex; flex-direction: column; gap: 10px;
        flex: 1;
      }
      .nd-related-title {
        font-size: 16px; font-weight: 800;
        color: ${T.textPrimary};
        letter-spacing: -0.01em;
        line-height: 1.25;
        font-family: ${T.fontDisplay};
      }
      .nd-related-desc {
        font-size: 13px; line-height: 1.6;
        color: ${T.textSec};
        flex: 1;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
        margin: 0;
        font-family: ${T.fontBody};
      }
      .nd-related-meta {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding-top: 8px;
        border-top: 1px solid ${T.border};
      }
      .nd-meta-item {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 12.5px; color: ${T.textSec}; font-weight: 500;
        font-family: ${T.fontBody};
      }
      .nd-card-link {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 13px; font-weight: 700; color: ${T.accent};
        text-decoration: none; transition: gap 0.18s; margin-top: auto;
        align-self: flex-start;
        font-family: ${T.fontDisplay};
      }
      .nd-card-link:hover { gap: 10px; }

      /* ── Buttons ── */
      .nd-btn-primary {
        display: inline-flex; align-items: center; gap: 7px;
        padding: 13px 24px;
        background: ${T.accent}; color: #fff;
        font-family: ${T.fontDisplay}; font-size: 14px; font-weight: 700;
        border-radius: 10px; border: none; text-decoration: none; cursor: pointer;
        transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
        min-height: 44px; letter-spacing: 0.2px;
        box-shadow: 0 2px 12px ${T.accentGlow};
      }
      .nd-btn-primary:hover {
        background: ${T.accentDim};
        transform: translateY(-2px);
        box-shadow: 0 6px 22px ${T.accentGlow};
      }
      .nd-btn-primary:active { transform: translateY(0); }

      /* ── Not Found / Error ── */
      .nd-not-found {
        min-height: 60vh;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 14px; padding: 80px 24px; text-align: center;
      }
      .nd-not-found h2 { font-size: 24px; font-weight: 800; color: ${T.textPrimary}; font-family: ${T.fontDisplay}; }
      .nd-not-found p  { font-size: 14.5px; color: ${T.textMuted}; max-width: 360px; margin-bottom: 8px; font-family: ${T.fontBody}; }

      /* ── Skeleton ── */
      @keyframes nd-shimmer {
        0%   { background-position: -500px 0; }
        100% { background-position:  500px 0; }
      }
      .skel-line {
        border-radius: 8px;
        background: linear-gradient(90deg, ${T.surfaceHigh} 25%, ${T.bgDeep} 50%, ${T.surfaceHigh} 75%);
        background-size: 1000px 100%;
        animation: nd-shimmer 1.4s infinite linear;
      }

      /* ── Responsive ── */
      @media (max-width: 860px) {
        .nd-hero-inner-grid { grid-template-columns: 1fr; }
        .nd-hero-image-wrap { min-height: 220px; }
        .nd-hero-info { padding-top: clamp(40px, 5vw, 64px); }
      }
      @media (max-width: 640px) {
        .nd-container { padding: 0 16px; }
        .nd-hero {
          border-radius: 12px;
          margin-left: 0;
          margin-right: 0;
        }
        .nd-hero-image-wrap { min-height: 180px; }
        .nd-hero-info { padding: 36px 16px 16px; }
        .nd-back-link-abs { font-size: 12px; padding: 4px 10px; top: 8px; right: 10px; }
        .nd-hero-info-cards { gap: 8px; }
        .nd-hero-info-card { padding: 10px 14px; }
        .nd-section { padding: 1.5rem; border-radius: 12px; }
        .nd-related-grid { grid-template-columns: 1fr; }
        .nd-content-header, .nd-related-header {
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
        }
      }
      @media (max-width: 480px) {
        .nd-container { padding: 0 12px; }
        .nd-hero { border-radius: 10px; }
        .nd-hero-top-row { gap: 8px; }
        .nd-hero-badges { gap: 6px; }
        .nd-cat-badge { font-size: 10px; padding: 3px 8px; }
        .nd-back-link-abs { font-size: 11px; padding: 3px 8px; }
        .nd-section { padding: 1.25rem; }
        .nd-hero-title { font-size: clamp(20px, 5.5vw, 28px); }
      }
    `}</style>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   LOADING SKELETON – with PageTitle placeholder
   ───────────────────────────────────────────────────────────────────────── */
function DetailSkeleton() {
  return (
    <div className="nd-page">
      <NewsDetailsStyles />
      <div className="nd-container">
        <div className="og-fade" style={{ padding: "18px 0 14px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div className="skel-line" style={{ width: "50%", height: "clamp(32px, 4.5vw, 54px)", marginBottom: 8 }} />
              <div className="skel-line" style={{ width: "30%", height: 14 }} />
            </div>
            <div className="skel-line" style={{ width: 200, height: 30, borderRadius: 20 }} />
          </div>
        </div>
        <div className="nd-hero" style={{ marginTop: 24 }} />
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
export default function NewsDetails() {
  const { slug } = useParams();
  const { article, loading, error } = useArticle(slug);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  if (loading) return <DetailSkeleton />;
  if (error) {
    return (
      <div className="nd-page">
        <NewsDetailsStyles />
        <NewsError message={error} />
      </div>
    );
  }
  if (!article) {
    return (
      <div className="nd-page">
        <NewsDetailsStyles />
        <NewsNotFound />
      </div>
    );
  }

  const breadcrumbItems = [
    { label: "Home", to: "/" },
    { label: "News", to: "/news" },
    { label: "Article Details" },
  ];

  return (
    <div className="nd-page">
      <NewsDetailsStyles />
      <div className="nd-container">
        <PageTitle
          title="News"
          highlight="Article"
          subtitle={article.title}
          rightContent={<Breadcrumb items={breadcrumbItems} />}
        />
        <NewsHero article={article} />
        <NewsContent article={article} />
        <RelatedNews currentId={article.id} />
      </div>
    </div>
  );
}