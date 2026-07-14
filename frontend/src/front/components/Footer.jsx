/* ══════════════════════════════════════════════════════════════════════════
   KUBAA — Footer
   All emoji icons replaced with SVG icons (stroke width 1.5).
   All class names prefixed with "kubaa-" for consistency.
═══════════════════════════════════════════════════════════════════════════ */

import { Link } from "react-router-dom";
import logo from "../../assets/images/logo.png"; 
import ssl from "../../assets/images/ssl.png"; 

/* ─── SVG Icons (stroke width 1.5) ──────────────────────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: "block" }}
  >
    {children}
  </svg>
);

const Icons = {
  location: (
    <IconContext size={16}>
      <path
        d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" />
    </IconContext>
  ),
  phone: (
    <IconContext size={16}>
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
    </IconContext>
  ),
  email: (
    <IconContext size={16}>
      <path
        d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="1.5" fill="none" />
    </IconContext>
  ),
  mapPlaceholder: (
    <IconContext size={32}>
      <path
        d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <path d="M12 21v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </IconContext>
  ),
};

/* ── Explicit color tokens ──────────────────────────────────────── */
const C = {
  bg: "#1a2a3a", // deep navy
  ribbonDeep: "#0a3b5c",
  ribbonMid: "#1f6390",
  accentLight: "#fbbf24", // warm amber for highlights
  font: "'Ubuntu Sans', sans-serif",
};

const QUICK_LINKS = [
  { label: "Membership", href: "/membership" },
  { label: "Events", href: "/events" },
  { label: "Donate", href: "/donations" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
];

const OFFICES = [
  "Khulna University, Biotechnology & Genetic Engineering Discipline, Khulna-9208, Bangladesh",
];

export function Footer() {
  return (
    <footer style={S.footer}>
      {/* Main body */}
      <div style={S.body}>
        <div className="container">
          <div style={S.grid} className="kubaa-footer-cols">
            {/* Column 1: Contact */}
            <div>
              <h5 style={S.colTitle}>Contact Us</h5>
              {OFFICES.map((addr, i) => (
                <div key={i} style={S.contactRow}>
                  <span style={S.icon} aria-hidden>
                    {Icons.location}
                  </span>
                  <p style={S.contactText}>{addr}</p>
                </div>
              ))}
              <div style={S.contactRow}>
                <span style={S.icon} aria-hidden>
                  {Icons.phone}
                </span>
                <div>
                  <a href="tel:+8801819231824" style={S.contactLink} className="kubaa-foot-link">
                    +880 18 1923 1824
                  </a>
                </div>
              </div>
              <div style={S.contactRow}>
                <span style={S.icon} aria-hidden>
                  {Icons.email}
                </span>
                <a href="mailto:info@kubaa.org" style={S.contactLink} className="kubaa-foot-link">
                  info@kubaa.org
                </a>
              </div>
            </div>

            {/* Column 2: About KUBAA */}
            <div>
              <h5 style={S.colTitle}>About KUBAA</h5>
              <p style={S.aboutText}>
                Khulna University Biotechnology &amp; Genetic Engineering Alumni
                Association (KUBAA) is a community of alumni dedicated to
                fostering professional growth, academic excellence, and social
                responsibility.
              </p>
              <Link to="/about" style={S.learnMore} className="kubaa-foot-cta">
                Learn More →
              </Link>
            </div>

            {/* Column 3: Quick Links */}
            <div>
              <h5 style={S.colTitle}>Quick Links</h5>
              <ul style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                {QUICK_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link to={link.href} style={S.quickLink} className="kubaa-quick-link">
                      <span>›</span> {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Social + map placeholder */}
            <div>
              <h5 style={S.colTitle}>Follow Us</h5>
              <div style={S.socialGrid}>
                <a
                  href="https://www.facebook.com/kubaa.org"
                  target="_blank"
                  rel="noreferrer"
                  style={S.socialBtn}
                  className="kubaa-social-card kubaa-social-fb"
                >
                  <span style={S.socialIcon}>f</span>
                  <span style={S.socialLabel}>Facebook</span>
                </a>
              </div>

              <div style={S.mapPlaceholder}>
                <span style={{ fontSize: "22px", display: "inline-flex", color: "#fbbf24" }}>
                  {Icons.mapPlaceholder}
                </span>
                <p
                  style={{
                    fontSize: "12px",
                    marginTop: "6px",
                    color: "rgba(255,255,255,0.65)",
                    letterSpacing: ".3px",
                  }}
                >
                  Khulna University Campus
                </p>
              </div>
              <Link to="/" style={{ display: "inline-flex" }}>
                <img
                  src={ssl}
                  alt="SSL"
                  style={{ height: "50px" }}
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div style={S.copyright}>
        <div className="container">
          <div style={S.copyrightInner} className="kubaa-copyright-inner">
            <Link to="/" style={{ display: "inline-flex" }}>
              <img
                src={logo}
                alt="KUBAA"
                style={{ height: "26px", opacity: 0.6 }}
              />
            </Link>
            <p style={S.copyrightText}>
              © {new Date().getFullYear()} KUBAA — Khulna University Biotechnology &amp; Genetic
              Engineering Alumni Association. All rights reserved.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .kubaa-footer-cols {
          display: grid;
          grid-template-columns: 1.2fr 1.1fr 0.8fr 1fr;
          gap: clamp(28px, 4vw, 56px);
        }
        @media (max-width: 1100px) {
          .kubaa-footer-cols {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: clamp(24px, 4vw, 40px);
          }
        }
        @media (max-width: 560px) {
          .kubaa-footer-cols {
            grid-template-columns: 1fr !important;
            gap: clamp(28px, 6vw, 36px);
          }
        }
        @media (max-width: 640px) {
          .kubaa-ribbon-inner {
            flex-direction: column !important;
            align-items: flex-start !important;
          }
          .kubaa-ribbon-btn {
            align-self: flex-start;
            width: auto !important;
          }
        }
        @media (max-width: 480px) {
          .kubaa-copyright-inner {
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
            gap: 10px !important;
          }
        }
        .kubaa-foot-link:hover,
        .kubaa-quick-link:hover {
          color: #ffffff !important;
        }
        .kubaa-foot-cta:hover {
          opacity: 0.85;
        }
        .kubaa-social-card {
          transition: all 0.2s ease;
        }
        .kubaa-social-fb:hover {
          background: #1877f2 !important;
          border-color: #1877f2 !important;
          transform: translateY(-2px);
        }
        li {
          list-style: none;
        }
      `}</style>
    </footer>
  );
}

const S = {
  footer: {
    background: C.bg,
    color: "rgba(255,255,255,0.82)",
    fontFamily: C.font,
  },
  body: { padding: "clamp(36px, 5.2vw, 60px) 0 clamp(28px, 3.8vw, 42px)" },
  grid: {},
  colTitle: {
    fontFamily: C.font,
    fontWeight: 700,
    fontSize: "13px",
    color: "#ffffff",
    letterSpacing: "1.6px",
    textTransform: "uppercase",
    marginBottom: "16px",
    paddingBottom: "10px",
    borderBottom: "1px solid rgba(255,255,255,.15)",
    position: "relative",
  },
  contactRow: { display: "flex", gap: "12px", marginBottom: "10px", alignItems: "flex-start" },
  icon: {
    fontSize: "14px",
    marginTop: "3px",
    flexShrink: 0,
    opacity: 0.8,
    display: "inline-flex",
    alignItems: "center",
  },
  contactText: {
    fontSize: "clamp(13px, 1.2vw, 14px)",
    lineHeight: 1.65,
    color: "rgba(255,255,255,0.85)",
  },
  contactLink: {
    fontSize: "clamp(13px, 1.2vw, 14px)",
    color: "rgba(255,255,255,0.85)",
    transition: "color .2s",
    display: "inline-block",
    textDecoration: "none",
    minHeight: "24px",
    lineHeight: "1.6",
  },
  aboutText: {
    fontSize: "clamp(13px, 1.3vw, 14.5px)",
    lineHeight: 1.75,
    color: "rgba(255,255,255,0.82)",
    marginBottom: "16px",
  },
  learnMore: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "13px",
    fontFamily: C.font,
    fontWeight: 700,
    color: C.accentLight,
    letterSpacing: ".5px",
    textTransform: "uppercase",
    transition: "all .2s",
    textDecoration: "none",
    minHeight: "44px",
  },
  quickLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "clamp(13px, 1.3vw, 14.5px)",
    color: "rgba(255,255,255,0.82)",
    transition: "color .2s",
    textDecoration: "none",
    minHeight: "36px",
  },
  socialGrid: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" },
  socialBtn: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "11px 16px",
    borderRadius: "10px",
    border: "1px solid rgba(255,255,255,.2)",
    background: "rgba(255,255,255,.08)",
    color: "#fff",
    fontSize: "14px",
    cursor: "pointer",
    textDecoration: "none",
    minHeight: "44px",
  },
  socialIcon: {
    fontWeight: 700,
    fontSize: "14px",
    width: "24px",
    height: "24px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "6px",
    background: "rgba(255,255,255,.15)",
    flexShrink: 0,
  },
  socialLabel: {
    fontSize: "13.5px",
    fontFamily: C.font,
    fontWeight: 600,
    color: "rgba(255,255,255,0.9)",
  },
  mapPlaceholder: {
    background: "rgba(255,255,255,.07)",
    borderRadius: "12px",
    padding: "clamp(12px, 1.8vw, 18px)",
    textAlign: "center",
    border: "1px dashed rgba(255,255,255,.25)",
  },
  copyright: {
    padding: "clamp(12px, 1.8vw, 16px) 0",
    borderTop: "1px solid rgba(255,255,255,.1)",
  },
  copyrightInner: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
    flexWrap: "wrap",
  },
  copyrightText: {
    fontSize: "clamp(11px, 1.1vw, 13px)",
    color: "rgba(255,255,255,0.6)",
    letterSpacing: ".2px",
  },
};