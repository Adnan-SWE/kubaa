/**
 * TeamPage.jsx — GPAD Team page (vertical sidebar + default "Management Team")
 
 *
 * API endpoints:
 *   GET /api/public/team-category  → { success, data: TeamCategory[] }
 *   GET /api/public/team           → { success, data: { data: Team[] } }
 */

import { useState, useEffect, useRef } from "react";

/* ─── Design Tokens ──────────────────────────────────────────────────────────── */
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

/* ─── Global Styles ──────────────────────────────────────────────────────────── */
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
      padding: 0 clamp(16px, 5vw, 64px);
    }

    @keyframes gw-fade-up {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes gw-shimmer {
      0%   { background-position: -400px 0; }
      100% { background-position:  400px 0; }
    }
    @keyframes gw-pulse-ring {
      0%   { transform: scale(1);   opacity: 0.6; }
      100% { transform: scale(1.8); opacity: 0;   }
    }

    .gw-reveal {
      opacity: 0;
      transform: translateY(24px);
      transition: opacity 0.6s ease, transform 0.6s ease;
    }
    .gw-reveal.visible { opacity: 1; transform: translateY(0); }

    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }

    .gw-chip {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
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

    .gw-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 12px 28px;
      background: ${T.accent}; color: #fff;
      font-family: ${T.fontDisplay}; font-weight: 600; font-size: 14px;
      border: none; border-radius: ${T.radiusSm};
      cursor: pointer;
      transition: background 0.2s, transform 0.2s;
    }
    .gw-btn-primary:hover { background: ${T.accentDim}; transform: translateY(-1px); }

    .gw-card {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      overflow: hidden;
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
    }
    .gw-card:hover {
      border-color: rgba(31,138,76,0.3);
      transform: translateY(-4px);
      box-shadow: 0 16px 36px rgba(15,42,30,0.09);
    }

    .team-card-inner {
      padding: 32px 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      height: 100%;
    }

    /* ── Sidebar + Grid Layout ────────────────────────────────────────────── */
    .team-layout {
      display: grid;
      gap: clamp(28px, 4vw, 48px);
      align-items: start;
    }
    @media (min-width: 769px) {
      .team-layout {
        grid-template-columns: 280px 1fr;
      }
    }

    /* ── Sidebar (vertical tabs) ─────────────────────────────────────────── */
    .team-sidebar {
      position: sticky;
      top: 30px;
    }
    .team-sidebar h5 {
      font-family: ${T.fontDisplay};
      font-weight: 700;
      font-size: 18px;
      margin-bottom: 20px;
      color: ${T.textPrimary};
    }
    .cat-list {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .cat-btn {
      background: #00708a;
      border-radius: 10px;
      padding: 8px;
      text-align: left;
      border: none;
      cursor: pointer;
      transition: all 0.2s;
      font-family: ${T.fontDisplay};
      font-weight: 600;
      font-size: 12px;
      color: #fff;
      opacity: 0.85;
    }
    .cat-btn:hover {
      opacity: 1;
      transform: translateX(4px);
    }
    .cat-btn.active {
      font-weight: 800;
      opacity: 1;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }

    /* ─── Wrapped pill layout on mobile (max-width: 768px) ────────────────── */
    @media (max-width: 768px) {
      .team-sidebar {
        position: static;
        margin-bottom: 24px;
      }
      .team-sidebar h5 {
        font-size: 15px;
        margin-bottom: 12px;
      }
      .cat-list {
        flex-direction: row;
        flex-wrap: wrap;
        gap: 8px;
      }
      .cat-btn {
        flex: 0 0 auto;
        white-space: normal;
        word-break: break-word;
        padding: 8px 14px;
        font-size: 12px;
        text-align: center;
      }
      .cat-btn:hover {
        transform: none;
      }
    }

    /* ─── Team Grid (cards) ───────────────────────────────────────────────── */
    .team-grid {
      display: grid;
      gap: 20px;
      grid-template-columns: 1fr;
    }
    @media (min-width: 540px) {
      .team-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (min-width: 860px) {
      .team-grid { grid-template-columns: repeat(3, 1fr); gap: 24px; }
    }
    @media (min-width: 1100px) {
      .team-grid { grid-template-columns: repeat(3, 1fr); }
    }
    .team-grid > * { min-width: 0; }

    /* Card staggered animation */
    .team-card-wrap {
      animation: gw-fade-up 0.45s ease both;
    }
  `}</style>
);

/* ─── Reveal Hook (for fade‑up animations) ──────────────────────────────────── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.06 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Avatar component ───────────────────────────────────────────────────────── */
function Avatar({ member }) {
  const [imgError, setImgError] = useState(false);
  const initials = member.name
    ? member.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <div style={{
      width: 100, height: 100, borderRadius: "50%",
      overflow: "hidden", flexShrink: 0,
      border: "3px solid #fff",
      boxShadow: `0 0 0 2px rgba(31,138,76,0.22), 0 4px 16px rgba(15,42,30,0.12)`,
    }}>
      {member.image_url && !imgError ? (
        <img
          src={member.image_url}
          alt={member.name}
          onError={() => setImgError(true)}
          loading="lazy"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <div style={{
          width: "100%", height: "100%",
          background: `linear-gradient(135deg, ${T.accent} 0%, ${T.accentDim} 100%)`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 30, color: "#fff",
        }}>
          {initials}
        </div>
      )}
    </div>
  );
}

/* ─── Team Card ─────────────────────────────────────────────────────────────── */
function TeamCard({ member, index }) {
  const hasHtmlDescription = member.experience && /<[a-z][\s\S]*>/i.test(member.experience);
  
  return (
    <div
      className="gw-card team-card-wrap"
      style={{ animationDelay: `${(index % 12) * 60}ms` }}
    >
      <div className="team-card-inner">
        {/* Avatar unchanged */}
        <div style={{ position: "relative", marginBottom: 18, width: 100, height: 100 }}>
          <div style={{
            position: "absolute",
            top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: 130, height: 130,
            borderRadius: "50%",
            background: T.accentSubtle,
            pointerEvents: "none",
          }} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <Avatar member={member} />
          </div>
        </div>

        {/* Info */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
          <h3 style={{
            fontFamily: T.fontDisplay, fontWeight: 700,
            fontSize: 16, lineHeight: 1.3,
            color: T.textPrimary, marginBottom: 5,
            wordBreak: "break-word",
          }}>
            {member.name || "—"}
          </h3>

          <p style={{
            fontSize: 13, fontWeight: 600,
            color: T.accent, marginBottom: 10,
            letterSpacing: "0.2px",
          }}>
            {member.designation || ""}
          </p>

          {/* Description – now justified in all cases */}
          {member.experience && (
            <div style={{
              fontSize: 12.5,
              color: T.textSec,
              lineHeight: 1.7,
              width: "100%",
              textAlign: "justify",
              maxHeight: "9em",
              overflowY: "auto",
              paddingRight: "4px",
            }}>
              {hasHtmlDescription ? (
                <div dangerouslySetInnerHTML={{ __html: member.experience }} />
              ) : (
                <p style={{ margin: 0 }}>{member.experience}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Skeleton Cards ───────────────────────────────────────────────────────── */
function TeamSkeletons({ count = 8 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="gw-card">
      <div className="team-card-inner" style={{ gap: 12 }}>
        <div className="gw-skeleton" style={{ width: 100, height: 100, borderRadius: "50%", flexShrink: 0 }} />
        <div className="gw-skeleton" style={{ width: "65%", height: 17 }} />
        <div className="gw-skeleton" style={{ width: "45%", height: 13 }} />
        <div className="gw-skeleton" style={{ width: "85%", height: 11 }} />
        <div className="gw-skeleton" style={{ width: "75%", height: 11 }} />
      </div>
    </div>
  ));
}

/* ─── Empty State ───────────────────────────────────────────────────────────── */
function EmptyTeam({ filtered }) {
  return (
    <div style={{
      textAlign: "center", padding: "72px 24px",
      gridColumn: "1 / -1",
    }}>
      <div style={{ fontSize: 52, marginBottom: 20, lineHeight: 1 }}>👥</div>
      <h3 style={{
        fontFamily: T.fontDisplay, fontWeight: 700,
        fontSize: 20, color: T.textPrimary, marginBottom: 10,
      }}>
        {filtered ? "No Members in This Category" : "No Team Members Found"}
      </h3>
      <p style={{ fontSize: 14, color: T.textMuted, lineHeight: 1.6 }}>
        {filtered
          ? "Try selecting a different category or view all members."
          : "Team members will appear here once added."}
      </p>
    </div>
  );
}

/* ─── Error State ───────────────────────────────────────────────────────────── */
function ErrorState({ message }) {
  return (
    <div style={{ textAlign: "center", padding: "72px 24px" }}>
      <div style={{ fontSize: 44, marginBottom: 18 }}>⚠️</div>
      <h3 style={{
        fontFamily: T.fontDisplay, fontWeight: 700,
        fontSize: 20, color: T.textPrimary, marginBottom: 10,
      }}>
        Failed to Load Team
      </h3>
      <p style={{ fontSize: 14, color: T.textMuted, marginBottom: 28, lineHeight: 1.6 }}>
        {message}
      </p>
      <button onClick={() => window.location.reload()} className="gw-btn-primary">
        Try Again
      </button>
    </div>
  );
}

/* ─── Main Team Page ───────────────────────────────────────────────────────── */
export default function TeamPage() {
  const [categories, setCategories] = useState([]);
  const [members, setMembers] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const headerRef = useReveal();

  /* ── Data Fetching ─────────────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [catRes, teamRes] = await Promise.all([
          fetch("/api/public/team-category", { headers: { Accept: "application/json" } }),
          fetch("/api/public/team?per_page=200", { headers: { Accept: "application/json" } }),
        ]);

        if (!catRes.ok) throw new Error(`Categories HTTP ${catRes.status}`);
        if (!teamRes.ok) throw new Error(`Team HTTP ${teamRes.status}`);

        const catJson = await catRes.json();
        const teamJson = await teamRes.json();

        if (cancelled) return;

        // Parse categories (flat array)
        let cats = [];
        if (catJson.success) {
          const raw = catJson.data;
          cats = Array.isArray(raw) ? raw : (raw?.data ?? []);
          setCategories(cats);
        } else {
          console.warn("Category API error:", catJson.message);
        }

        // Parse team members (paginated data)
        let team = [];
        if (teamJson.success) {
          const raw = teamJson.data;
          team = Array.isArray(raw) ? raw : (raw?.data ?? []);
          setMembers(team);
        } else {
          console.warn("Team API error:", teamJson.message);
        }

        // Set default active category: "Management Team" (case-insensitive)
        if (cats.length > 0) {
          const managementCat = cats.find(c =>
            c.name && c.name.toLowerCase().includes("management")
          );
          if (managementCat) {
            setActiveCategory(String(managementCat.id));
          } else {
            setActiveCategory(String(cats[0].id));
          }
        } else {
          setActiveCategory("all");
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => { cancelled = true; };
  }, []);

  /* ── Filtering ─────────────────────────────────────────────────────────── */
  const filteredMembers =
    activeCategory === "all"
      ? members
      : members.filter(m => String(m.category_id) === String(activeCategory));

  const isFiltered = activeCategory !== "all";
  const activeCatName = categories.find(c => String(c.id) === String(activeCategory))?.name || "";

  /* ── Build category list for sidebar (always show "All Members" first) ──── */
  const sidebarTabs = [ ...categories];

  return (
    <>
      <GlobalStyles />
      <main style={{ background: T.bg, minHeight: "60vh" }}>

        {/* Main Content: Sidebar + Grid */}
        <section style={{ padding: "clamp(98px, 5vw, 60px) 0 clamp(60px, 8vw, 96px)" }}>
          <div className="gw-container">
            {error ? (
              <ErrorState message={error} />
            ) : (
              <div className="team-layout">
                {/* Sidebar / Category Tabs — always rendered to hold the grid column; no skeleton */}
                <aside className="team-sidebar">
                  <h5>GPAD Team</h5>
                  {categories.length > 0 && (
                    <div className="cat-list">
                      {sidebarTabs.map(cat => {
                        const isActive = String(activeCategory) === String(cat.id);
                        return (
                          <button
                            key={cat.id}
                            className={`cat-btn${isActive ? " active" : ""}`}
                            onClick={() => setActiveCategory(String(cat.id))}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </aside>

                {/* Team Cards Grid */}
                <div>
                  <div className="team-grid">
                    {loading ? (
                      <TeamSkeletons count={8} />
                    ) : filteredMembers.length === 0 ? (
                      <EmptyTeam filtered={isFiltered} />
                    ) : (
                      filteredMembers.map((member, i) => (
                        <TeamCard key={member.id} member={member} index={i} />
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}