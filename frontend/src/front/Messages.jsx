/**
 * KUBAA — Messages Page
 * Design tokens and conventions identical to About.jsx / Home.jsx.
 * Sections:
 *   1. Hero (blurred-bg, breadcrumb, subtitle)
 *   2. Featured Highlight — President / Convener message (image + text side-by-side)
 *   3. Cards grid — remaining messages with Read More expand
 *   4. CTA ribbon
 *
 * Prepared for future API/database integration:
 *   - Replace the static MESSAGES array with a fetch() call.
 *   - The card expand state is per-id so it survives a re-render.
 */

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { messageApi } from "../api/messageApi";

// ─── Design Tokens (mirrored from Home.jsx / About.jsx) ──────────────
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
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
function useReveal(threshold = 0.08) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("msg-visible"); },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

// ─── SVG icon helpers ─────────────────────────────────────────────────
function QuoteIcon({ size = 32, color = T.accent, opacity = 0.18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path
        d="M6 20c0-4.4 2.8-8.2 7-10L14 12c-2.6 1.1-4 3.2-4 5h3a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-3zm13 0c0-4.4 2.8-8.2 7-10L27 12c-2.6 1.1-4 3.2-4 5h3a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-3z"
        fill={color}
        opacity={opacity}
      />
    </svg>
  );
}

function PersonIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <circle cx="28" cy="22" r="10" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 48c0-11 9-20 20-20s20 9 20 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon({ down = true, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path
        d={down ? "M4 6l4 4 4-4" : "M4 10l4-4 4 4"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HomeIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <path d="M1.5 6.5L7 1.5l5.5 5v6H9V9H5v3.5H1.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}


// ─── Live data mapping ─────────────────────────────────────────────────
// The card/featured/modal components below were designed around a richer
// static shape (category, color, featured, excerpt). The API returns
// { id, name, image_url, faculty, institute, message, is_featured,
// created_at }, so we adapt each record here without touching any
// rendering/markup below. `featured` now comes straight from the
// backend's is_featured column — not from array position — so it stays
// correct regardless of sort order or pagination.
const CATEGORY_COLORS = [T.green, T.accent, T.blue, T.greenDim, T.accentDim, T.blueDim];
const EXCERPT_LIMIT = 220;

function mapApiMessage(item, index = 0) {
  const full = item.message || "";
  const excerpt = full.length > EXCERPT_LIMIT ? full.slice(0, EXCERPT_LIMIT) + "…" : full;
  const isFeatured = !!item.is_featured;

  return {
    id: item.id,
    name: item.name,
    designation: item.faculty,
    institution: item.institute,
    category: isFeatured ? "Featured Message" : "Message",
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    featured: isFeatured,
    excerpt,
    full,
    image: item.image_url || null,
  };
}

// ─── Page-scoped styles ───────────────────────────────────────────────
function MessagesStyles() {
  return (
    <style>{`
      /* ── Container ────────────────────────────────────────────────── */
      .msg-container {
        width: 100%;
        max-width: 1200px;
        margin: 25px auto;
        padding: 0 clamp(20px, 5vw, 64px);
      }

      /* ── Scroll reveal ────────────────────────────────────────────── */
      .msg-reveal {
        opacity: 0;
        transform: translateY(22px);
        transition: opacity 0.55s ease, transform 0.55s ease;
      }
      .msg-reveal.msg-visible {
        opacity: 1;
        transform: translateY(0);
      }

      /* ── Skeleton loader (identical design language to Home.jsx) ───── */
      @keyframes gw-shimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
      .gw-skeleton {
        background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
        background-size: 800px 100%;
        animation: gw-shimmer 1.4s ease-in-out infinite;
        border-radius: 8px;
      }
      /* Variant for use on the dark featured-image column */
      .gw-skeleton.msg-skel-dark {
        background: linear-gradient(90deg, rgba(255,255,255,0.10) 25%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.10) 75%);
        background-size: 800px 100%;
      }
      @media (prefers-reduced-motion: reduce) {
        .gw-skeleton { animation: none; }
      }

      /* ── Hero background ──────────────────────────────────────────── */
      .msg-hero-bg {
        position: absolute;
        inset: 0;
        z-index: 0;
        background: linear-gradient(
          135deg,
          #0a1f2e 0%,
          #0f2e1e 45%,
          #1a2035 100%
        );
      }
      .msg-hero-overlay {
        position: absolute;
        inset: 0;
        z-index: 1;
        background:
          radial-gradient(ellipse at 75% 40%, rgba(243,156,18,0.10) 0%, transparent 55%),
          radial-gradient(ellipse at 20% 70%, rgba(39,174,96,0.09) 0%, transparent 50%);
        pointer-events: none;
      }
      .msg-hero-content {
        position: relative;
        z-index: 2;
      }

      /* ── Eyebrow label ────────────────────────────────────────────── */
      .msg-eyebrow {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 12px;
      }
      .msg-eyebrow-bar {
        display: inline-block;
        width: 22px;
        height: 2px;
        border-radius: 2px;
      }
      .msg-eyebrow-text {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 1.4px;
        text-transform: uppercase;
        font-family: ${T.fontDisplay};
      }

      /* ── Breadcrumb ───────────────────────────────────────────────── */
      .msg-breadcrumb {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 22px;
        font-family: ${T.fontDisplay};
        font-size: 12px;
        font-weight: 500;
        color: rgba(255,255,255,0.55);
        flex-wrap: wrap;
      }
      .msg-breadcrumb a {
        color: rgba(255,255,255,0.55);
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: color 0.2s;
      }
      .msg-breadcrumb a:hover { color: #fff; }
      .msg-breadcrumb-sep {
        font-size: 10px;
        color: rgba(255,255,255,0.30);
      }
      .msg-breadcrumb-current {
        color: rgba(255,255,255,0.80);
        font-weight: 600;
      }

      /* ── Featured (highlight) card ────────────────────────────────── */
      .msg-featured-card {
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        border-radius: ${T.radiusLg};
        overflow: hidden;
        display: grid;
        grid-template-columns: 300px 1fr;
        transition: box-shadow 0.28s, border-color 0.28s;
      }
      .msg-featured-card:hover {
        border-color: rgba(243,156,18,0.28);
        box-shadow: 0 16px 40px rgba(0,0,0,0.08);
      }
      .msg-featured-img-col {
        position: relative;
        background: linear-gradient(160deg, #0f2318 0%, #1a3a28 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: clamp(28px, 3.5vw, 44px) clamp(20px, 2.5vw, 32px);
        gap: 16px;
        min-height: 360px;
      }
      .msg-avatar-ring {
        width: 120px;
        height: 120px;
        border-radius: 50%;
        background: rgba(255,255,255,0.10);
        border: 2px solid rgba(255,255,255,0.18);
        display: flex;
        align-items: center;
        justify-content: center;
        color: rgba(255,255,255,0.55);
        flex-shrink: 0;
        position: relative;
        overflow: hidden;
      }
      .msg-avatar-ring img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      .msg-featured-badge {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 1.2px;
        text-transform: uppercase;
        font-family: ${T.fontDisplay};
        padding: 5px 12px;
        border-radius: 20px;
        background: rgba(243,156,18,0.18);
        border: 1px solid rgba(243,156,18,0.35);
        color: #fbbf24;
      }
      .msg-featured-meta-name {
        font-family: ${T.fontDisplay};
        font-weight: 700;
        font-size: clamp(14.5px, 1.3vw, 16px);
        color: #fff;
        text-align: center;
        line-height: 1.35;
      }
      .msg-featured-meta-desg {
        font-family: ${T.fontDisplay};
        font-size: 12px;
        font-weight: 500;
        color: rgba(255,255,255,0.65);
        text-align: center;
        line-height: 1.5;
      }
      .msg-featured-content {
        padding: clamp(28px, 3.5vw, 44px) clamp(24px, 3vw, 40px);
        display: flex;
        flex-direction: column;
        justify-content: center;
        position: relative;
      }

      /* ── Buttons ──────────────────────────────────────────────────── */
      .msg-btn-primary {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 20px;
        background: ${T.accent};
        color: #fff;
        font-family: ${T.fontDisplay};
        font-weight: 700;
        font-size: 13.5px;
        border-radius: ${T.radiusSm};
        border: none;
        cursor: pointer;
        transition: all 0.22s cubic-bezier(.4,0,.2,1);
        letter-spacing: 0.3px;
        white-space: nowrap;
        text-decoration: none;
        box-shadow: 0 2px 12px ${T.accentGlow};
      }
      .msg-btn-primary:hover {
        background: ${T.accentDim};
        transform: translateY(-2px);
        box-shadow: 0 8px 22px ${T.accentGlow};
      }
      .msg-btn-outline {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 8px 16px;
        background: transparent;
        border: 1.5px solid ${T.borderMid};
        color: ${T.textSec};
        font-family: ${T.fontDisplay};
        font-weight: 600;
        font-size: 13px;
        border-radius: ${T.radiusSm};
        cursor: pointer;
        transition: all 0.22s ease;
        white-space: nowrap;
      }
      .msg-btn-outline:hover {
        border-color: ${T.accent};
        color: ${T.accent};
        background: rgba(243,156,18,0.05);
      }

      /* ── Cards grid ───────────────────────────────────────────────── */
      .msg-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      /* ── Message card ─────────────────────────────────────────────── */
      .msg-card {
        background: ${T.bgDeep};
        border: 1px solid ${T.border};
        border-radius: ${T.radiusLg};
        transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .msg-card:hover {
        border-color: rgba(243,156,18,0.25);
        transform: translateY(-4px);
        box-shadow: 0 14px 36px rgba(0,0,0,0.07);
      }
      .msg-card-img-strip {
        height: 5px;
        flex-shrink: 0;
      }
      .msg-card-body {
        padding: clamp(18px, 2.2vw, 26px);
        display: flex;
        flex-direction: column;
        flex: 1;
      }
      .msg-card-avatar {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-bottom: 14px;
        overflow: hidden;
        border: 2px solid transparent;
      }
      .msg-card-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      .msg-card-category {
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 1.2px;
        text-transform: uppercase;
        font-family: ${T.fontDisplay};
        margin-bottom: 8px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .msg-card-name {
        font-family: ${T.fontDisplay};
        font-weight: 700;
        font-size: clamp(14px, 1.2vw, 15.5px);
        color: ${T.textPrimary};
        line-height: 1.35;
        margin-bottom: 3px;
      }
      .msg-card-desg {
        font-family: ${T.fontDisplay};
        font-size: 12px;
        font-weight: 500;
        color: ${T.textSec};
        line-height: 1.5;
        margin-bottom: 14px;
      }
      .msg-card-institution {
        font-family: ${T.fontDisplay};
        font-size: 11.5px;
        color: ${T.textMuted};
        line-height: 1.45;
        margin-bottom: 14px;
        font-style: italic;
      }
      .msg-card-divider {
        height: 1px;
        background: ${T.border};
        margin-bottom: 14px;
      }
      .msg-card-text {
        font-family: ${T.fontBody};
        font-size: clamp(13px, 1.05vw, 14px);
        color: ${T.textSec};
        line-height: 1.75;
        flex: 1;
        margin-bottom: 16px;
      }
      .msg-card-text.expanded {
        /* no clamp when expanded */
      }
      .msg-card-footer {
        margin-top: auto;
        padding-top: 4px;
      }

      /* ── CTA banner ───────────────────────────────────────────────── */
      .msg-cta {
        background: linear-gradient(135deg, #0f2318 0%, #1a3a28 50%, #0d2035 100%);
        border-radius: ${T.radiusLg};
        padding: clamp(36px, 4.5vw, 56px) clamp(28px, 4vw, 48px);
        text-align: center;
        color: #fff;
        position: relative;
        overflow: hidden;
      }
      .msg-cta::before {
        content: '';
        position: absolute;
        inset: 0;
        background:
          radial-gradient(ellipse at 70% 50%, rgba(243,156,18,0.12) 0%, transparent 60%),
          radial-gradient(ellipse at 20% 80%, rgba(39,174,96,0.09) 0%, transparent 50%);
        pointer-events: none;
      }

      /* ── Responsive ───────────────────────────────────────────────── */
      @media (max-width: 1000px) {
        .msg-featured-card {
          grid-template-columns: 240px 1fr;
        }
        .msg-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 720px) {
        .msg-featured-card {
          grid-template-columns: 1fr !important;
        }
        .msg-featured-img-col {
          min-height: 220px;
          flex-direction: row;
          justify-content: flex-start;
          padding: 24px 24px 20px;
          gap: 16px;
        }
        .msg-avatar-ring {
          width: 80px;
          height: 80px;
        }
        .msg-featured-meta {
          text-align: left !important;
        }
        .msg-featured-meta-name { text-align: left; }
        .msg-featured-meta-desg { text-align: left; }
        .msg-featured-badge { align-self: flex-start; }
      }
      @media (max-width: 600px) {
        .msg-grid {
          grid-template-columns: 1fr !important;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .msg-reveal { transition: none; }
        .msg-card { transition: none; }
        .msg-modal-backdrop { animation: none !important; }
        .msg-modal-panel    { animation: none !important; }
      }

      /* ════════════════════════════════════════════════════════════════
         MODAL — rendered via portal into document.body so it is
         never clipped by card overflow:hidden or any z-index context
      ════════════════════════════════════════════════════════════════ */

      /* Lock scroll on <html> when modal is open */
      html.msg-modal-open,
      html.msg-modal-open body {
        overflow: hidden !important;
      }

      /* Backdrop: covers the whole viewport */
      .msg-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(10, 18, 28, 0.72);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: clamp(12px, 3vw, 32px);
        animation: msgBackdropIn 0.20s ease forwards;
        /* Ensure clicks on backdrop dismiss the modal */
        cursor: default;
      }
      @keyframes msgBackdropIn {
        from { opacity: 0; }
        to   { opacity: 1; }
      }

      /* Modal panel */
      .msg-modal-panel {
        position: relative;
        background: #ffffff;
        border-radius: 20px;
        width: 100%;
        max-width: 660px;
        /* full height safety: never taller than viewport minus safe margin */
        max-height: calc(100vh - clamp(24px, 6vw, 64px));
        display: flex;
        flex-direction: column;
        box-shadow:
          0 4px 6px rgba(0,0,0,0.05),
          0 20px 48px rgba(0,0,0,0.22),
          0 40px 80px rgba(0,0,0,0.14);
        animation: msgPanelIn 0.24s cubic-bezier(0.34, 1.30, 0.64, 1) forwards;
        /* Stop clicks from bubbling to backdrop */
        cursor: default;
        overflow: hidden;
      }
      @keyframes msgPanelIn {
        from { opacity: 0; transform: translateY(20px) scale(0.97); }
        to   { opacity: 1; transform: translateY(0)    scale(1);    }
      }

      /* Accent strip at top of modal (matches card strip) */
      .msg-modal-strip {
        height: 4px;
        flex-shrink: 0;
        width: 100%;
      }

      /* Header row */
      .msg-modal-header {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 20px 24px 16px;
        border-bottom: 1px solid rgba(0,0,0,0.07);
        flex-shrink: 0;
      }
      .msg-modal-header-info {
        flex: 1;
        min-width: 0;
      }
      .msg-modal-category {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 1.3px;
        text-transform: uppercase;
        font-family: ${T.fontDisplay};
        margin-bottom: 5px;
      }
      .msg-modal-name {
        font-family: ${T.fontDisplay};
        font-weight: 700;
        font-size: clamp(15px, 1.5vw, 17px);
        color: ${T.textPrimary};
        line-height: 1.3;
        margin-bottom: 3px;
        /* prevent long names overflowing */
        word-break: break-word;
      }
      .msg-modal-desg {
        font-family: ${T.fontDisplay};
        font-size: 12.5px;
        color: ${T.textSec};
        line-height: 1.45;
      }
      .msg-modal-inst {
        font-family: ${T.fontDisplay};
        font-size: 11.5px;
        color: ${T.textMuted};
        font-style: italic;
        line-height: 1.4;
        margin-top: 2px;
        word-break: break-word;
      }

      /* Close button */
      .msg-modal-close {
        flex-shrink: 0;
        width: 34px;
        height: 34px;
        border-radius: 9px;
        border: 1.5px solid rgba(0,0,0,0.12);
        background: transparent;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        color: ${T.textMuted};
        transition: background 0.18s, border-color 0.18s, color 0.18s;
        /* margin-top aligns it with the avatar top edge */
        margin-top: 2px;
      }
      .msg-modal-close:hover {
        background: #fff4e6;
        border-color: ${T.accent};
        color: ${T.accent};
      }

      /* Scrollable body — THIS is the key: only the body scrolls */
      .msg-modal-body {
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
        padding: 22px 24px 28px;
        flex: 1 1 auto;
        /* min-height 0 allows flex children to shrink below content height */
        min-height: 0;
      }
      /* Custom scrollbar */
      .msg-modal-body::-webkit-scrollbar       { width: 4px; }
      .msg-modal-body::-webkit-scrollbar-track { background: transparent; }
      .msg-modal-body::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.15); border-radius: 4px; }

      /* Message text inside modal */
      .msg-modal-text {
        font-family: ${T.fontBody};
        font-size: clamp(13.5px, 1.2vw, 15px);
        color: ${T.textSec};
        line-height: 1.82;
        /* ensure text wraps, never overflows */
        word-break: break-word;
        overflow-wrap: break-word;
      }

      /* Signature line at bottom */
      .msg-modal-sig {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 22px;
        padding-top: 16px;
        border-top: 1px solid rgba(0,0,0,0.06);
        flex-shrink: 0;
      }
      .msg-modal-sig-bar {
        width: 28px;
        height: 2px;
        border-radius: 2px;
        flex-shrink: 0;
      }
      .msg-modal-sig-name {
        font-family: ${T.fontDisplay};
        font-weight: 700;
        font-size: 13px;
        color: ${T.textPrimary};
        line-height: 1.3;
        word-break: break-word;
      }

      /* Mobile adjustments for modal */
      @media (max-width: 480px) {
        .msg-modal-panel {
          border-radius: 16px;
          max-height: calc(100vh - 20px);
        }
        .msg-modal-header {
          padding: 16px 16px 14px;
          gap: 12px;
        }
        .msg-modal-body {
          padding: 16px 16px 22px;
        }
      }
    `}</style>
  );
}

// ─── Gradient text helper ─────────────────────────────────────────────
function GradText({ children, from = T.accent, to = T.green }) {
  return (
    <span
      style={{
        background: `linear-gradient(135deg, ${from}, ${to})`,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundClip: "text",
      }}
    >
      {children}
    </span>
  );
}

// ─── Section eyebrow label ────────────────────────────────────────────
function SectionLabel({ color = T.accent, children }) {
  return (
    <div className="msg-eyebrow">
      <span className="msg-eyebrow-bar" style={{ background: color }} />
      <span className="msg-eyebrow-text" style={{ color }}>{children}</span>
    </div>
  );
}

// ─── Initials avatar fallback ─────────────────────────────────────────
function InitialsAvatar({ name, color, size = 64, image = null }) {
  const initials = name
    .split(" ")
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  if (image) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          border: `2px solid ${color}44`,
          flexShrink: 0,
          overflow: "hidden",
        }}
      >
        <img
          src={image}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: `linear-gradient(135deg, ${color}22, ${color}44)`,
        border: `2px solid ${color}44`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: T.fontDisplay,
        fontWeight: 800,
        fontSize: size * 0.30,
        color,
        flexShrink: 0,
        letterSpacing: "0.5px",
      }}
    >
      {initials || "?"}
    </div>
  );
}

// ─── Skeleton: Featured Highlight (mirrors FeaturedSection layout) ───
function FeaturedSkeleton() {
  return (
    <section
      style={{
        padding: "clamp(52px, 6vw, 20px) 0",
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="msg-container">
        <div style={{ marginBottom: "clamp(24px, 3vw, 36px)" }}>
          <div className="gw-skeleton" style={{ width: 150, height: 11, borderRadius: 6, marginBottom: 12 }} />
          <div className="gw-skeleton" style={{ width: "min(420px, 55%)", height: 30, borderRadius: 8 }} />
        </div>

        <div className="msg-featured-card">
          {/* Left image column — keeps the real dark gradient so no color flash occurs */}
          <div className="msg-featured-img-col">
            <div className="gw-skeleton msg-skel-dark" style={{ width: 120, height: 120, borderRadius: "50%" }} />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: "100%" }}>
              <div className="gw-skeleton msg-skel-dark" style={{ width: 92, height: 20, borderRadius: 20 }} />
              <div className="gw-skeleton msg-skel-dark" style={{ width: "75%", height: 14, borderRadius: 6 }} />
              <div className="gw-skeleton msg-skel-dark" style={{ width: "55%", height: 12, borderRadius: 6 }} />
            </div>
          </div>

          {/* Right content column */}
          <div className="msg-featured-content">
            <div className="gw-skeleton" style={{ width: 28, height: 22, borderRadius: 6, marginBottom: 14 }} />
            <div className="gw-skeleton" style={{ width: "100%", height: 13, borderRadius: 6, marginBottom: 10 }} />
            <div className="gw-skeleton" style={{ width: "96%", height: 13, borderRadius: 6, marginBottom: 10 }} />
            <div className="gw-skeleton" style={{ width: "88%", height: 13, borderRadius: 6, marginBottom: 10 }} />
            <div className="gw-skeleton" style={{ width: "60%", height: 13, borderRadius: 6, marginBottom: 20 }} />
            <div className="gw-skeleton" style={{ width: 150, height: 34, borderRadius: 10 }} />

            <div
              style={{
                marginTop: 24,
                paddingTop: 18,
                borderTop: `1px solid ${T.border}`,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div className="gw-skeleton" style={{ width: 40, height: 40, borderRadius: "50%", flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div className="gw-skeleton" style={{ width: "50%", height: 13, borderRadius: 6, marginBottom: 6 }} />
                <div className="gw-skeleton" style={{ width: "65%", height: 11, borderRadius: 6 }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Skeleton: single message card (mirrors MessageCard layout) ──────
function MessageCardSkeleton() {
  return (
    <article className="msg-card">
      <div className="msg-card-img-strip" style={{ background: T.border }} />
      <div className="msg-card-body">
        <div className="gw-skeleton" style={{ width: 60, height: 60, borderRadius: "50%", marginBottom: 14 }} />
        <div className="gw-skeleton" style={{ width: 90, height: 10, borderRadius: 6, marginBottom: 10 }} />
        <div className="gw-skeleton" style={{ width: "70%", height: 15, borderRadius: 6, marginBottom: 8 }} />
        <div className="gw-skeleton" style={{ width: "55%", height: 12, borderRadius: 6, marginBottom: 14 }} />
        <div className="gw-skeleton" style={{ width: "40%", height: 11, borderRadius: 6, marginBottom: 14 }} />
        <div className="msg-card-divider" />
        <div className="gw-skeleton" style={{ width: "100%", height: 13, borderRadius: 6, marginBottom: 8 }} />
        <div className="gw-skeleton" style={{ width: "95%", height: 13, borderRadius: 6, marginBottom: 8 }} />
        <div className="gw-skeleton" style={{ width: "80%", height: 13, borderRadius: 6, marginBottom: 16 }} />
        <div className="msg-card-footer">
          <div className="gw-skeleton" style={{ width: 120, height: 30, borderRadius: 8 }} />
        </div>
      </div>
    </article>
  );
}

// ─── Skeleton: grid section (mirrors MessagesGridSection layout) ─────
function MessagesGridSkeleton({ count = 3 }) {
  return (
    <section
      style={{
        padding: "clamp(52px, 6vw, 20px) 0",
        background: T.bgDeep,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="msg-container">
        <div style={{ marginBottom: "clamp(28px, 3.5vw, 44px)" }}>
          <div className="gw-skeleton" style={{ width: 110, height: 11, borderRadius: 6, marginBottom: 12 }} />
          <div className="gw-skeleton" style={{ width: "min(360px, 45%)", height: 28, borderRadius: 8, marginBottom: 10 }} />
          <div className="gw-skeleton" style={{ width: "min(560px, 65%)", height: 13, borderRadius: 6 }} />
        </div>

        <div className="msg-grid">
          {Array.from({ length: count }).map((_, i) => (
            <MessageCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Skeleton: full page (shown immediately on mount, while fetching) ─
function MessagesPageSkeleton() {
  return (
    <>
      <MessagesStyles />
      <main>
        <FeaturedSkeleton />
        <MessagesGridSkeleton count={3} />
      </main>
    </>
  );
}

// ─── Featured Highlight (first message) ──────────────────────────────
function FeaturedSection({ message }) {
  const [expanded, setExpanded] = useState(false);
  const ref = useReveal();

  return (
    <section
      style={{
        padding: "clamp(52px, 6vw, 20px) 0",
        background: T.bg,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="msg-container">
        <div className="msg-reveal" ref={ref} style={{ marginBottom: "clamp(24px, 3vw, 36px)" }}>
          <SectionLabel color={T.green}>Featured Message</SectionLabel>
          <h2
            style={{
              fontFamily: T.fontDisplay,
              fontWeight: 800,
              fontSize: "clamp(21px, 2.6vw, 34px)",
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              color: T.textPrimary,
            }}
          >
            A Word from <GradText from={T.green} to={T.accent}>University Leadership</GradText>
          </h2>
        </div>

        <div className="msg-featured-card msg-reveal" ref={useReveal()}>
          {/* Left image column */}
          <div className="msg-featured-img-col">
            {/* Decorative quote glyph */}
            <div
              style={{
                position: "absolute",
                top: 18,
                right: 18,
                opacity: 0.25,
                pointerEvents: "none",
              }}
            >
              <QuoteIcon size={44} color="#fff" opacity={0.7} />
            </div>

            <div className="msg-avatar-ring">
              {message.image ? (
                <img src={message.image} alt={message.name} />
              ) : (
                <PersonIcon size={56} />
              )}
            </div>

            <div
              className="msg-featured-meta"
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}
            >
              <span className="msg-featured-badge">{message.category}</span>
              <p className="msg-featured-meta-name">{message.name}</p>
              <p className="msg-featured-meta-desg">
                {message.designation}
                <br />
                <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>
                  {message.institution}
                </span>
              </p>
            </div>
          </div>

          {/* Right content column */}
          <div className="msg-featured-content">
            {/* Opening quote */}
            <div style={{ marginBottom: 14, color: T.accent, opacity: 0.55 }}>
              <QuoteIcon size={28} color={T.accent} opacity={1} />
            </div>

            <p
              style={{
                fontFamily: T.fontBody,
                fontSize: "clamp(14px, 1.25vw, 15.5px)",
                lineHeight: 1.80,
                color: T.textSec,
                marginBottom: 20,
              }}
            >
              {expanded ? message.full : message.excerpt + (message.full.length > message.excerpt.length ? "…" : "")}
            </p>

            {message.full !== message.excerpt && (
              <button
                onClick={() => setExpanded((p) => !p)}
                className="msg-btn-outline"
                aria-expanded={expanded}
              >
                {expanded ? "Show Less" : "Read Full Message"}
                <ChevronIcon down={!expanded} size={14} />
              </button>
            )}

            {/* Signature line */}
            <div
              style={{
                marginTop: 24,
                paddingTop: 18,
                borderTop: `1px solid ${T.border}`,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <InitialsAvatar name={message.name} color={message.color} size={40} image={message.image} />
              <div>
                <p
                  style={{
                    fontFamily: T.fontDisplay,
                    fontWeight: 700,
                    fontSize: 13.5,
                    color: T.textPrimary,
                    marginBottom: 2,
                    lineHeight: 1.3,
                  }}
                >
                  {message.name}
                </p>
                <p
                  style={{
                    fontFamily: T.fontDisplay,
                    fontSize: 12,
                    color: T.textMuted,
                    lineHeight: 1.4,
                  }}
                >
                  {message.designation}, {message.institution}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Message Modal (portal — renders into document.body) ─────────────
function MessageModal({ message, onClose }) {
  useEffect(() => {
    // Lock scroll on <html> (not just body) — avoids iOS Safari quirks
    document.documentElement.classList.add("msg-modal-open");

    // Close on Escape
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);

    return () => {
      document.documentElement.classList.remove("msg-modal-open");
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const modal = (
    <div
      className="msg-modal-backdrop"
    >
      <div
        className="msg-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Message from ${message.name}`}
        // stop clicks inside the panel from reaching the backdrop
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Colour strip */}
        <div
          className="msg-modal-strip"
          style={{ background: `linear-gradient(90deg, ${message.color}, ${message.color}88)` }}
        />

        {/* ── Header ── */}
        <div className="msg-modal-header">
          <InitialsAvatar name={message.name} color={message.color} size={50} image={message.image} />

          <div className="msg-modal-header-info">
            <span className="msg-modal-category" style={{ color: message.color }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: message.color, display: "inline-block", flexShrink: 0 }} />
              {message.category}
            </span>
            <p className="msg-modal-name">{message.name}</p>
            <p className="msg-modal-desg">{message.designation}</p>
            {message.institution && (
              <p className="msg-modal-inst">{message.institution}</p>
            )}
          </div>

          <button
            className="msg-modal-close"
            onClick={onClose}
            aria-label="Close message"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="msg-modal-body">
          {/* Opening quote decoration */}
          <div style={{ marginBottom: 12, lineHeight: 0 }}>
            <QuoteIcon size={24} color={message.color} opacity={0.55} />
          </div>

          <p className="msg-modal-text">{message.full}</p>

          {/* Signature */}
          <div className="msg-modal-sig">
            <div className="msg-modal-sig-bar" style={{ background: message.color }} />
            <p className="msg-modal-sig-name">{message.name}</p>
          </div>
        </div>
      </div>
    </div>
  );

  // Portal to document.body — escapes all stacking contexts, overflow:hidden, transforms
  return createPortal(modal, document.body);
}

// ─── Single message card ──────────────────────────────────────────────
function MessageCard({ message }) {
  const [modalOpen, setModalOpen] = useState(false);
  const EXCERPT_LIMIT = 200;
  const isLong = message.full.length > EXCERPT_LIMIT;
  const displayText =
    message.excerpt.length > EXCERPT_LIMIT
      ? message.excerpt.slice(0, EXCERPT_LIMIT) + "…"
      : message.excerpt;

  return (
    <>
      <article className="msg-card">
        {/* Accent strip */}
        <div
          className="msg-card-img-strip"
          style={{ background: `linear-gradient(90deg, ${message.color}, ${message.color}88)` }}
        />

        <div className="msg-card-body">
          {/* Avatar */}
          <InitialsAvatar name={message.name} color={message.color} size={60} image={message.image} />

          {/* Category badge */}
          <span className="msg-card-category" style={{ color: message.color }}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: message.color,
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            {message.category}
          </span>

          {/* Name */}
          <h3 className="msg-card-name">{message.name}</h3>

          {/* Designation */}
          <p className="msg-card-desg">{message.designation}</p>

          {/* Institution */}
          <p className="msg-card-institution">{message.institution}</p>

          <div className="msg-card-divider" />

          {/* Excerpt — always the same truncated text; height never grows */}
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", top: -4, right: 0, pointerEvents: "none" }}>
              <QuoteIcon size={24} color={message.color} opacity={0.22} />
            </div>
            <p className="msg-card-text">{displayText}</p>
          </div>

          {/* Read Full Message → opens modal */}
          <div className="msg-card-footer">
            {isLong && (
              <button
                onClick={() => setModalOpen(true)}
                className="msg-btn-outline"
                style={{ fontSize: 12, padding: "7px 13px" }}
              >
                Read Full Message
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M2.5 6.5h8M7 3l3.5 3.5L7 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </article>

      {/* Modal — portal keeps it completely outside the card DOM */}
      {modalOpen && (
        <MessageModal message={message} onClose={() => setModalOpen(false)} />
      )}
    </>
  );
}

// ─── Messages Grid Section ────────────────────────────────────────────
function MessagesGridSection({ messages }) {
  const ref = useReveal();

  return (
    <section
      style={{
        padding: "clamp(52px, 6vw, 20px) 0",
        background: T.bgDeep,
        borderTop: `1px solid ${T.border}`,
      }}
    >
      <div className="msg-container">
        {/* Heading */}
        <div className="msg-reveal" ref={ref} style={{ marginBottom: "clamp(28px, 3.5vw, 44px)" }}>
          <SectionLabel color={T.accent}>All Messages</SectionLabel>
          <h2
            style={{
              fontFamily: T.fontDisplay,
              fontWeight: 800,
              fontSize: "clamp(21px, 2.6vw, 34px)",
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              color: T.textPrimary,
              marginBottom: 10,
            }}
          >
            Voices of the <GradText from={T.accent} to={T.green}>BGE Family</GradText>
          </h2>
          <p
            style={{
              fontFamily: T.fontBody,
              fontSize: "clamp(13.5px, 1.15vw, 15.5px)",
              color: T.textSec,
              maxWidth: 560,
              lineHeight: 1.72,
            }}
          >
            Distinguished faculty, alumni representatives, and institutional leaders share
            their reflections on KUBAA and the BGE Discipline's journey.
          </p>
        </div>

        {/* Grid */}
        <div className="msg-grid msg-reveal" ref={useReveal()}>
          {messages.map((msg) => (
            <MessageCard key={msg.id} message={msg} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────
export default function MessagesPage() {
  const [messages, setMessages] = useState([]);
  const [featuredItem, setFeaturedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await messageApi.getPublic({
          per_page: 100,
          sort_field: 'created_at',
          sort_order: 'asc',
        });
        const records = res.data?.data ?? [];
        // The backend piggy-backs the single featured message onto this
        // same paginated response (response.featured), so the page never
        // needs a dedicated /messages/featured request.
        const featuredRaw = res.data?.featured ?? null;

        if (!cancelled) {
          setMessages(records.map((item, idx) => mapApiMessage(item, idx)));
          setFeaturedItem(featuredRaw ? mapApiMessage(featuredRaw) : null);
        }
      } catch (e) {
        if (!cancelled) setError('Failed to load messages.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return <MessagesPageSkeleton />;
  }

  if (error) {
    return (
      <>
        <MessagesStyles />
        <main>
          <div className="msg-container" style={{ padding: "80px 0", textAlign: "center", color: T.textMuted, fontFamily: T.fontBody }}>
            {error}
          </div>
        </main>
      </>
    );
  }

  const featured = featuredItem;
  const rest = featured ? messages.filter((m) => m.id !== featured.id) : messages;

  return (
    <>
      <MessagesStyles />
      <main>
        {featured && <FeaturedSection message={featured} />}
        {rest.length > 0 && <MessagesGridSection messages={rest} />}
        {messages.length === 0 && (
          <div className="msg-container" style={{ padding: "80px 0", textAlign: "center", color: T.textMuted, fontFamily: T.fontBody }}>
            No messages have been published yet.
          </div>
        )}
      </main>
    </>
  );
}