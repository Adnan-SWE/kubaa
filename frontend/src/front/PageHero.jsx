/**
 * PageHero.jsx — Shared internal-page hero
 *
 * Reused by Events.jsx, News.jsx, Gallery.jsx (and any future internal page)
 * so every page header shares one visual identity.
 *
 * Pattern is copied 1:1 from OurResponsibility.jsx's <Hero />:
 *   - same gradient background (linear-gradient 135deg, #fef9e7 → #d5f5e3 → #ebf5fb)
 *   - same radial-gradient overlay
 *   - same eyebrow "badge" (bar + uppercase label)
 *   - same gradient-clipped title treatment
 *   - same subtitle typography
 *   - left-aligned, no background image
 *
 * Place at: src/front/PageHero.jsx
 */

import { useRef, useEffect } from "react";

/* ─── Scroll-reveal hook (identical to OurResponsibility.jsx) ──────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) el.classList.add("visible");
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Shared hero styles ─────────────────────────────────────────────────
   Exposed once via <PageHeroStyles />; import + render it alongside each
   page's own <style> block (no need to duplicate these rules per page).
   ───────────────────────────────────────────────────────────────────────── */
export const PageHeroStyles = () => (
  <style>{`
    .pageHero {
      position: relative;
      padding: 6rem 0 2rem;
      background: linear-gradient(135deg, #fef9e7 0%, #d5f5e3 50%, #ebf5fb 100%);
      overflow: hidden;
    }
    .pageHero-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at 70% 30%, rgba(243,156,18,0.08) 0%, transparent 60%);
      pointer-events: none;
    }
    .pageHeroContent {
      position: relative;
      z-index: 2;
    }

    /* Badge (eyebrow): bar + uppercase label, same as SectionLabel in OurResponsibility.jsx */
    .pageHeroBadge {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
    }
    .pageHeroBadge-bar {
      display: inline-block;
      width: 22px;
      height: 2px;
      border-radius: 2px;
      background: #d68910;
      flex-shrink: 0;
    }
    .pageHeroBadge-text {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: #d68910;
    }

    /* Title */
    .pageHeroTitle {
      font-family: 'Ubuntu Sans', sans-serif;
      font-weight: 800;
      font-size: clamp(32px, 4.5vw, 54px);
      line-height: 1.08;
      letter-spacing: -0.025em;
      color: #1e293b;
      margin: 0 0 16px;
    }
    .pageHeroTitle-grad {
      background: linear-gradient(135deg, #f39c12, #27ae60);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    /* Subtitle */
    .pageHeroSubtitle {
      font-size: clamp(15px, 1.4vw, 18px);
      color: #475569;
      line-height: 1.78;
      margin: 0;
      max-width: 680px;
    }

    @media (max-width: 640px) {
      .pageHero { padding: 5rem 0 1.75rem; }
    }
  `}</style>
);

/* ─── PageHero ──────────────────────────────────────────────────────────
   Props:
   - badge:        string  → eyebrow label, e.g. "KUBAA EVENTS"
   - title:        string  → leading (non-gradient) part of the title
   - titleGrad:    string  → trailing part of the title, rendered with the
                              gradient-clip effect (optional)
   - subtitle:     string  → supporting paragraph
   - containerClass: string → the page's own container class, so the hero
                              lines up with the content below it exactly
                              (defaults to a sensible fallback)
   ───────────────────────────────────────────────────────────────────────── */
export default function PageHero({
  badge,
  title,
  titleGrad,
  subtitle,
  containerClass = "pageHero-container",
}) {
  const ref = useReveal();
  return (
    <section className="pageHero">
      <div className="pageHero-overlay" aria-hidden />
      <div className={containerClass}>
        <div className="pageHeroContent" ref={ref}>
          <div className="pageHeroBadge">
            <span className="pageHeroBadge-bar" aria-hidden />
            <span className="pageHeroBadge-text">{badge}</span>
          </div>
          <h1 className="pageHeroTitle">
            {title}
            {titleGrad && <span className="pageHeroTitle-grad">{titleGrad}</span>}
          </h1>
          <p className="pageHeroSubtitle">{subtitle}</p>
        </div>
      </div>
    </section>
  );
}