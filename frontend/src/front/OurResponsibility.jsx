/**
 * KUBAA — Our Responsibilities Page
 * Design system: identical tokens and conventions as Home/About.
 * Sections: Hero → Responsibilities Grid → CTA
 */

import { useRef, useEffect } from "react";
import { Link } from "react-router-dom";

// ─── Design Tokens (mirrored from Home/About) ───────────────────────────
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",

  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243, 156, 18, 0.25)",

  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39, 174, 96, 0.20)",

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

// ─── Scroll-reveal hook ────────────────────────────────────────────────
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

// ─── Gradient text helper ─────────────────────────────────────────────
function GradText({ children, from = T.accent, to = T.green }) {
  return (
    <span
      style={{
        background: `linear-gradient(135deg, ${from}, ${to})`,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
      }}
    >
      {children}
    </span>
  );
}

// ─── Section label (eyebrow) ──────────────────────────────────────────
function SectionLabel({ color = T.accent, barColor, children }) {
  return (
    <div className="ab-eyebrow" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
      <span className="ab-eyebrow-bar" style={{ display: "inline-block", width: 22, height: 2, borderRadius: 2, background: barColor || color }} />
      <span className="ab-eyebrow-text" style={{ fontSize: 10, fontWeight: 800, letterSpacing: "1.2px", textTransform: "uppercase", color }}>
        {children}
      </span>
    </div>
  );
}

// ─── SVG Icons for Responsibilities ──────────────────────────────────
const ScholarshipIcon = (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <path d="M20 6L4 15l16 9 16-9-16-9z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M8 18.5v7.5l12 7.5 12-7.5v-7.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M32 15v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M20 24v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const HelpStudentsIcon = (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <circle cx="20" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8 32c0-6.627 5.373-12 12-12s12 5.373 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M13 22l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M27 22l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const HelpDisciplineIcon = (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <path d="M10 10l8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M22 22l8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="14" cy="14" r="5" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="26" cy="26" r="5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M20 8v5M20 27v5M8 20h5M27 20h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const BuildCommunityIcon = (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <circle cx="14" cy="14" r="4" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="26" cy="14" r="4" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="20" cy="28" r="4.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M18 11l4 4M22 11l-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 18l-2 6M24 18l2 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// ─── Page-scoped styles ──────────────────────────────────────────────
const ResponsibilityStyles = () => (
  <style>{`
    .ab-container {
      width: 100%;
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }
    .ab-reveal {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.55s ease, transform 0.55s ease;
    }
    .ab-reveal.visible {
      opacity: 1;
      transform: translateY(0);
    }

    /* Hero */
    .resp-hero {
      position: relative;
      padding: 6rem 3rem 2rem 3rem;
      background: linear-gradient(135deg, #fef9e7 0%, #d5f5e3 50%, #ebf5fb 100%);
      overflow: hidden;
    }
    .resp-hero-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at 70% 30%, rgba(243,156,18,0.08) 0%, transparent 60%);
      pointer-events: none;
    }
    .resp-hero-content {
      position: relative;
      z-index: 2;
    }

    /* Responsibility Cards Grid */
    .resp-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: clamp(18px, 2.5vw, 28px);
      margin-top: clamp(20px, 3vw, 40px);
    }
    .resp-card {
      background: #ffffff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(24px, 3vw, 36px);
      display: flex;
      flex-direction: column;
      gap: 14px;
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s;
    }
    .resp-card:hover {
      border-color: ${T.accentGlow};
      transform: translateY(-4px);
      box-shadow: 0 16px 36px rgba(0,0,0,0.06);
    }
    .resp-card-icon {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      background: linear-gradient(135deg, rgba(243,156,18,0.08), rgba(39,174,96,0.08));
      border: 1px solid rgba(243,156,18,0.15);
      color: ${T.accentDim};
    }
    .resp-card-title {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: clamp(16px, 1.4vw, 20px);
      color: ${T.textPrimary};
      line-height: 1.25;
      margin: 0;
    }
    .resp-card-desc {
      font-size: clamp(13px, 1vw, 14.5px);
      color: ${T.textSec};
      line-height: 1.7;
      margin: 0;
    }

    /* CTA banner */
    .resp-cta {
      background: linear-gradient(135deg, #0f2318 0%, #1a3a28 50%, #0d2035 100%);
      border-radius: ${T.radiusLg};
      padding: clamp(40px, 5vw, 64px);
      text-align: center;
      color: #fff;
      position: relative;
      overflow: hidden;
    }
    .resp-cta::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at 70% 50%, rgba(243,156,18,0.13) 0%, transparent 60%),
                  radial-gradient(ellipse at 20% 80%, rgba(39,174,96,0.10) 0%, transparent 50%);
      pointer-events: none;
    }

    /* Responsive */
    @media (max-width: 860px) {
      .resp-grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    @media (max-width: 580px) {
      .resp-grid {
        grid-template-columns: 1fr;
      }
      .resp-card {
        padding: 20px;
      }
      .resp-hero {
        padding: 5rem 0 1rem 0 !important; 
      }
    }
  `}</style>
);

// ─── Hero Section ─────────────────────────────────────────────────────
function Hero() {
  const ref = useReveal();
  return (
    <section className="resp-hero">
      <div className="resp-hero-overlay" />
      <div className="ab-container">
        <div className="resp-hero-content ab-reveal" ref={ref}>
          <SectionLabel color={T.accentDim}>KUBAA</SectionLabel>
          <h1
            style={{
              fontFamily: T.fontDisplay,
              fontWeight: 800,
              fontSize: "clamp(32px, 4.5vw, 54px)",
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
              color: T.textPrimary,
              marginBottom: 16,
            }}
          >
            Our <GradText>Responsibilities</GradText>
          </h1>
          <p
            style={{
              fontSize: "clamp(15px, 1.4vw, 18px)",
              color: T.textSec,
              lineHeight: 1.78,
              marginBottom: 8,
            }}
          >
            As a <strong style={{ color: T.textPrimary }}>non-political and non-profit</strong> organisation,
            KUBAA is committed to the progress and prosperity of the Biotechnology &amp; Genetic Engineering
            Discipline, Khulna University, and its alumni. Our responsibilities span across four key areas
            that define our purpose and guide our actions.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── Responsibilities Grid ──────────────────────────────────────────
function ResponsibilitiesGrid() {
  const ref = useReveal();

  const responsibilities = [
    {
      title: "Scholarship",
      icon: ScholarshipIcon,
      description:
        "Provide financial support and merit-based scholarships to deserving students of the BGE discipline, ensuring that financial constraints never hinder academic excellence and fostering a culture of achievement.",
    },
    {
      title: "Help Current Students",
      icon: HelpStudentsIcon,
      description:
        "Offer mentorship, career guidance, and resources to current students. Through networking events, skill-building workshops, and one-on-one guidance, we help them navigate academic and professional challenges.",
    },
    {
      title: "Help our Discipline",
      icon: HelpDisciplineIcon,
      description:
        "Contribute to the development of the Biotechnology & Genetic Engineering discipline by supporting research, curriculum enhancement, and infrastructure improvement, ensuring it remains at the forefront of education and innovation.",
    },
    {
      title: "Build Our Community",
      icon: BuildCommunityIcon,
      description:
        "Foster a strong, inclusive alumni community through reunions, social events, and digital platforms. We connect graduates across generations, creating a vibrant network that supports lifelong learning and collaboration.",
    },
  ];

  return (
    <section
      style={{
        padding: "clamp(56px, 6vw, 96px) 0",
        background: T.bgDeep,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="ab-container">
        <div className="ab-reveal" ref={ref}>
          <SectionLabel color={T.greenDim}>What We Do</SectionLabel>
          <h2
            style={{
              fontFamily: T.fontDisplay,
              fontWeight: 700,
              fontSize: "clamp(22px, 2.8vw, 36px)",
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
              color: T.textPrimary,
              marginBottom: 4,
            }}
          >
            Our Core <GradText from={T.green} to={T.blue}>Areas of Focus</GradText>
          </h2>
          <p
            style={{
              fontSize: "clamp(14px, 1.1vw, 16px)",
              color: T.textSec,
              lineHeight: 1.7,
              maxWidth: 640,
              marginTop: 8,
            }}
          >
            Every responsibility we undertake is driven by our commitment to alumni, students, and the
            discipline. Here’s how we make a difference.
          </p>

          <div className="resp-grid">
            {responsibilities.map((item, idx) => (
              <div key={idx} className="resp-card">
                <div className="resp-card-icon">{item.icon}</div>
                <h3 className="resp-card-title">{item.title}</h3>
                <p className="resp-card-desc">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── CTA Section ─────────────────────────────────────────────────────
function CTA() {
  const ref = useReveal();
  return (
    <section
      style={{
        padding: "clamp(56px, 6vw, 96px) 0",
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="ab-container">
        <div className="resp-cta ab-reveal" ref={ref}>
          <div style={{ position: "relative", zIndex: 1 }}>
            <h2
              style={{
                fontFamily: T.fontDisplay,
                fontWeight: 800,
                fontSize: "clamp(22px, 3vw, 38px)",
                letterSpacing: "-0.02em",
                color: "#fff",
                marginBottom: 14,
              }}
            >
              Be Part of the Mission
            </h2>
            <p
              style={{
                fontSize: "clamp(13.5px, 1.1vw, 15px)",
                color: "rgba(255,255,255,0.72)",
                maxWidth: 520,
                margin: "0 auto 28px",
                lineHeight: 1.7,
              }}
            >
              Whether you are an alumnus, a student, or a faculty member, your contribution strengthens
              our community. Join us in fulfilling these responsibilities.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/member/register" className="gw-btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 22px", background: T.accent, color: "#fff", fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 14, borderRadius: T.radiusSm, transition: "all 0.22s cubic-bezier(.4,0,.2,1)", letterSpacing: "0.3px", whiteSpace: "nowrap", textDecoration: "none", boxShadow: `0 2px 12px ${T.accentGlow}` }}>
                Become a Member ↗
              </Link>
              <Link to="/donations" className="gw-btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 22px", background: "rgba(255,255,255,0.10)", border: "1.5px solid rgba(255,255,255,0.25)", color: "#fff", fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 14, borderRadius: T.radiusSm, transition: "all 0.22s cubic-bezier(.4,0,.2,1)", whiteSpace: "nowrap", textDecoration: "none" }}>
                Support Us
              </Link>
              <Link to="/contact" className="gw-btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 22px", background: "rgba(255,255,255,0.10)", border: "1.5px solid rgba(255,255,255,0.25)", color: "#fff", fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 14, borderRadius: T.radiusSm, transition: "all 0.22s cubic-bezier(.4,0,.2,1)", whiteSpace: "nowrap", textDecoration: "none" }}>
                Get in Touch
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────
export default function OurResponsibilities() {
  return (
    <>
      <ResponsibilityStyles />
      <main>
        <Hero />
        <ResponsibilitiesGrid />
        <CTA />
      </main>
    </>
  );
}