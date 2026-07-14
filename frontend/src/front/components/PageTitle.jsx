import { useRef, useEffect } from "react";

const T = {
  bg: "#f8fafc",
  border: "rgba(0,0,0,0.08)",
  textPrimary: "#1e293b",
  textSec: "#475569",
  textMuted: "#94a3b8",
  font: "'Ubuntu Sans', sans-serif",
  accent: "#f39c12",
  green: "#27ae60",
  blue: "#3498db",
  slate: "#64748b",
};

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("og-vis"); },
      { threshold: 0.04 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

export default function PageTitle({ title, highlight, subtitle, rightContent }) {
  const ref = useReveal();
  return (
    <div ref={ref} className="og-fade" style={{
      borderBottom: `1px solid ${T.border}`,
      padding: "18px 0 14px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 10,
    }}>
      <div>
        <h1 style={{
          fontFamily: T.font,
          fontWeight: 800,
          fontSize: "clamp(32px, 4.5vw, 54px)",
          lineHeight: 1.08,
          letterSpacing: "-0.025em",
          color: T.textPrimary,
          margin: 0,
        }}>
          {title}{" "}
          {highlight && (
            <span style={{
              background: "linear-gradient(135deg, #f39c12, #27ae60)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>
              {highlight}
            </span>
          )}
        </h1>
        {subtitle && (
          <p style={{
            fontFamily: T.font,
            fontSize: 12.5,
            color: T.textMuted,
            marginTop: 4,
          }}>
            {subtitle}
          </p>
        )}
      </div>
      {/* {rightContent && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {rightContent}
        </div>
      )} */}
    </div>
  );
}