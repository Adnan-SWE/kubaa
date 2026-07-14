/**
 * TrainingFacilities.jsx
 *
 * Static informational page — no database content required.
 * Layout: Hero section (matching Services.jsx) + left side description + right side two stacked images.
 * Images are served from reliable CDN / placeholder sources for demonstration.
 * 
 * Updated: All emoji icons replaced with SVG icons (stroke width 1.5).
 */

import { useRef, useEffect } from "react";

/* ─── API base (unused, kept for consistency) ───────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Reliable image URLs for training visuals ──────────────────────────── */
import topImage from "../assets/images/t4.jpg";
import bottomImage from "../assets/images/t2.jpg";

const IMG_TOP = topImage;
const IMG_BOTTOM = bottomImage;

const T = {
  bg: "#f6f9f7",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#eef4f0",
  border: "rgba(15,42,30,0.08)",
  borderMid: "rgba(15,42,30,0.14)",
  accent: "#1f8a4c",
  accentDim: "#176b3a",
  accentGlow: "rgba(31,138,76,0.14)",
  accentSubtle: "rgba(31,138,76,0.07)",
  textPrimary: "#0f1f17",
  textSec: "#475a52",
  textMuted: "#7a8a82",
  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
};

/* ─── SVG Icons (stroke width 1.5) ──────────────────────────────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  graduation: (
    <IconContext>
      <path d="M12 3L2 9L12 15L22 9L12 3Z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
      <path d="M5 12V17L12 21L19 17V12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
      <path d="M12 21V15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  monitor: (
    <IconContext>
      <rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 21h8M12 17v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  trainer: (
    <IconContext>
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      <path d="M16 3.5a4 4 0 0 1 0 7" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  building: (
    <IconContext>
      <rect x="4" y="4" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 8h8M8 12h4M8 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="14" y="12" width="2" height="6" fill="currentColor" opacity="0.4"/>
    </IconContext>
  ),
};

/* ─── Reveal hook (scroll-triggered fade-up, identical to Home.jsx) ─────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.classList.add("visible");
      },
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

    /* Animations */
    @keyframes gw-pulse-ring {
      0% { transform: scale(1); opacity: 0.6; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    @keyframes gw-shimmer {
      0% { background-position: -400px 0; }
      100% { background-position: 400px 0; }
    }
    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .gw-reveal {
      opacity: 0;
      transform: translateY(24px);
      transition: opacity 0.6s ease, transform 0.6s ease;
    }
    .gw-reveal.visible { text-align: justify; opacity: 1; transform: translateY(0); }

    /* Chip */
    .gw-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
      font-size: 11px; font-weight: 700;
      letter-spacing: 1.6px; text-transform: uppercase;
      border-radius: 100px;
    }
    .gw-chip::before {
      content: '';
      width: 6px; height: 6px;
      background: ${T.accent};
      border-radius: 50%;
      animation: gw-pulse-ring 1.5s ease-out infinite;
      flex-shrink: 0;
    }

    /* Buttons */
    .gw-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: clamp(12px,1.5vw,14px) clamp(22px,2.5vw,30px);
      background: ${T.accent};
      color: #ffffff;
      font-family: ${T.fontDisplay};
      font-weight: 600;
      font-size: clamp(13px,1.2vw,14px);
      border-radius: ${T.radiusSm};
      transition: all 0.2s ease;
      letter-spacing: 0.2px;
      min-height: 44px;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(31,138,76,0.18);
      border: none; cursor: pointer;
    }
    .gw-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-1px);
      box-shadow: 0 6px 14px rgba(31,138,76,0.25);
    }

    /* Feature check list item */
    .tf-feature-item {
      display: flex; align-items: flex-start; gap: 12px;
      padding: 10px 14px;
      background: ${T.accentSubtle};
      border-radius: ${T.radiusSm};
      border-left: 3px solid ${T.accent};
    }

    /* Responsive layout */
    .tf-grid {
      margin-top: 32px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(40px, 6vw, 80px);
      align-items: start;
    }
    @media (max-width: 960px) {
      .tf-grid {
        margin-top: 24px;
        grid-template-columns: 1fr;
        gap: 48px;
      }
      .tf-images-col { order: -1; }
    }
  `}</style>
);

/* ─── Feature bullet row (updated: icon → SVG) ──────────────────────────── */
function FeatureItem({ icon, text }) {
  return (
    <div className="tf-feature-item">
      <div
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          background: T.accentSubtle,
          border: `1px solid rgba(31,138,76,0.25)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          fontSize: 13,
          color: T.accentDim,
        }}
      >
        {icon}
      </div>
      <span style={{ fontSize: 14.5, color: T.textSec, lineHeight: 1.6 }}>
        {text}
      </span>
    </div>
  );
}

/* ─── Main Content Section (Left text + Right images) ────────────────────── */
function FacilityContent() {
  const refLeft = useReveal();
  const refRight = useReveal();

  return (
    <section
      style={{
        padding: "clamp(48px, 16vw, 80px) 0 clamp(80px, 10vw, 140px) 0",
        background: T.bgDeep,
      }}
    >
      <div className="gw-container">
        <div className="tf-grid">
          {/* ── LEFT COLUMN: text content ─────────────────────────────────── */}
          <div className="gw-reveal" ref={refLeft}>
            <h2
              style={{
                fontFamily: T.fontDisplay,
                fontWeight: 700,
                fontSize: "clamp(22px, 2.8vw, 32px)",
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                color: T.textPrimary,
                marginBottom: 20,
              }}
            >
              About the Training Center
            </h2>

            <p
              style={{
                fontSize: "clamp(14px,1.4vw,16px)",
                color: T.textSec,
                lineHeight: 1.85,
                marginBottom: 18,
              }}
            >
              GPAD Training Center (A unit of Geo-Planning for Advanced
              Development) is located at House No # 11 (1st Floor), Road # 4,
              Block # J, Banashree, Rampura, Dhaka 1219 with all training
              facilities. The center is used for organizing specialized
              training on Geographic Information System (GIS) and its
              application across diverse fields — including Land Management,
              Disaster Management, Agriculture, Network Analysis, Water
              Management, Transport, Urban Planning, and Landscape Design.
            </p>

            <p
              style={{
                fontSize: "clamp(14px,1.4vw,16px)",
                color: T.textSec,
                lineHeight: 1.85,
                marginBottom: 18,
              }}
            >
              The center also conducts training on open-source tools like QGIS,
              MapWindow GIS, GPS Survey Techniques, Spatial Data Management,
              SPSS, AutoCAD 2D/3D, and Google SketchUp, as well as mapping from
              open-source data such as Google Maps, Google imagery, Bing, and
              ASTER.
            </p>

            <p
              style={{
                fontSize: "clamp(14px,1.4vw,16px)",
                color: T.textSec,
                lineHeight: 1.85,
                marginBottom: 32,
              }}
            >
              Established in 2009, GPAD Training Center got its own dedicated
              venue in 2014 and has since successfully completed 15+ training
              programmes with more than 130 participants from BUET, LGED, Dhaka
              North City Corporation, KUET, Khulna University, Islamic Relief,
              Ahsanullah University, Médecins Sans Frontières (MSF), and more.
              Beside regular programmes, we also provide customized training
              for organizations with specific training needs.
            </p>

            {/* Feature list with SVG icons */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                marginBottom: 36,
              }}
            >
              <FeatureItem
                icon={Icons.graduation}
                text="Specialized GIS & remote sensing training"
              />
              <FeatureItem
                icon={Icons.monitor}
                text="Hands-on labs with industry-standard software"
              />
              <FeatureItem
                icon={Icons.trainer}
                text="Wide panel of highly experienced trainers"
              />
              <FeatureItem
                icon={Icons.building}
                text="Custom in-house training for organizations"
              />
            </div>

            <a href="/registration" className="gw-btn-primary">
              Register for Training ↗
            </a>
          </div>

          {/* ── RIGHT COLUMN: two stacked images + stats ───────────────────── */}
          <div
            className="gw-reveal tf-images-col"
            ref={refRight}
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            {/* Top image */}
            <div
              style={{
                borderRadius: T.radiusLg,
                overflow: "hidden",
                boxShadow: "0 16px 40px rgba(15,42,30,0.12)",
                border: `1px solid ${T.border}`,
                position: "relative",
              }}
            >
              <img
                src={IMG_TOP}
                alt="GPAD Training session — participants with laptops"
                style={{
                  width: "100%",
                  height: "clamp(200px, 26vw, 310px)",
                  objectFit: "cover",
                  display: "block",
                  transition: "transform 0.5s ease",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.transform = "scale(1.03)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.transform = "scale(1)")
                }
                onError={(e) => {
                  e.currentTarget.src =
                    "https://placehold.co/800x600/eef4f0/1f8a4c?text=GIS+Training";
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 14,
                  left: 14,
                  background: "rgba(255,255,255,0.92)",
                  backdropFilter: "blur(8px)",
                  borderRadius: 8,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontFamily: T.fontDisplay,
                  fontWeight: 600,
                  color: T.accentDim,
                  border: `1px solid ${T.border}`,
                }}
              >
                GIS Training Session
              </div>
            </div>

            {/* Bottom image */}
            <div
              style={{
                borderRadius: T.radiusLg,
                overflow: "hidden",
                boxShadow: "0 12px 32px rgba(15,42,30,0.10)",
                border: `1px solid ${T.border}`,
                position: "relative",
              }}
            >
              <img
                src={IMG_BOTTOM}
                alt="GPAD expert-led GIS workshop"
                style={{
                  width: "100%",
                  height: "clamp(180px, 22vw, 260px)",
                  objectFit: "cover",
                  display: "block",
                  transition: "transform 0.5s ease",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.transform = "scale(1.03)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.transform = "scale(1)")
                }
                onError={(e) => {
                  e.currentTarget.src =
                    "https://placehold.co/800x600/eef4f0/1f8a4c?text=Expert+Workshop";
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 14,
                  left: 14,
                  background: "rgba(255,255,255,0.92)",
                  backdropFilter: "blur(8px)",
                  borderRadius: 8,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontFamily: T.fontDisplay,
                  fontWeight: 600,
                  color: T.accentDim,
                  border: `1px solid ${T.border}`,
                }}
              >
                Expert-led Workshop
              </div>
            </div>

            {/* Stats row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 12,
                marginTop: 4,
              }}
            >
              {[
                ["2009", "Est."],
                ["15+", "Programmes"],
                ["130+", "Participants"],
              ].map(([val, lbl]) => (
                <div
                  key={lbl}
                  style={{
                    background: T.accentSubtle,
                    border: `1px solid rgba(31,138,76,0.15)`,
                    borderRadius: T.radius,
                    padding: "16px 12px",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontFamily: T.fontDisplay,
                      fontWeight: 800,
                      fontSize: "clamp(22px,2.5vw,30px)",
                      color: T.accentDim,
                      lineHeight: 1,
                    }}
                  >
                    {val}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: T.textMuted,
                      marginTop: 5,
                      letterSpacing: "0.3px",
                    }}
                  >
                    {lbl}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── EXPORT ─────────────────────────────────────────────────────────────── */
export default function TrainingFacilities() {
  return (
    <>
      <PageStyles />
      <FacilityContent />
    </>
  );
}