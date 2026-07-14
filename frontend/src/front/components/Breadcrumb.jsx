import { Link } from "react-router-dom";

const T = {
  font: "'Ubuntu Sans', sans-serif",
  textSec: "#475569",
  textMuted: "#94a3b8",
  border: "rgba(0,0,0,0.08)",
  bg: "#f8fafc",
  accent: "#f39c12",
};

export default function Breadcrumb({ items }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 8px", alignItems: "center" }}>
      {items.map((item, index) => (
        <span key={index} style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {index > 0 && (
            <span style={{ color: T.textMuted, margin: "0 2px", fontSize: 14 }}>›</span>
          )}
          {item.to ? (
            <Link
              to={item.to}
              style={{
                fontFamily: T.font,
                fontSize: 11,
                fontWeight: 600,
                color: T.accent,
                textDecoration: "none",
                padding: "2px 8px",
                borderRadius: 20,
                background: T.bg,
                border: `1px solid ${T.border}`,
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = T.border)}
              onMouseLeave={(e) => (e.currentTarget.style.background = T.bg)}
            >
              {item.label}
            </Link>
          ) : (
            <span
              style={{
                fontFamily: T.font,
                fontSize: 11,
                fontWeight: 700,
                color: T.textSec,
                padding: "2px 8px",
                borderRadius: 20,
                background: T.bg,
                border: `1px solid ${T.border}`,
              }}
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}