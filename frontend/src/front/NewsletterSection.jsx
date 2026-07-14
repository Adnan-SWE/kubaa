/**
 * NewsletterSection.jsx
 *
 * Homepage Newsletter section for KUBAA.
 * Fetches newsletters from the public API and renders them as modern cards
 * with View and Download PDF actions.
 *
 * Design system: uses the same T token object, gw-* CSS classes, and
 * reveal / skeleton patterns as the rest of Home.jsx.
 *
 * Drop-in usage (in Home.jsx):
 *   import NewsletterSection from './NewsletterSection';
 *   ...
 *   <NewsletterSection />
 */

import { useState, useEffect, useRef, useCallback } from 'react';

// ─── Design tokens — identical to Home.jsx ────────────────────────────────────

const T = {
  bg:          '#f8fafc',
  bgDeep:      '#ffffff',
  surface:     '#ffffff',
  surfaceHigh: '#f1f9f0',
  border:      'rgba(0,0,0,0.06)',
  borderMid:   'rgba(0,0,0,0.12)',

  accent:      '#f39c12',
  accentDim:   '#d68910',
  accentGlow:  'rgba(243, 156, 18, 0.25)',

  green:       '#27ae60',
  greenDim:    '#1e8449',
  greenGlow:   'rgba(39, 174, 96, 0.20)',

  blue:        '#3498db',
  blueDim:     '#2e86c1',
  blueGlow:    'rgba(52, 152, 219, 0.20)',

  textPrimary: '#1e293b',
  textSec:     '#475569',
  textMuted:   '#94a3b8',

  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody:    "'Ubuntu Sans', sans-serif",
  radius:      '14px',
  radiusSm:    '10px',
  radiusLg:    '20px',
};

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

// ─── Reveal hook (scroll-into-view fade-up) ───────────────────────────────────

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add('visible'); },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

// ─── Section-scoped styles ────────────────────────────────────────────────────

const SectionStyles = () => (
  <style>{`
    /* ── Newsletter grid ────────────────────────────────────────────── */
    .nl-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 260px));
      gap: clamp(10px, 1.5vw, 14px);
      justify-content: center;
    }
    @media (max-width: 640px) {
      .nl-grid { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); }
    }

    /* ── Card ───────────────────────────────────────────────────────── */
    .nl-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: 10px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s;
    }
    .nl-card:hover {
      border-color: ${T.accentGlow};
      transform: translateY(-3px);
      box-shadow: 0 10px 24px rgba(0,0,0,0.08);
    }

    /* ── Thumbnail ──────────────────────────────────────────────────── */
    .nl-card-thumb {
      position: relative;
      width: 100%;
      aspect-ratio: 3 / 2;
      background: linear-gradient(135deg, #fee2e2 0%, #fef3c7 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      overflow: hidden;
      flex-shrink: 0;
    }
    .nl-card-thumb:hover .nl-thumb-overlay {
      opacity: 1;
    }
    .nl-thumb-overlay {
      position: absolute;
      inset: 0;
      background: rgba(0,0,0,0.32);
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.25s;
    }
    .nl-thumb-overlay span {
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 10px;
      letter-spacing: 0.3px;
      background: rgba(0,0,0,0.45);
      padding: 4px 8px;
      border-radius: 12px;
      backdrop-filter: blur(4px);
    }

    /* Actual rendered PDF page thumbnail */
    .nl-card-thumb canvas,
    .nl-card-thumb img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* ── Placeholder when no canvas available ────────────────────────── */
    .nl-pdf-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      pointer-events: none;
    }
    .nl-pdf-placeholder-icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: rgba(239,68,68,0.10);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .nl-pdf-placeholder-label {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 9px;
      color: ${T.textMuted};
      letter-spacing: 0.5px;
    }

    /* ── Card body ──────────────────────────────────────────────────── */
    .nl-card-body {
      padding: 0.5rem 0.6rem 0.6rem;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      flex: 1;
    }
    .nl-card-date {
      font-size: 0.65rem;
      color: ${T.textMuted};
      margin: 0;
    }
    .nl-card-title {
      margin: 0.05rem 0 0.3rem;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 0.72rem;
      color: ${T.textPrimary};
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .nl-card-actions {
      display: flex;
      gap: 5px;
      margin-top: auto;
      padding-top: 0.3rem;
    }
    .nl-btn-view {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 1;
      justify-content: center;
      padding: 5px 6px;
      background: ${T.accent};
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 10px;
      border-radius: 6px;
      text-decoration: none;
      transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
      white-space: nowrap;
      box-shadow: 0 2px 6px ${T.accentGlow};
    }
    .nl-btn-view:hover {
      background: ${T.accentDim};
      transform: translateY(-1px);
      box-shadow: 0 5px 12px ${T.accentGlow};
    }
    .nl-btn-download {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 1;
      justify-content: center;
      padding: 5px 6px;
      background: #fff;
      border: 1.5px solid ${T.borderMid};
      color: ${T.textPrimary};
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 10px;
      border-radius: 6px;
      text-decoration: none;
      transition: background 0.2s, border-color 0.2s, transform 0.2s, box-shadow 0.2s;
      white-space: nowrap;
    }
    .nl-btn-download:hover {
      background: ${T.surfaceHigh};
      border-color: ${T.accent};
      color: ${T.accentDim};
      transform: translateY(-1px);
      box-shadow: 0 3px 8px rgba(0,0,0,0.07);
    }

    /* ── Skeleton ───────────────────────────────────────────────────── */
    .nl-skeleton-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 160px));
      gap: clamp(10px, 1.5vw, 14px);
      justify-content: center;
    }
    @media (max-width: 640px) {
      .nl-skeleton-grid { grid-template-columns: 1fr; }
    }
    .nl-skel-card {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
    }
    .nl-skel-thumb {
      width: 100%;
      aspect-ratio: 3 / 2;
    }
    .nl-skel-body {
      padding: 1rem 1.125rem 1.125rem;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    /* ── Section header responsive ─────────────────────────────────── */
    @media (max-width: 860px) {
      .nl-section-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 12px !important;
      }
      .nl-section-header h2 { font-size: clamp(18px,3vw,28px) !important; }
    }
    @media (max-width: 640px) {
      .nl-section-header {
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: clamp(16px,3.5vw,24px) !important;
      }
      .nl-section-header h2 { font-size: clamp(16px,5vw,22px) !important; white-space: normal !important; line-height: 1.2 !important; }
    }
  `}</style>
);

// ─── Date formatter ───────────────────────────────────────────────────────────

const fmt = (d) => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return d;
  }
};

// ─── PDF Icon SVG ─────────────────────────────────────────────────────────────

function PdfIcon({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="6" y="2" width="26" height="38" rx="3" fill="#fee2e2" stroke="#ef4444" strokeWidth="1.8" />
      <path d="M32 2l10 10h-10V2z" fill="#fca5a5" />
      <path d="M32 2l10 10" stroke="#ef4444" strokeWidth="1.5" />
      <rect x="11" y="28" width="20" height="10" rx="2" fill="#ef4444" />
      <text x="21" y="36" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="bold" fontFamily="sans-serif">PDF</text>
      <path d="M12 14h18M12 19h14M12 24h18" stroke="#ef4444" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

// ─── PDF Thumbnail Canvas ─────────────────────────────────────────────────────
// Uses pdf.js (if available via window.pdfjsLib loaded from CDN) to render
// the first page of the PDF as a canvas thumbnail.
// Falls back to the placeholder illustration gracefully.

function PdfThumbnail({ fileUrl, title, onClick }) {
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);
  const [failed, setFailed]     = useState(false);

  useEffect(() => {
    if (!fileUrl) { setFailed(true); return; }

    // pdf.js must be loaded globally (add the CDN script tag in index.html — see README note).
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib) { setFailed(true); return; }

    let cancelled = false;

    pdfjsLib.workerSrc =
      pdfjsLib.workerSrc ||
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    (async () => {
      try {
        const loadingTask = pdfjsLib.getDocument({ url: fileUrl, withCredentials: false });
        const pdf  = await loadingTask.promise;
        const page = await pdf.getPage(1);

        if (cancelled) return;

        const canvas  = canvasRef.current;
        if (!canvas) return;

        const container = canvas.parentElement;
        const width     = container?.offsetWidth || 320;
        const viewport  = page.getViewport({ scale: 1 });
        const scale     = width / viewport.width;
        const scaledVP  = page.getViewport({ scale });

        canvas.width  = scaledVP.width;
        canvas.height = scaledVP.height;

        await page.render({ canvasContext: canvas.getContext('2d'), viewport: scaledVP }).promise;

        if (!cancelled) setRendered(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => { cancelled = true; };
  }, [fileUrl]);

  return (
    <div className="nl-card-thumb" onClick={onClick} role="button" tabIndex={0}
         onKeyDown={(e) => e.key === 'Enter' && onClick()} aria-label={`Open PDF: ${title}`}>
      {!failed && <canvas ref={canvasRef} style={{ display: rendered ? 'block' : 'none' }} />}

      {/* Placeholder shown until canvas renders or on failure */}
      {(!rendered || failed) && (
        <div className="nl-pdf-placeholder">
          <div className="nl-pdf-placeholder-icon">
            <PdfIcon size={20} />
          </div>
          <span className="nl-pdf-placeholder-label">PDF</span>
        </div>
      )}

      {/* Hover overlay */}
      <div className="nl-thumb-overlay" aria-hidden="true">
        <span>Open PDF ↗</span>
      </div>
    </div>
  );
}

// ─── Newsletter Card ──────────────────────────────────────────────────────────

function NewsletterCard({ item }) {
  const handleOpen = useCallback(() => {
    if (item.file_url) window.open(item.file_url, '_blank', 'noopener,noreferrer');
  }, [item.file_url]);

  return (
    <article className="nl-card">
      <PdfThumbnail fileUrl={item.file_url} title={item.name} onClick={handleOpen} />

      <div className="nl-card-body">
        {item.created_at && (
          <p className="nl-card-date">{fmt(item.created_at)}</p>
        )}
        <h3 className="nl-card-title">{item.name}</h3>

        <div className="nl-card-actions">
          {item.file_url ? (
            <>
              <a
                href={item.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="nl-btn-view"
              >
                {/* Eye icon */}
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                  <path d="M1 6.5C1 6.5 3 2 6.5 2S12 6.5 12 6.5 10 11 6.5 11 1 6.5 1 6.5z" stroke="currentColor" strokeWidth="1.5" fill="none" />
                  <circle cx="6.5" cy="6.5" r="1.75" stroke="currentColor" strokeWidth="1.4" fill="none" />
                </svg>
                View
              </a>
              <a
                href={item.file_url}
                download={item.file || item.name}
                className="nl-btn-download"
              >
                {/* Download icon */}
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                  <path d="M6.5 1v7.5M3.5 6.5l3 3 3-3M1.5 11h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Download
              </a>
            </>
          ) : (
            <span style={{ fontSize: 12, color: T.textMuted }}>File unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
}

// ─── Skeleton Cards ───────────────────────────────────────────────────────────

function NewsletterSkeleton() {
  return (
    <div className="nl-skel-card">
      <div className="nl-skel-thumb gw-skeleton" />
      <div className="nl-skel-body">
        <div className="gw-skeleton" style={{ width: '45%', height: 10, borderRadius: 5 }} />
        <div className="gw-skeleton" style={{ width: '85%', height: 16, borderRadius: 6 }} />
        <div className="gw-skeleton" style={{ width: '65%', height: 16, borderRadius: 6 }} />
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <div className="gw-skeleton" style={{ flex: 1, height: 34, borderRadius: 8 }} />
          <div className="gw-skeleton" style={{ flex: 1, height: 34, borderRadius: 8 }} />
        </div>
      </div>
    </div>
  );
}

function NewsletterSkeletonGrid({ count = 4 }) {
  return (
    <div className="nl-skeleton-grid">
      {Array.from({ length: count }).map((_, i) => <NewsletterSkeleton key={i} />)}
    </div>
  );
}

// ─── Main Section Export ──────────────────────────────────────────────────────

export default function NewsletterSection() {
  const ref = useReveal();

  const [newsletters, setNewsletters] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await fetch(
          `${API_BASE}/public/newsletters?per_page=8&sort_field=created_at&sort_order=desc`,
          { headers: { Accept: 'application/json' } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) {
          setNewsletters(Array.isArray(json.data) ? json.data : []);
        }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // Don't render the section at all if there are no newsletters and we aren't loading
  if (!loading && !error && newsletters.length === 0) return null;

  return (
    <section
      id="newsletters"
      style={{
        padding: 'clamp(40px,4.5vw,64px) 0',
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <SectionStyles />

      <div className="gw-container">

        {/* ── Section header ────────────────────────────────────────── */}
        <div
          className="nl-section-header gw-reveal"
          ref={ref}
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginBottom: 'clamp(24px,3.5vw,36px)',
            gap: 16,
          }}
        >
          <div style={{ flex: 1 }}>
            <p
              style={{
                fontFamily: T.fontDisplay,
                fontWeight: 700,
                fontSize: 11,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                color: T.accent,
                marginBottom: 6,
              }}
            >
              Resources
            </p>
            <h2
              style={{
                fontFamily: T.fontDisplay,
                fontWeight: 600,
                fontSize: 'clamp(22px,3vw,35px)',
                lineHeight: 1.1,
                letterSpacing: '-0.025em',
                color: T.textPrimary,
                margin: 0,
              }}
            >
              KUBAA{' '}
              <span style={{ background: 'linear-gradient(135deg, #f39c12, #27ae60)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Newsletters
              </span>
            </h2>
          </div>
          {/* No dedicated /newsletter route — newsletters link to the public
              PDFs directly; skip the "View All" button or add a route later. */}
        </div>

        {/* ── Loading ────────────────────────────────────────────────── */}
        {loading && <NewsletterSkeletonGrid count={4} />}

        {/* ── Error ─────────────────────────────────────────────────── */}
        {!loading && error && (
          <div
            style={{
              padding: '48px 16px',
              textAlign: 'center',
              color: T.textSec,
              fontSize: 'clamp(13px,1.1vw,14px)',
            }}
          >
            Unable to load newsletters right now. Please try again later.
          </div>
        )}

        {/* ── Grid ──────────────────────────────────────────────────── */}
        {!loading && !error && newsletters.length > 0 && (
          <div className="nl-grid">
            {newsletters.map((item) => (
              <NewsletterCard key={item.id} item={item} />
            ))}
          </div>
        )}

      </div>
    </section>
  );
}