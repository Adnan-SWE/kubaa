/**
 * KUBAA — BGE Discipline Page
 * Modern university-style layout. Same design tokens as Home.jsx / About.jsx.
 * Sections: Introduction → Focus Areas → Labs & Research → Careers → CTA
 */

import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import aboutImg from "../assets/images/about.png";

// ─── Design Tokens (mirrored from Home.jsx) ──────────────────────────
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",

  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243,156,18,0.25)",

  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39,174,96,0.20)",

  blue: "#3498db",
  blueDim: "#2e86c1",
  blueGlow: "rgba(52,152,219,0.20)",

  textPrimary: "#1e293b",
  textSec: "#475569",
  textMuted: "#94a3b8",

  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radiusSm: "10px",
  radiusLg: "20px",
};

// ─── Scroll-reveal hook ──────────────────────────────────────────────
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.07 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

// ─── Helpers ─────────────────────────────────────────────────────────
function GradText({ children, from = T.accent, to = T.green }) {
  return (
    <span style={{ background: `linear-gradient(135deg,${from},${to})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
      {children}
    </span>
  );
}

function SectionLabel({ color = T.accentDim, bar, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
      <span style={{ display: "inline-block", width: 22, height: 2, background: bar || color, borderRadius: 2 }} />
      <span style={{ fontFamily: T.fontDisplay, fontSize: 10, fontWeight: 800, letterSpacing: "1.3px", textTransform: "uppercase", color }}>{children}</span>
    </div>
  );
}

// ─── Page-scoped styles ──────────────────────────────────────────────
const BgeStyles = () => (
  <style>{`
    .bge-container {
      width: 100%;
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 clamp(20px,5vw,64px);
    }
    .bge-reveal {
      opacity: 0;
      transform: translateY(22px);
      transition: opacity 0.58s ease, transform 0.58s ease;
    }
    .bge-reveal.visible {
      opacity: 1;
      transform: translateY(0);
    }

    /* ── Two-col layouts ─────────────────────────────────────────────── */
    .bge-two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(40px,6vw,80px);
      align-items: center;
    }
    .bge-two-col-wide {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: clamp(40px,6vw,72px);
      align-items: start;
    }

    /* ── Focus area cards ────────────────────────────────────────────── */
    .bge-focus-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }
    .bge-focus-card {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(20px,2.5vw,28px);
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s;
      cursor: default;
    }
    .bge-focus-card:hover {
      border-color: rgba(243,156,18,0.30);
      transform: translateY(-4px);
      box-shadow: 0 14px 36px rgba(0,0,0,0.07);
    }

    /* ── Lab cards ───────────────────────────────────────────────────── */
    .bge-lab-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
    }
    .bge-lab-card {
      background: ${T.bgDeep};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: 20px 18px;
      transition: border-color 0.25s, transform 0.25s cubic-bezier(.4,0,.2,1), box-shadow 0.25s;
      cursor: default;
    }
    .bge-lab-card:hover {
      border-color: rgba(52,152,219,0.30);
      transform: translateY(-3px);
      box-shadow: 0 10px 28px rgba(0,0,0,0.06);
    }

    /* ── Career grid ─────────────────────────────────────────────────── */
    .bge-career-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }

    /* ── CTA banner ──────────────────────────────────────────────────── */
    .bge-cta {
      background: linear-gradient(135deg, #0f2318 0%, #1a3a28 50%, #0d2035 100%);
      border-radius: ${T.radiusLg};
      padding: clamp(40px,5vw,64px);
      text-align: center; color: #fff;
      position: relative; overflow: hidden;
    }
    .bge-cta::before {
      content: ''; position: absolute; inset: 0;
      background:
        radial-gradient(ellipse at 75% 50%, rgba(243,156,18,0.12) 0%, transparent 58%),
        radial-gradient(ellipse at 18% 80%, rgba(39,174,96,0.09) 0%, transparent 50%);
      pointer-events: none;
    }

    /* ── Buttons ─────────────────────────────────────────────────────── */
    .bge-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 22px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-weight: 700; font-size: 14px;
      border-radius: ${T.radiusSm}; text-decoration: none; white-space: nowrap;
      transition: all 0.22s cubic-bezier(.4,0,.2,1);
      box-shadow: 0 2px 12px ${T.accentGlow};
    }
    .bge-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-2px);
      box-shadow: 0 8px 22px ${T.accentGlow};
    }
    .bge-btn-ghost {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 22px;
      background: #fff; border: 1.5px solid ${T.borderMid};
      color: ${T.textPrimary}; font-family: ${T.fontDisplay}; font-weight: 700; font-size: 14px;
      border-radius: ${T.radiusSm}; text-decoration: none; white-space: nowrap;
      transition: all 0.22s cubic-bezier(.4,0,.2,1);
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .bge-btn-ghost:hover {
      background: ${T.surfaceHigh};
      border-color: ${T.accent}; color: ${T.accentDim};
      transform: translateY(-2px); box-shadow: 0 6px 18px rgba(0,0,0,0.08);
    }

    /* ── Checklist items ─────────────────────────────────────────────── */
    .bge-check-list { display: flex; flex-direction: column; gap: 10px; }
    .bge-check-item { display: flex; align-items: flex-start; gap: 12px; }
    .bge-check-box {
      width: 22px; height: 22px; border-radius: 6px; flex-shrink: 0; margin-top: 1px;
      background: rgba(243,156,18,0.10);
      border: 1px solid rgba(243,156,18,0.25);
      display: flex; align-items: center; justify-content: center;
    }

    /* ── Responsive ──────────────────────────────────────────────────── */
    @media (max-width: 1000px) {
      .bge-two-col-wide { grid-template-columns: 1fr !important; }
    }
    @media (max-width: 860px) {
      .bge-two-col { grid-template-columns: 1fr !important; }
      .bge-focus-grid { grid-template-columns: repeat(2, 1fr) !important; }
      .bge-lab-grid { grid-template-columns: repeat(2, 1fr) !important; }
    }
    @media (max-width: 640px) {
      .bge-focus-grid { grid-template-columns: 1fr !important; }
      .bge-career-grid { grid-template-columns: 1fr !important; }
      .bge-btn-primary, .bge-btn-ghost { padding: 10px 18px; font-size: 13px; }
      .bge-container { padding: 2rem 2rem 1rem 2rem !important; }
    }
    @media (max-width: 480px) {
      .bge-lab-grid { grid-template-columns: 1fr !important; }
    }
    @media (prefers-reduced-motion: reduce) {
      .bge-reveal { transition: none; }
    }
  `}</style>
);

// ─── SVG Icons ───────────────────────────────────────────────────────

function IconDna() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 15c6.667-4 13.333 4 20 0"/>
      <path d="M2 9c6.667-4 13.333 4 20 0"/>
      <path d="M4.274 4.768c0 0 1.726 5.232 1.726 7.232M19.726 4.768c0 0-1.726 5.232-1.726 7.232M19.726 19.232c0 0-1.726-5.232-1.726-7.232M4.274 19.232c0 0 1.726-5.232 1.726-7.232"/>
    </svg>
  );
}
function IconFlask() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3h6M9 3v7l-5 9a1 1 0 0 0 .9 1.45h14.2A1 1 0 0 0 20 19l-5-9V3"/>
      <path d="M6.5 14.5h11"/>
    </svg>
  );
}
function IconLeaf() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 4 13c0-3.5 2.5-6.5 6-8 0 0 3 5 3 8a4 4 0 0 0 4-4c0-3-2-6-5-8 4.5 2 8 5.5 8 10a7 7 0 0 1-9 6.93"/>
      <path d="M11 20v-9"/>
    </svg>
  );
}
function IconMicroscope() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 18h8M3 21h18M11 3v5M9 8h4M9 3h4M7 12a5 5 0 1 0 10 0 5 5 0 0 0-10 0"/>
      <path d="M12 12v.01"/>
    </svg>
  );
}
function IconBug() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2c1-1 2.4-1 3.2 0"/>
      <path d="M12 10c0-4-2-6-4-6s-4 2-4 6"/>
      <path d="M4 13.5c0 3 2 5.5 4 5.5"/>
      <path d="M12 10c0-4 2-6 4-6s4 2 4 6"/>
      <path d="M20 13.5c0 3-2 5.5-4 5.5"/>
      <path d="M8 19c1 1.5 2.5 2 4 2s3-0.5 4-2"/>
      <path d="M2 10h4"/>
      <path d="M18 10h4"/>
      <path d="M2 16h4"/>
      <path d="M18 16h4"/>
      <path d="M12 2v8"/>
    </svg>
  );
}
function IconFood() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a10 10 0 1 0 10 10"/>
      <path d="M12 6v6l4 2"/>
      <path d="M18 2v6h-6"/>
    </svg>
  );
}
function IconFactory() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
      <path d="M17 18h1M13 18h1M9 18h1"/>
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  );
}
function IconBeaker() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 3h15M6 3v11l-2 3a1 1 0 0 0 .9 1.5h14.2a1 1 0 0 0 .9-1.5l-2-3V3"/>
      <path d="M6 14h12"/>
    </svg>
  );
}
function IconUsers() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}
function IconAward() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="6"/>
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>
    </svg>
  );
}
function IconBriefcase() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2"/>
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
      <line x1="12" y1="12" x2="12" y2="12"/>
      <path d="M2 12h20"/>
    </svg>
  );
}
function IconResearch() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/>
      <path d="m21 21-4.35-4.35"/>
      <path d="M11 8v6M8 11h6"/>
    </svg>
  );
}
function IconGlobeCareer() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10"/>
      <path d="M2 12h20"/>
    </svg>
  );
}
function IconPhd() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
      <path d="M6 12v5c0 0 2.5 3 6 3s6-3 6-3v-5"/>
    </svg>
  );
}

// ─── Section 1: Introduction ─────────────────────────────────────────
function BgeIntro() {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}` }}>
      <div className="bge-container">
        <div className="bge-two-col bge-reveal" ref={ref}>

          {/* Left: text */}
          <div>
            <SectionLabel color={T.accentDim}>Our Story</SectionLabel>
            <h2
              style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(24px,3vw,40px)",
                lineHeight: 1.1, letterSpacing: "-0.025em",
                color: T.textPrimary, marginBottom: 20,
              }}
            >
              The <GradText>BGE Discipline</GradText> at Khulna University
            </h2>

            <p style={{ fontSize: "clamp(14px,1.2vw,15.5px)", color: T.textSec, lineHeight: 1.82, marginBottom: 16, textAlign: 'justify' }}>
              Biotechnology (BT) Discipline started its journey at Khulna University in <strong style={{ color: T.textPrimary, fontWeight: 600 }}>1995</strong> with 20 students and 2 teachers. It launched its MS program in 2001 and PhD program thereafter. In 2003 the discipline was renamed to <strong style={{ color: T.textPrimary, fontWeight: 600 }}>Biotechnology and Genetic Engineering (BGE)</strong> as the Bangladesh government opened this department across all public universities.
            </p>

            <p style={{ fontSize: "clamp(14px,1.2vw,15.5px)", color: T.textSec, lineHeight: 1.82, marginBottom: 24, textAlign: 'justify' }}>
              Currently the discipline hosts around 170 students with a balanced male-to-female ratio. After graduation, many alumni successfully work in national and international institutes, while a significant number pursue higher studies abroad with prestigious fellowships.
            </p>

            <div className="bge-check-list">
              {[
                "4-year undergraduate B.Sc. program",
                "18-month postgraduate MS program",
                "PhD program available",
                "Male-to-female ratio of 5:4",
                "Graduates in academia, industry & international research",
              ].map((item, i) => (
                <div key={i} className="bge-check-item">
                  <div className="bge-check-box">
                    <svg width="11" height="9" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4L4 7L9 1" stroke={T.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <span style={{ fontSize: "clamp(13.5px,1.05vw,14.5px)", color: T.textSec, lineHeight: 1.55 }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: image + quick facts card */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div
              style={{
                borderRadius: T.radiusLg, overflow: "hidden",
                aspectRatio: "4/3",
                boxShadow: "0 16px 48px rgba(0,0,0,0.10)",
                position: "relative",
              }}
            >
              <img
                src={aboutImg} // Using relative path; adjust if needed
                alt="BGE Discipline"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              {/* Corner accents */}
              <div style={{ position: "absolute", top: -12, left: -12, width: 48, height: 48, border: `2px solid ${T.accent}`, borderRight: "none", borderBottom: "none", borderRadius: "8px 0 0 0", opacity: 0.55 }} />
              <div style={{ position: "absolute", bottom: -12, right: -12, width: 48, height: 48, border: `2px solid ${T.blue}`, borderLeft: "none", borderTop: "none", borderRadius: "0 0 8px 0", opacity: 0.55 }} />
            </div>

            {/* Quick facts card */}
            <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: T.radiusLg, overflow: "hidden" }}>
              <div style={{ background: "linear-gradient(135deg, rgba(243,156,18,0.07) 0%, rgba(39,174,96,0.07) 100%)", borderBottom: `1px solid ${T.border}`, padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <span style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 11, letterSpacing: "1px", textTransform: "uppercase", color: T.accentDim }}>Quick Facts</span>
                <Link
                  to="/donations"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "6px 13px",
                    background: `linear-gradient(135deg, ${T.accent} 0%, ${T.green} 50%, ${T.blue} 100%)`,
                    backgroundSize: "200% 200%",
                    color: "#fff",
                    borderRadius: T.radiusSm,
                    fontFamily: T.fontDisplay,
                    fontSize: 12, fontWeight: 700,
                    letterSpacing: "0.3px", whiteSpace: "nowrap",
                    textDecoration: "none",
                    boxShadow: `0 3px 10px rgba(243,156,18,0.35), 0 1px 3px rgba(0,0,0,0.10)`,
                    transition: "transform 0.22s cubic-bezier(.4,0,.2,1), box-shadow 0.22s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = `0 8px 20px rgba(243,156,18,0.48), 0 2px 6px rgba(0,0,0,0.13)`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = `0 3px 10px rgba(243,156,18,0.35), 0 1px 3px rgba(0,0,0,0.10)`;
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 17 17" fill="none" aria-hidden="true">
                    <path d="M8.5 14.5S2 10.5 2 6a3.5 3.5 0 0 1 6.5-1.8A3.5 3.5 0 0 1 15 6c0 4.5-6.5 8.5-6.5 8.5z" fill="currentColor" opacity="0.9" />
                  </svg>
                  Donate Now
                </Link>
              </div>
              {[
                { label: "Established",  value: "1995" },
                { label: "Programs",     value: "B.Sc. (4 yrs) · MS (18 mos) · PhD" },
                { label: "Students",     value: "~170 enrolled" },
                { label: "Laboratories", value: "7 specialised labs" },
                { label: "Faculty",      value: "PhD holders, postdoc experience" },
                { label: "MS Start",     value: "2001" },
              ].map((f, i, arr) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 8, padding: "10px 20px", borderBottom: i < arr.length - 1 ? `1px solid ${T.border}` : "none", alignItems: "start" }}>
                  <span style={{ fontFamily: T.fontDisplay, fontSize: 11, fontWeight: 600, color: T.textMuted }}>{f.label}</span>
                  <span style={{ fontFamily: T.fontBody, fontSize: 12.5, color: T.textPrimary, fontWeight: 500, lineHeight: 1.45 }}>{f.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


// ─── Section 5: CTA ──────────────────────────────────────────────────
function BgeCta() {
  const ref = useReveal();
  return (
    <section style={{ padding: "clamp(56px,6vw,96px) 0", background: T.bgDeep, borderTop: `1px solid ${T.border}` }}>
      <div className="bge-container">
        <div className="bge-cta bge-reveal" ref={ref}>
          <div style={{ position: "relative", zIndex: 1 }}>
            <h2
              style={{
                fontFamily: T.fontDisplay, fontWeight: 800,
                fontSize: "clamp(22px,3vw,38px)",
                letterSpacing: "-0.02em", color: "#fff", marginBottom: 14,
              }}
            >
              Be Part of the BGE Family
            </h2>
            <p style={{ fontSize: "clamp(13.5px,1.1vw,15.5px)", color: "rgba(255,255,255,0.70)", maxWidth: 520, margin: "0 auto 30px", lineHeight: 1.72 }}>
              KUBAA connects every graduate of the BGE Discipline. Join our community to access networking, scholarships, events, and opportunities that span the globe.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/member/register" className="bge-btn-primary">Become a Member ↗</Link>
              <Link
                to="/about"
                className="bge-btn-ghost"
                style={{ background: "rgba(255,255,255,0.10)", borderColor: "rgba(255,255,255,0.28)", color: "#fff" }}
              >
                About KUBAA →
              </Link>
              <Link
                to="/contact"
                className="bge-btn-ghost"
                style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.22)", color: "#fff" }}
              >
                Get in Touch
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Export ─────────────────────────────────────────────────────
export default function BgePage() {
  return (
    <>
      <BgeStyles />
      <main>
        <BgeIntro />
        <BgeCta />
      </main>
    </>
  );
}