/**
 * OrganogramPage.jsx — GPAD Organogram page
 * Displays the org chart image with clean, responsive presentation.
 * Image loaded from remote URL (i.ibb.co).
 */

import { useRef, useEffect, useState } from "react";

const T = {
  bg: "#f6f9f7",
  bgDeep: "#ffffff",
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

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:wght@100..800&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: ${T.fontBody};
      background: ${T.bg};
      color: ${T.textPrimary};
      overflow-x: hidden;
    }
    .gw-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }
    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes gw-spin {
      to { transform: rotate(360deg); }
    }
    .gw-reveal {
      opacity: 0;
      transform: translateY(24px);
      transition: opacity 0.6s ease, transform 0.6s ease;
    }
    .gw-reveal.visible { opacity: 1; transform: translateY(0); }
    .gw-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px; background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim}; font-family: ${T.fontDisplay};
      font-size: 11px; font-weight: 700; letter-spacing: 1.6px;
      text-transform: uppercase; border-radius: 100px;
    }
    .gw-chip::before {
      content: '';
      width: 6px; height: 6px;
      background: ${T.accent};
      border-radius: 50%;
      animation: gw-pulse-ring 1.5s ease-out infinite;
      flex-shrink: 0;
    }
    @keyframes gw-pulse-ring {
      0% { transform: scale(1); opacity: 0.6; }
      100% { transform: scale(1.8); opacity: 0; }
    }
  `}</style>
);

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

export default function OrganogramPage() {
  const ref = useReveal();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [zoom, setZoom] = useState(false);

  return (
    <>
      <GlobalStyles />
      <main style={{ background: T.bg, minHeight: "70vh" }}>
        {/* Page Header */}
        <section style={{
          position: "relative", padding: "clamp(100px,12vw,160px) 0 clamp(48px,6vw,72px)",
          background: T.bgDeep, overflow: "hidden", borderBottom: `1px solid ${T.border}`,
        }}>
          <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 70% 50%, ${T.accentGlow} 0%, transparent 60%)` }} />
          <div style={{ position: "absolute", inset: 0, opacity: 0.2, backgroundImage: `linear-gradient(${T.border} 1px, transparent 1px), linear-gradient(90deg, ${T.border} 1px, transparent 1px)`, backgroundSize: "64px 64px" }} />
          <div className="gw-container" style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
            <div className="gw-chip" style={{ justifyContent: "center", display: "inline-flex", marginBottom: 20 }}>Organization Structure</div>
            <h1 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: "clamp(32px,5vw,60px)", lineHeight: 1.05, letterSpacing: "-0.03em", color: T.textPrimary, marginBottom: 16 }}>GPAD <span style={{ color: T.accentDim }}>Organogram</span></h1>
            <p style={{ fontSize: "clamp(14px,1.4vw,17px)", color: T.textSec, maxWidth: 520, margin: "0 auto", lineHeight: 1.7 }}>Our organizational structure reflects our commitment to specialized expertise and integrated service delivery across all divisions.</p>
          </div>
        </section>

        {/* Organogram Image Section */}
        <section style={{ padding: "clamp(48px,7vw,96px) 0" }}>
          <div className="gw-container">
            <div className="gw-reveal" ref={ref} style={{
              background: T.bgDeep, borderRadius: T.radiusLg, border: `1px solid ${T.border}`,
              boxShadow: "0 8px 32px rgba(15,42,30,0.07)", overflow: "hidden",
            }}>
              <div style={{
                padding: "16px 24px", borderBottom: `1px solid ${T.border}`,
                display: "flex", alignItems: "center", justifyContent: "space-between",
                flexWrap: "wrap", gap: 12,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#fc5c65" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ffd43b" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#40c057" }} />
                  <span style={{ marginLeft: 12, fontSize: 13, color: T.textMuted, fontFamily: T.fontDisplay }}>GPAD Organization Chart</span>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setZoom(z => !z)} style={{
                    padding: "7px 16px", background: zoom ? T.accent : T.accentSubtle,
                    color: zoom ? "#fff" : T.accentDim, border: `1px solid ${zoom ? T.accent : "rgba(31,138,76,0.2)"}`,
                    borderRadius: T.radiusSm, fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 12,
                    cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6,
                  }}>{zoom ? "🔍 Zoom: On" : "🔍 Zoom: Off"}</button>
                </div>
              </div>

              <div style={{
                overflowX: "auto", overflowY: zoom ? "auto" : "hidden",
                padding: "clamp(20px,3vw,40px)", background: "#fcfefe",
                WebkitOverflowScrolling: "touch",
              }}>
                {!imgLoaded && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 300, flexDirection: "column", gap: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", border: `3px solid ${T.border}`, borderTopColor: T.accent, animation: "gw-spin 0.8s linear infinite" }} />
                    <p style={{ fontSize: 14, color: T.textMuted }}>Loading organogram…</p>
                  </div>
                )}
                <img
                  src="https://i.ibb.co.com/ycPWFL5f/org.jpg"
                  alt="GPAD Organizational Chart"
                  onLoad={() => setImgLoaded(true)}
                  onError={(e) => {
                    // Fallback in case remote image fails
                    e.currentTarget.src = "https://i.ibb.co.com/ycPWFL5f/org.jpg";
                    setImgLoaded(true);
                  }}
                  style={{
                    display: imgLoaded ? "block" : "none",
                    width: zoom ? "auto" : "100%", minWidth: zoom ? "900px" : "unset",
                    maxWidth: "100%", height: "auto", margin: "0 auto", borderRadius: T.radius,
                    cursor: zoom ? "zoom-out" : "zoom-in", transition: "transform 0.3s ease",
                  }}
                  onClick={() => setZoom(z => !z)}
                />
              </div>

              <div style={{ padding: "16px 24px", borderTop: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                <p style={{ fontSize: 13, color: T.textMuted }}>GPAD — Organization Structure showing all 9 divisions from Board of Directors to operational levels.</p>
                <span style={{ fontSize: 12, color: T.textMuted, fontStyle: "italic" }}>{zoom ? "Click image to zoom out • Scroll to pan" : "Click image to zoom in"}</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}