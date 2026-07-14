/**
 * ProductDetails.jsx  (frontend public page — route: /products/:id)
 *
 * Single product detail page with:
 *   - Two-column layout: large image left, title + rich description right
 *   - Full HTML content rendering for description
 *   - Related products sidebar
 *   - Skeleton pre-loader
 *   - Back navigation and breadcrumb
 *
 * Updated: All emoji icons replaced with SVG icons (stroke width 1.5).
 */

import { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";

/* ─── API base ─────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design tokens ─────────────────────────────────────────────────────── */
const T = {
  bg:           "#f6f9f7",
  surface:      "#ffffff",
  surfaceHigh:  "#eef4f0",
  border:       "rgba(15,42,30,0.08)",
  borderMid:    "rgba(15,42,30,0.14)",
  accent:       "#1f8a4c",
  accentDim:    "#176b3a",
  accentSubtle: "rgba(31,138,76,0.07)",
  textPrimary:  "#0f1f17",
  textSec:      "#475a52",
  textMuted:    "#7a8a82",
  font:         "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─── SVG Icons (stroke width 1.5, matching Projects page) ──────────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  box: (
    <IconContext>
      <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 8h18M12 8v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  calendar: (
    <IconContext>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  building: (
    <IconContext>
      <rect x="4" y="4" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 8h8M8 12h4M8 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="14" y="12" width="2" height="6" fill="currentColor" opacity="0.4"/>
    </IconContext>
  ),
  emptyBox: (
    <IconContext size={64}>
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M3 9h18M12 5v16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  alert: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12" cy="16" r="1" fill="currentColor"/>
    </IconContext>
  ),
  relatedIcon: (
    <IconContext>
      <rect x="2" y="2" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <rect x="14" y="2" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <rect x="2" y="14" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <rect x="14" y="14" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
};

/* ─── Helpers ───────────────────────────────────────────────────────────── */
function formatDate(str) {
  if (!str) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(str));
  } catch { return str; }
}

function stripHtml(html, max = 90) {
  if (!html) return "";
  const d = document.createElement("div");
  d.innerHTML = html;
  const t = (d.textContent || d.innerText || "").trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

/* ─── Styles ────────────────────────────────────────────────────────────── */
const PageStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');
    *, *::before, *::after { box-sizing: border-box; }
    html { overflow-x: hidden; scroll-behavior: smooth; }
    body { overflow-x: hidden; }
    img  { max-width: 100%; display: block; }
    a    { text-decoration: none; color: inherit; }

    .pd-container {
      width: 100%; max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }

    @keyframes pd-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position: 400px 0; }
    }
    @keyframes pd-fade-up {
      from { opacity: 0; transform: translateY(14px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .pd-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: pd-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    /* Breadcrumb bar */
    .pd-topbar {
      background: ${T.surfaceHigh};
      border-bottom: 1px solid ${T.border};
      padding: 14px 0;
    }
    .pd-topbar-inner {
      display: flex; align-items: center;
      justify-content: space-between;
      flex-wrap: wrap; gap: 12px;
    }
    .pd-breadcrumb {
      display: flex; align-items: center; gap: 8px;
      font-family: ${T.font}; font-size: 13px;
      color: ${T.textMuted}; flex-wrap: wrap;
    }
    .pd-breadcrumb a { color: ${T.accent}; }
    .pd-breadcrumb a:hover { color: ${T.accentDim}; text-decoration: underline; }
    .pd-breadcrumb-sep { opacity: .5; }

    /* Back button */
    .pd-back-btn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 9px 18px;
      background: ${T.surface}; border: 1px solid ${T.borderMid};
      color: ${T.textSec}; font-family: ${T.font};
      font-weight: 600; font-size: 13px;
      border-radius: ${T.radiusSm}; cursor: pointer;
      transition: all .2s ease; min-height: 38px;
    }
    .pd-back-btn:hover {
      background: ${T.surfaceHigh};
      border-color: ${T.accent}; color: ${T.accentDim};
      transform: translateX(-2px);
    }

    /* Two-column product layout */
    .pd-main-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(28px, 4vw, 64px);
      align-items: start;
    }
    @media (max-width: 768px) {
      .pd-main-layout { grid-template-columns: 1fr; }
    }

    /* Image column */
    .pd-image-wrap {
      border-radius: ${T.radiusLg};
      overflow: hidden;
      background: linear-gradient(135deg, ${T.accentSubtle}, ${T.surfaceHigh});
      border: 1px solid ${T.border};
      aspect-ratio: 4/3;
    }
    .pd-image-wrap img {
      width: 100%; height: 100%;
      object-fit: cover; display: block;
    }
    .pd-image-placeholder {
      width: 100%; height: 100%;
      display: flex; align-items: center; justify-content: center;
      color: rgba(31,138,76,.2);
    }

    /* Content column */
    .pd-content-col { animation: pd-fade-up .45s ease both; }

    .pd-product-tag {
      display: inline-block;
      padding: 4px 14px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.font}; font-size: 10px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase;
      border-radius: 4px; margin-bottom: 16px;
    }

    .pd-product-title {
      font-family: ${T.font}; font-weight: 800;
      font-size: clamp(20px, 2.8vw, 30px);
      color: ${T.textPrimary};
      line-height: 1.3; margin: 0 0 20px;
    }

    .pd-meta-row {
      display: flex; align-items: center; flex-wrap: wrap;
      gap: 16px;
      padding: 14px 0;
      border-top: 1px solid ${T.border};
      border-bottom: 1px solid ${T.border};
      margin-bottom: 28px;
    }
    .pd-meta-item {
      display: flex; align-items: center; gap: 6px;
      font-family: ${T.font}; font-size: 13px; color: ${T.textMuted};
    }

    /* Rich content body */
    .pd-body {
      font-family: ${T.font};
      font-size: clamp(14px, 1.4vw, 16px);
      color: ${T.textSec};
      line-height: 1.85;
      word-break: break-word;
      animation: pd-fade-up .5s ease both;
    }
    .pd-body p { margin-bottom: 1.3em; }
    .pd-body h1, .pd-body h2, .pd-body h3, .pd-body h4 {
      font-family: ${T.font}; font-weight: 700;
      color: ${T.textPrimary};
      margin: 1.5em 0 .6em; line-height: 1.35;
    }
    .pd-body h2 { font-size: clamp(17px, 1.8vw, 20px); }
    .pd-body h3 { font-size: clamp(15px, 1.5vw, 18px); }
    .pd-body ul, .pd-body ol { padding-left: 1.6em; margin-bottom: 1.3em; }
    .pd-body li { margin-bottom: .45em; }
    .pd-body blockquote {
      margin: 1.6em 0; padding: 14px 18px 14px 22px;
      border-left: 4px solid ${T.accent};
      background: ${T.accentSubtle};
      border-radius: 0 ${T.radiusSm} ${T.radiusSm} 0;
      font-style: italic; color: ${T.textPrimary};
    }
    .pd-body img { max-width: 100%; border-radius: ${T.radius}; margin: 1.2em 0; }
    .pd-body a { color: ${T.accent}; text-decoration: underline; text-underline-offset: 3px; }
    .pd-body a:hover { color: ${T.accentDim}; }
    .pd-body table {
      width: 100%; border-collapse: collapse;
      margin: 1.3em 0; font-size: 14px;
    }
    .pd-body th, .pd-body td {
      padding: 9px 13px; border: 1px solid ${T.borderMid}; text-align: left;
    }
    .pd-body th { background: ${T.surfaceHigh}; font-weight: 700; color: ${T.textPrimary}; }

    /* Sidebar */
    .pd-sidebar-layout {
      display: grid;
      grid-template-columns: 1fr 300px;
      gap: clamp(32px, 4vw, 56px);
      align-items: start;
    }
    @media (max-width: 900px) {
      .pd-sidebar-layout { grid-template-columns: 1fr; }
    }
    .pd-sidebar {
      position: sticky; top: 100px;
    }
    .pd-sidebar-box {
      background: ${T.surface};
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      padding: clamp(18px, 2.5vw, 26px);
    }
    .pd-sidebar-title {
      font-family: ${T.font}; font-weight: 800;
      font-size: 15px; color: ${T.textPrimary};
      margin: 0 0 18px;
      padding-bottom: 12px;
      border-bottom: 2px solid ${T.accent};
      display: flex; align-items: center; gap: 8px;
    }

    /* Related product item */
    .pd-related-item {
      display: flex; gap: 12px;
      padding: 12px 0;
      border-bottom: 1px solid ${T.border};
      text-decoration: none; color: inherit;
      transition: opacity .2s;
    }
    .pd-related-item:last-child { border-bottom: none; padding-bottom: 0; }
    .pd-related-item:hover { opacity: .74; }
    .pd-related-img {
      width: 64px; height: 56px;
      object-fit: cover;
      border-radius: ${T.radiusSm};
      flex-shrink: 0;
    }
    .pd-related-title {
      font-family: ${T.font}; font-weight: 600;
      font-size: 12px; color: ${T.textPrimary};
      line-height: 1.45;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .pd-related-sub {
      font-family: ${T.font}; font-size: 11px;
      color: ${T.textMuted}; margin-top: 4px;
    }

    /* Buttons */
    .gp-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 12px 28px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.font}; font-weight: 600; font-size: 14px;
      border-radius: ${T.radiusSm};
      border: none; cursor: pointer; min-height: 44px;
      box-shadow: 0 2px 6px rgba(31,138,76,.18);
      transition: all .2s ease; text-decoration: none;
    }
    .gp-btn-primary:hover {
      background: ${T.accentDim}; transform: translateY(-1px);
      box-shadow: 0 6px 14px rgba(31,138,76,.26);
    }
  `}</style>
);

/* ─── Skeleton ──────────────────────────────────────────────────────────── */
function DetailSkeleton() {
  return (
    <div style={{ padding: "clamp(32px,5vw,56px) 0" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "clamp(28px,4vw,64px)",
        }}
        className="pd-main-skeleton-grid"
      >
        <div className="pd-skeleton" style={{ width: "100%", aspectRatio: "4/3", borderRadius: T.radiusLg }} />
        <div>
          <div className="pd-skeleton" style={{ width: 100, height: 22, marginBottom: 18 }} />
          <div className="pd-skeleton" style={{ width: "85%", height: 34, marginBottom: 12 }} />
          <div className="pd-skeleton" style={{ width: "55%", height: 34, marginBottom: 28 }} />
          <div className="pd-skeleton" style={{ width: "100%", height: 1, marginBottom: 28 }} />
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="pd-skeleton" style={{ width: `${70 + (i % 4) * 8}%`, height: 14, marginBottom: 10 }} />
          ))}
        </div>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .pd-main-skeleton-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

/* ─── Related item ──────────────────────────────────────────────────────── */
function RelatedItem({ item }) {
  return (
    <Link to={`/products/${item.id}`} className="pd-related-item">
      {item.image_url ? (
        <img className="pd-related-img" src={item.image_url} alt={item.title ?? ""} />
      ) : (
        <div className="pd-related-img" style={{ background: T.accentSubtle, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: T.accentDim }}>
          {Icons.box}
        </div>
      )}
      <div>
        <div className="pd-related-title">{item.name ?? "Untitled"}</div>
        <div className="pd-related-sub">{stripHtml(item.description, 50)}</div>
      </div>
    </Link>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function ProductDetails() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      /* Single product */
      const res = await fetch(`${API_BASE}/public/products/${id}`, {
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) { setError("not_found"); setLoading(false); return; }
      if (!res.ok)             throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setProduct(data);

      /* Related products — latest 5, exclude current */
      const relRes = await fetch(`${API_BASE}/public/products?per_page=5&sort_order=desc`, {
        headers: { Accept: "application/json" },
      });
      if (relRes.ok) {
        const relJson = await relRes.json();
        const items   = Array.isArray(relJson) ? relJson : (relJson.data ?? []);
        setRelated(items.filter(p => String(p.id) !== String(id)).slice(0, 4));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    load();
  }, [load]);

  /* ── Not found ── */
  if (!loading && error === "not_found") {
    return (
      <>
        <PageStyles />
        <div className="pd-container" style={{ textAlign: "center", padding: "clamp(60px,10vw,120px) 16px" }}>
          <div style={{ fontSize: 64, marginBottom: 20, display: "inline-flex", color: T.textMuted }}>{Icons.emptyBox}</div>
          <h2 style={{ fontFamily: T.font, fontWeight: 800, fontSize: 26, color: T.textPrimary, marginBottom: 12 }}>
            Product not found
          </h2>
          <p style={{ fontFamily: T.font, fontSize: 15, color: T.textSec, marginBottom: 28 }}>
            This product may have been removed or the link is incorrect.
          </p>
          <Link to="/products" className="gp-btn-primary">← Back to Products</Link>
        </div>
      </>
    );
  }

  /* ── Error ── */
  if (!loading && error && error !== "not_found") {
    return (
      <>
        <PageStyles />
        <div className="pd-container" style={{ textAlign: "center", padding: "clamp(60px,10vw,120px) 16px" }}>
          <div style={{ fontSize: 48, marginBottom: 16, display: "inline-flex", color: "#dc2626" }}>{Icons.alert}</div>
          <h2 style={{ fontFamily: T.font, fontWeight: 700, fontSize: 22, color: T.textPrimary, marginBottom: 12 }}>
            Failed to load product
          </h2>
          <p style={{ fontFamily: T.font, fontSize: 14, color: T.textMuted, marginBottom: 8 }}>
            Make sure{" "}
            <code style={{ background: T.surfaceHigh, padding: "2px 6px", borderRadius: 4 }}>
              GET /api/public/products/{"{id}"}
            </code>{" "}
            is registered in{" "}
            <code style={{ background: T.surfaceHigh, padding: "2px 6px", borderRadius: 4 }}>api.php</code>.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 24 }}>
            <button className="gp-btn-primary" onClick={load}>Retry</button>
            <Link to="/products" className="pd-back-btn">← Back to Products</Link>
          </div>
        </div>
      </>
    );
  }

  const title       = product?.title ?? "";
  const description = product?.description ?? "";
  const imageUrl    = product?.image_url ?? null;
  const date        = formatDate(product?.created_at);

  return (
    <>
      <PageStyles />

      {/* ── Top bar: breadcrumb + back ── */}
      <div className="pd-topbar">
        <div className="pd-container">
          <div className="pd-topbar-inner">
            <nav className="pd-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span className="pd-breadcrumb-sep">›</span>
              <Link to="/products">Products</Link>
              <span className="pd-breadcrumb-sep">›</span>
              <span style={{ color: T.textMuted, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {loading ? "Loading…" : title}
              </span>
            </nav>
            <Link to="/products" className="pd-back-btn">← All Products</Link>
          </div>
        </div>
      </div>

      {/* ── Main detail section ── */}
      <section style={{ background: T.bg, padding: "clamp(32px, 5vw, 56px) 0 clamp(48px, 7vw, 80px)" }}>
        <div className="pd-container">

          {loading ? (
            <DetailSkeleton />
          ) : (

            <div className="pd-sidebar-layout">

              {/* ── Left + right product area ── */}
              <div>
                <div className="pd-main-layout">

                  {/* Left — Image */}
                  <div>
                    <div className="pd-image-wrap">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={title}
                          onError={e => { e.currentTarget.style.display = "none"; }}
                        />
                      ) : (
                        <div className="pd-image-placeholder" style={{ fontSize: 80, color: T.accentDim }}>
                          {Icons.box}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right — Content */}
                  <div className="pd-content-col">
                    <div className="pd-product-tag">Product Details</div>
                    <h1 className="pd-product-title">{title}</h1>

                    <div className="pd-meta-row">
                      {date && (
                        <div className="pd-meta-item">
                          <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.calendar}</span>
                          <span>{date}</span>
                        </div>
                      )}
                      <div className="pd-meta-item">
                        <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.building}</span>
                        <span>GPAD</span>
                      </div>
                    </div>

                    {description ? (
                      <div
                        className="pd-body"
                        dangerouslySetInnerHTML={{ __html: description }}
                      />
                    ) : (
                      <p style={{ fontFamily: T.font, color: T.textMuted, fontStyle: "italic", fontSize: 14 }}>
                        No description available for this product.
                      </p>
                    )}

                    <div style={{ marginTop: 36, paddingTop: 20, borderTop: `1px solid ${T.border}` }}>
                      <Link to="/products" className="pd-back-btn">← Back to Products</Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Sidebar: Related Products ── */}
              <aside className="pd-sidebar">
                <div className="pd-sidebar-box">
                  <h3 className="pd-sidebar-title">
                    <span style={{ display: "inline-flex", color: T.accentDim }}>{Icons.relatedIcon}</span>
                    Related Products
                  </h3>

                  {related.length > 0 ? (
                    related.map(item => <RelatedItem key={item.id} item={item} />)
                  ) : (
                    <p style={{ fontFamily: T.font, fontSize: 13, color: T.textMuted }}>
                      No related products found.
                    </p>
                  )}

                  <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${T.border}` }}>
                    <Link
                      to="/products"
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        padding: "10px",
                        background: T.accentSubtle,
                        border: `1px solid rgba(31,138,76,.18)`,
                        borderRadius: T.radiusSm,
                        fontFamily: T.font, fontSize: 13, fontWeight: 600,
                        color: T.accentDim, transition: "all .2s",
                      }}
                    >
                      View All Products →
                    </Link>
                  </div>
                </div>
              </aside>

            </div>
          )}
        </div>
      </section>
    </>
  );
}