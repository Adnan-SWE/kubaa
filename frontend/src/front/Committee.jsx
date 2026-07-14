/**
 * Committee.jsx — Public: Executive Committee Organogram
 *
 * Replaced data source:
 *   OLD: /api/public/team
 *   NEW: /api/public/committee-sessions/active  (active session members)
 *        /api/public/committee-sessions          (all sessions for switcher)
 *
 * All UI — organogram layout, SVG connectors, avatars, animations —
 * is preserved exactly. Only the data layer and session-switcher are new.
 */

import { useEffect, useRef, useState, useCallback, useLayoutEffect } from "react";

// ─── Design Tokens ──────────────────────────────────────────────────────────
const T = {
  bg:          "#f8fafc",
  bgDeep:      "#ffffff",
  border:      "rgba(0,0,0,0.08)",

  accent:      "#f39c12",
  accentDim:   "#d68910",

  green:       "#27ae60",
  blue:        "#3498db",
  purple:      "#8e44ad",
  slate:       "#64748b",

  textPrimary: "#1e293b",
  textSec:     "#475569",
  textMuted:   "#94a3b8",

  font:        "'Ubuntu Sans', sans-serif",
};

// ─── API ────────────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Tier helpers ────────────────────────────────────────────────────────────
function getTier(designation = "") {
  const d = designation.toLowerCase().trim();
  if (d === "president")                                  return "president";
  if (d === "vice president")                             return "vp";
  if (d === "general secretary")                          return "gs";
  if (d === "joint secretary")                            return "joint";
  if (d === "treasurer")                                  return "treasurer";
  if (d.includes("organizing secretary"))                 return "org";
  if (d.includes("publication") || d.includes("pr sec")) return "pub";
  if (d.includes("office secretary"))                     return "office";
  return "executive";
}

const TIER_COLOR = {
  president: T.accent,
  vp:        T.green,
  gs:        T.green,
  joint:     T.blue,
  treasurer: T.blue,
  org:       T.purple,
  pub:       T.purple,
  office:    T.purple,
  executive: T.slate,
};

// ─── Normalise API member shape ───────────────────────────────────────────────
// Committee API uses member_name / photo_url / display_order
// We normalise to { id, name, designation, image_url, order } for the organogram
function normalise(m) {
  return {
    id:          m.id,
    name:        m.member_name ?? m.name ?? "",
    designation: m.designation ?? "",
    image_url:   m.photo_url   ?? m.image_url ?? null,
    order:       m.display_order ?? m.order ?? 999,
  };
}

// ─── Data fetch hook ─────────────────────────────────────────────────────────
function useCommitteeData() {
  const [members, setMembers]     = useState([]);
  const [sessions, setSessions]   = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [switching, setSwitching] = useState(false);

  // Load all sessions for the session switcher
  const loadSessions = useCallback(async () => {
    try {
      const res  = await fetch(`${API_BASE}/public/committee-sessions`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return;
      const json = await res.json();
      setSessions(Array.isArray(json.data) ? json.data : []);
    } catch {
      // Silent — switcher just won't show
    }
  }, []);

  // Load members for a specific session (or active session if null)
  const loadMembers = useCallback(async (sessionId = null) => {
    sessionId ? setSwitching(true) : setLoading(true);
    try {
      let url;
      if (sessionId) {
        url = `${API_BASE}/public/committee-sessions/${sessionId}/members`;
      } else {
        // Load from active session endpoint (returns session + published members)
        const res  = await fetch(`${API_BASE}/public/committee-sessions/active`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const sess = json.data;
        if (!sess) { setMembers([]); return; }
        setActiveSession(sess);
        const raw = sess.published_members ?? sess.members ?? [];
        setMembers(raw.map(normalise));
        return;
      }

      const res  = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const raw  = Array.isArray(json.data) ? json.data : (json.data ?? []);
      setMembers(raw.map(normalise));
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
      setSwitching(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
    loadMembers(null);
  }, [loadSessions, loadMembers]);

  const switchSession = useCallback((id) => {
    const found = sessions.find(s => s.id === id);
    if (found) setActiveSession(found);
    loadMembers(id);
  }, [sessions, loadMembers]);

  return { members, sessions, activeSession, loading, switching, switchSession };
}

// ─── Reveal hook ─────────────────────────────────────────────────────────────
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

// ─── Default avatar ───────────────────────────────────────────────────────────
// Fallback glyph when no photo / photo fails to load: a generic filled
// person bust on a fixed 24×24 viewBox. Scaling is purely via width/height
// (a constant fraction of the avatar's own size), so the head and shoulders
// stay correctly proportioned at every avatarSize used across the org tiers
// (44–62px) — unlike the old version, which derived the head radius from
// outer pixel size while plugging it into the unrelated 40×40 viewBox,
// causing the head and shoulders to overlap/clip at most sizes.
function Avatar({ src, name, size, color }) {
  const [err, setErr] = useState(false);
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", overflow: "hidden", flexShrink: 0,
      background: `linear-gradient(135deg, ${color}18, ${color}2e)`,
      border: `2px solid ${color}40`,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      {src && !err
        ? <img src={src} alt={name} onError={() => setErr(true)}
            style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}/>
        : (
          <svg
            width={size * 0.62} height={size * 0.62}
            viewBox="0 0 24 24"
            style={{ display:"block" }}
            aria-hidden="true"
          >
            <circle cx="12" cy="8.2" r="4" fill={color}/>
            <path
              d="M12 13.2c-4.7 0-8.6 3.36-9.4 7.8a1 1 0 0 0 .98 1h16.84a1 1 0 0 0 .98-1c-.8-4.44-4.7-7.8-9.4-7.8z"
              fill={color}
            />
          </svg>
        )
      }
    </div>
  );
}

// ─── Organogram Node ─────────────────────────────────────────────────────────
function OrgNode({ member, avatarSize = 52, namePx = 11.5, desPx = 9.5, nodeRef }) {
  const tier  = getTier(member.designation);
  const color = TIER_COLOR[tier] ?? T.slate;

  return (
    <div
      ref={nodeRef}
      className="og-node"
      style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:5, padding:"6px 4px" }}
    >
      <Avatar src={member.image_url} name={member.name} size={avatarSize} color={color}/>
      <div style={{ textAlign:"center", maxWidth: avatarSize + 40 }}>
        <div style={{
          fontFamily:T.font, fontWeight:700, fontSize:namePx,
          color:T.textPrimary, lineHeight:1.3, marginBottom:3,
        }}>
          {member.name}
        </div>
        <span style={{
          display:"inline-block",
          padding:"1px 7px", borderRadius:20,
          background:`${color}15`, border:`1px solid ${color}35`,
          fontFamily:T.font, fontSize:desPx, fontWeight:700,
          color, letterSpacing:"0.2px", lineHeight:1.5,
        }}>
          {member.designation}
        </span>
      </div>
    </div>
  );
}

// ─── Level header badge ──────────────────────────────────────────────────────
function LevelBadge({ label, color }) {
  return (
    <div style={{
      display:"inline-flex", alignItems:"center", gap:6,
      padding:"3px 10px 3px 6px", borderRadius:20,
      background:`${color}10`, border:`1px solid ${color}25`,
      marginBottom:10,
    }}>
      <span style={{ width:6, height:6, borderRadius:"50%", background:color, flexShrink:0, display:"inline-block" }}/>
      <span style={{ fontFamily:T.font, fontSize:9.5, fontWeight:800, letterSpacing:"1px", textTransform:"uppercase", color }}>
        {label}
      </span>
    </div>
  );
}

// ─── Skeleton node ────────────────────────────────────────────────────────────
function SkeletonOrgNode({ size = 52 }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:5 }}>
      <div className="og-skel" style={{ width:size, height:size, borderRadius:"50%" }}/>
      <div className="og-skel" style={{ height:10, width:size + 24, borderRadius:5 }}/>
      <div className="og-skel" style={{ height:9,  width:size + 8,  borderRadius:10 }}/>
    </div>
  );
}

// ─── SVG connector ────────────────────────────────────────────────────────────
function OrgConnector({ color = "#94a3b8", childCxArr, barY }) {
  if (!childCxArr || childCxArr.length < 2) return null;
  const minX = Math.min(...childCxArr);
  const maxX = Math.max(...childCxArr);
  const ox   = minX - 1;
  const oy   = barY - 1;

  return (
    <svg
      style={{ position:"absolute", top: oy, left: ox, pointerEvents:"none", overflow:"visible" }}
      width={maxX - minX + 2} height={4}
    >
      <line
        x1={minX - ox} y1={1}
        x2={maxX - ox} y2={1}
        stroke={color} strokeWidth="1.5"
      />
    </svg>
  );
}

// ─── A single hierarchy level row ────────────────────────────────────────────
function OrgLevel({ members, avatarSize, namePx, desPx, rowRef, nodeRefs }) {
  return (
    <div
      ref={rowRef}
      style={{
        display:"flex", justifyContent:"center", flexWrap:"wrap",
        gap:"8px 20px", width:"100%",
      }}
    >
      {members.map((m, i) => (
        <OrgNode
          key={m.id}
          member={m}
          avatarSize={avatarSize}
          namePx={namePx}
          desPx={desPx}
          nodeRef={el => { if (nodeRefs) nodeRefs.current[i] = el; }}
        />
      ))}
    </div>
  );
}

// ─── Full organogram ─────────────────────────────────────────────────────────
function Organogram({ members }) {
  const sorted    = [...members].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const president = sorted.filter(m => getTier(m.designation) === "president");
  const vps       = sorted.filter(m => getTier(m.designation) === "vp");
  const genSec    = sorted.filter(m => getTier(m.designation) === "gs");
  const level2    = [...vps, ...genSec];
  const jointSec  = sorted.filter(m => getTier(m.designation) === "joint");
  const treasurer = sorted.filter(m => getTier(m.designation) === "treasurer");
  const level3    = [...jointSec, ...treasurer];
  const orgSec    = sorted.filter(m => getTier(m.designation) === "org");
  const pubSec    = sorted.filter(m => getTier(m.designation) === "pub");
  const officeSec = sorted.filter(m => getTier(m.designation) === "office");
  const level4    = [...orgSec, ...pubSec, ...officeSec];
  const executive = sorted.filter(m => getTier(m.designation) === "executive");

  const wrapRef  = useRef(null);
  const rowRefs  = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];
  const nodeRefs = [useRef([]), useRef([]), useRef([]), useRef([]), useRef([])];
  const levelColorsRef = useRef([T.accent, T.green, T.blue, T.purple, T.slate]);

  const [connectors, setConnectors] = useState([]);
  const prevConnectorsRef = useRef("[]");

  const recalc = useCallback(() => {
    if (!wrapRef.current) return;
    const wrap = wrapRef.current.getBoundingClientRect();
    const lines = [];

    const getCenters = (rowRef, nrefs) => {
      if (!rowRef.current) return [];
      return nrefs.current
        .filter(Boolean)
        .map(el => {
          const r = el.getBoundingClientRect();
          return r.left + r.width / 2 - wrap.left;
        });
    };
    const getBottom = (rowRef) => rowRef.current
      ? rowRef.current.getBoundingClientRect().bottom - wrap.top : 0;
    const getTop    = (rowRef) => rowRef.current
      ? rowRef.current.getBoundingClientRect().top    - wrap.top : 0;

    const colors = levelColorsRef.current;
    const slots  = [0, 1, 2, 3, 4];

    for (let i = 0; i < slots.length - 1; i++) {
      const pCx = getCenters(rowRefs[i],     nodeRefs[i]);
      const cCx = getCenters(rowRefs[i + 1], nodeRefs[i + 1]);
      if (!pCx.length || !cCx.length) continue;

      const parentCx = pCx.reduce((a, b) => a + b, 0) / pCx.length;
      const stemTop  = getBottom(rowRefs[i])     - 6;
      const childTop = getTop(rowRefs[i + 1])    + 6;
      const barY     = stemTop + (childTop - stemTop) * 0.5;

      lines.push({ parentCx, childCxArr: cCx, stemTop, barY, childTop, color: colors[i + 1] });
    }

    const next = JSON.stringify(lines);
    if (next !== prevConnectorsRef.current) {
      prevConnectorsRef.current = next;
      setConnectors(lines);
    }
  }, []);

  useLayoutEffect(() => {
    recalc();
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, [recalc, members]);

  const ref = useReveal();

  const levels = [
    { label:"President",                          color:T.accent,  members:president, ri:0, avatar:62, np:13,   dp:10   },
    { label:"Vice Presidents & General Secretary", color:T.green,  members:level2,    ri:1, avatar:52, np:11.5, dp:9.5  },
    { label:"Joint Secretaries & Treasurer",       color:T.blue,   members:level3,    ri:2, avatar:50, np:11,   dp:9    },
    { label:"Secretariat Officers",                color:T.purple, members:level4,    ri:3, avatar:48, np:10.5, dp:9    },
    { label:`Executive Members (${executive.length})`, color:T.slate, members:executive, ri:4, avatar:44, np:10, dp:8.5 },
  ].filter(l => l.members.length > 0);

  return (
    <div ref={ref} className="og-fade og-vis" style={{ position:"relative" }} >
      <div ref={wrapRef} style={{ position:"relative", display:"flex", flexDirection:"column", alignItems:"center", gap:0 }}>

        {connectors.map((c, i) => (
          <OrgConnector key={i} {...c}/>
        ))}

        {levels.map((lv, li) => (
          <div key={li} style={{ width:"100%", display:"flex", flexDirection:"column", alignItems:"center",
            paddingTop: li === 0 ? 0 : 28,
          }}>
            <LevelBadge label={lv.label} color={lv.color}/>
            <OrgLevel
              members={lv.members}
              avatarSize={lv.avatar}
              namePx={lv.np}
              desPx={lv.dp}
              rowRef={rowRefs[lv.ri]}
              nodeRefs={nodeRefs[lv.ri]}
            />
          </div>
        ))}

      </div>
    </div>
  );
}

// ─── Skeleton organogram ──────────────────────────────────────────────────────
function OrgSkeleton() {
  const rows = [
    { count:1, size:62 },
    { count:3, size:52 },
    { count:3, size:50 },
    { count:3, size:48 },
    { count:4, size:44 },
  ];
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:24, padding:"8px 0" }}>
      {rows.map((r, ri) => (
        <div key={ri} style={{ display:"flex", justifyContent:"center", gap:20, flexWrap:"wrap" }}>
          {Array.from({ length:r.count }).map((_, i) => (
            <SkeletonOrgNode key={i} size={r.size}/>
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Session Switcher ─────────────────────────────────────────────────────────
function SessionSwitcher({ sessions, activeSession, onSwitch, switching }) {
  if (!sessions || sessions.length <= 1) return null;

  // Same status → color mapping the button group used, now driving the
  // dropdown's border/text/background so the active session reads identically.
  const color =
    activeSession?.status === "active"   ? T.green :
    activeSession?.status === "upcoming" ? T.blue  :
    T.slate;

  // <select> values are always strings — match on string id, then hand the
  // original (correctly-typed) id back to onSwitch so existing filter logic
  // (sessions.find(s => s.id === id)) keeps working untouched.
  const handleChange = (e) => {
    const selected = sessions.find(s => String(s.id) === e.target.value);
    if (selected) onSwitch(selected.id);
  };

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      flexWrap: "wrap",
    }}>
      <label htmlFor="og-session-select" style={{ fontFamily: T.font, fontSize: 11.5, fontWeight: 700, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.6px", flexShrink: 0 }}>
        Session:
      </label>

      <div className="og-session-wrap" style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
        <select
          id="og-session-select"
          className="og-session-select"
          value={activeSession?.id ?? ""}
          onChange={handleChange}
          disabled={switching}
          style={{
            fontFamily: T.font,
            fontSize: 12.5,
            fontWeight: 700,
            color,
            background: `${color}15`,
            border: `1.5px solid ${color}`,
            borderRadius: 20,
            padding: "6px 32px 6px 14px",
            cursor: switching ? "default" : "pointer",
            opacity: switching ? 0.55 : 1,
          }}
        >
          {sessions.map(s => (
            <option key={s.id} value={s.id}>
              {(s.session_name || s.title || `Session #${s.id}`) + (s.status === "active" ? "  ●" : "")}
            </option>
          ))}
        </select>
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ position: "absolute", right: 14, pointerEvents: "none" }}>
          <path d="M1 1l4 4 4-4" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </div>
  );
}

// ─── Page title strip ─────────────────────────────────────────────────────────
function PageTitle({ members, activeSession, sessions, onSwitchSession, switching }) {
  const ref = useReveal();

  const presidentCount   = members.filter(m => getTier(m.designation) === "president").length;
  const leadershipCount  = members.filter(m => ["vp","gs"].includes(getTier(m.designation))).length;
  const secretariatCount = members.filter(m => ["joint","treasurer","org","pub","office"].includes(getTier(m.designation))).length;
  const executiveCount   = members.filter(m => getTier(m.designation) === "executive").length;

  const stats = [
    { label:"President",     val: presidentCount,   color: T.accent },
    { label:"Leadership",    val: leadershipCount,  color: T.green  },
    { label:"Secretariat",   val: secretariatCount, color: T.blue   },
    { label:"Exec. Members", val: executiveCount,   color: T.slate  },
  ];

  return (
    <div ref={ref} className="og-fade" style={{
      borderBottom:`1px solid ${T.border}`,
      padding:"18px 0 14px",
      display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:10,
    }}>
      <div>
        <h1 style={{ fontFamily:T.font, fontWeight:800, fontSize:"clamp(32px,4.5vw,54px)", lineHeight:1.08, letterSpacing:"-0.025em", color:T.textPrimary, margin:0 }}>
          Executive{" "}
          <span style={{ background:"linear-gradient(135deg, #f39c12, #27ae60)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text" }}>
            Committee
          </span>
        </h1>
        <p style={{ fontFamily:T.font, fontSize:12.5, color:T.textMuted, marginTop:4 }}>
          KUBAA — Khulna University Biotechnology Alumni Association
        </p>
      </div>

      <div className="og-title-right" style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:8 }}>
        <SessionSwitcher
          sessions={sessions}
          activeSession={activeSession}
          onSwitch={onSwitchSession}
          switching={switching}
        />
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", justifyContent:"flex-end" }}>
          {stats.map((s, i) => (
            <div key={i} style={{
              display:"flex", alignItems:"center", gap:5,
              padding:"4px 10px", borderRadius:20,
              background:T.bg, border:`1px solid ${T.border}`,
            }}>
              <span style={{ width:6, height:6, borderRadius:"50%", background:s.color, flexShrink:0, display:"inline-block" }}/>
              <span style={{ fontFamily:T.font, fontSize:11, fontWeight:700, color:T.textSec }}>{s.val} {s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Global styles ────────────────────────────────────────────────────────────
function Styles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,300..800;1,300..800&display=swap');

      *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }

      .og-wrap {
        width:100%; max-width:1100px; margin:0 auto; padding:0 20px;
      }
      @media (min-width:600px)  { .og-wrap { padding:0 32px; } }
      @media (min-width:1024px) { .og-wrap { padding:0 48px; } }

      .og-fade {
        opacity:0;
        transform:translateY(14px);
        transition:opacity 0.42s ease, transform 0.42s ease;
      }
      .og-fade.og-vis { opacity:1; transform:translateY(0); }

      .og-node {
        transition: transform 0.18s ease;
        cursor: default;
      }
      .og-node:hover { transform:translateY(-2px); }
      .og-node:hover > div:first-child {
        box-shadow: 0 4px 14px rgba(0,0,0,0.10);
      }

      @keyframes og-shimmer {
        0%   { background-position:-600px 0; }
        100% { background-position: 600px 0; }
      }
      .og-skel {
        background:linear-gradient(90deg,#f0f0f0 25%,#e8e8e8 50%,#f0f0f0 75%);
        background-size:1200px 100%;
        animation:og-shimmer 1.3s infinite linear;
      }

      .og-session-select {
        appearance: none;
        -webkit-appearance: none;
        -moz-appearance: none;
        outline: none;
        transition: opacity 0.18s ease, box-shadow 0.18s ease;
      }
      .og-session-select:focus-visible {
        box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
      }
      @media (max-width:480px) {
        .og-session-wrap, .og-session-select { width:100%; }
        .og-title-right { width:100%; align-items:stretch; }
      }

      .og-exec-grid {
        display:grid;
        grid-template-columns:repeat(6,1fr);
        gap:10px 14px;
        justify-items:center;
        width:100%;
        max-width:900px;
      }
      @media (max-width:960px)  { .og-exec-grid { grid-template-columns:repeat(5,1fr); } }
      @media (max-width:720px)  { .og-exec-grid { grid-template-columns:repeat(4,1fr); } }
      @media (max-width:520px)  { .og-exec-grid { grid-template-columns:repeat(3,1fr); } }
      @media (max-width:360px)  { .og-exec-grid { grid-template-columns:repeat(2,1fr); } }
    `}</style>
  );
}

// ─── No Members state ─────────────────────────────────────────────────────────
function NoMembers({ activeSession }) {
  return (
    <div style={{
      textAlign: "center", padding: "4rem 1.5rem",
      fontFamily: T.font, color: T.textMuted,
    }}>
      <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>👥</div>
      <p style={{ fontSize: 16, fontWeight: 700, color: T.textSec, marginBottom: 6 }}>
        {activeSession ? `No members in "${activeSession.session_name}"` : "No active committee session"}
      </p>
      <p style={{ fontSize: 13 }}>
        Committee members will appear here once they are published.
      </p>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
export default function CommitteePage() {
  const {
    members, sessions, activeSession,
    loading, switching, switchSession,
  } = useCommitteeData();

  const showSkeleton = loading;
  const showOrg      = !loading && members.length > 0;
  const showEmpty    = !loading && members.length === 0;

  return (
    <>
      <Styles/>
      <main style={{ background:T.bg, minHeight:"60vh" }}>
        <div className="og-wrap" style={{ paddingTop:80, paddingBottom:40 }}>
          <PageTitle
            members={members}
            activeSession={activeSession}
            sessions={sessions}
            onSwitchSession={switchSession}
            switching={switching}
          />
          {activeSession && (
            <span style={{ marginLeft: 8, fontWeight: 700, color: T.textSec }}>
              {activeSession.title || activeSession.session_name}
            </span>
          )}
          <div style={{ marginTop:24, position: "relative" }}>
            {/* Switching overlay — don't remove the organogram, just dim it */}
            {switching && (
              <div style={{
                position: "absolute", inset: 0, zIndex: 10,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "rgba(248,250,252,0.7)", borderRadius: 12,
              }}>
                <div style={{
                  fontFamily: T.font, fontSize: 13, fontWeight: 700,
                  color: T.textSec, padding: "10px 20px",
                  background: "rgba(255,255,255,0.9)",
                  borderRadius: 30, border: `1px solid ${T.border}`,
                  boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
                }}>
                  Loading session…
                </div>
              </div>
            )}
            {showSkeleton && <OrgSkeleton/>}
            {showOrg      && <Organogram members={members}/>}
            {showEmpty    && <NoMembers activeSession={activeSession}/>}
          </div>
        </div>
      </main>
    </>
  );
}