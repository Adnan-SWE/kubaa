/**
 * Registration.jsx  (modernized)
 *
 * Public page — route: /registration
 *
 * Purpose: Public registration form for training programmes.
 * API: POST /api/public/registrations
 *
 * Design system: identical to Home.jsx, Services.jsx.
 * Form structure follows gpad-registration.html.
 */

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens (mirrored from Home.jsx) ────────────────────────────── */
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

/* ─── Form Options ───────────────────────────────────────────────────────── */
const COMPUTER_SKILLS   = ["Beginner", "Intermediate", "Experienced"];
const GIS_EXPERIENCE    = ["Yes", "No"];
const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Experienced"];
const PAYMENT_BY        = ["Self", "Manager", "Department Head"];
const PAYMENT_TYPES     = ["Cash", "Bank"];

/* ─── Helper: format error messages ─────────────────────────────────────── */
function getErrorMessage(err) {
  if (err.response?.data?.errors) {
    const firstError = Object.values(err.response.data.errors)[0];
    return Array.isArray(firstError) ? firstError[0] : firstError;
  }
  return err.response?.data?.message || "Submission failed. Please try again.";
}

/* ─── Icon helpers ───────────────────────────────────────────────────────── */
const IconUser    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>;
const IconContact = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.01 1.18 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z"/></svg>;
const IconBrain   = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3a3 3 0 00-3 3v1a3 3 0 00-6 0v4a3 3 0 003 3v2a3 3 0 003 3h12a3 3 0 003-3v-2a3 3 0 003-3V7a3 3 0 00-6-1V6a3 3 0 00-3-3H9z"/></svg>;
const IconCard    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>;
const IconCheck   = () => <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IconX       = () => <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const IconClose   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

/* ─── Modal Component ────────────────────────────────────────────────────── */
function Modal({ type, message, onClose }) {
  /* Lock body scroll while open */
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  /* Close on Escape key */
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const isSuccess = type === "success";

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isSuccess ? "Success" : "Error"}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`modal-card modal-card--${type}`}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          <IconClose />
        </button>

        <div className={`modal-icon-ring modal-icon-ring--${type}`}>
          {isSuccess ? <IconCheck /> : <IconX />}
        </div>

        <h3 className="modal-title">
          {isSuccess ? "Registration Submitted!" : "Submission Failed"}
        </h3>
        <p className="modal-body">{message}</p>

        <button
          className={`modal-action-btn modal-action-btn--${type}`}
          onClick={onClose}
          autoFocus
        >
          {isSuccess ? "Great, thank you!" : "Try Again"}
        </button>
      </div>
    </div>
  );
}

/* ─── Section Card wrapper ───────────────────────────────────────────────── */
function SectionCard({ icon, title, badge, children }) {
  return (
    <div className="reg-card">
      <div className="reg-card-header">
        <div className="reg-card-icon">{icon}</div>
        <div>
          <div className="reg-card-title">{title}</div>
          {badge && <div className="reg-card-badge">{badge}</div>}
        </div>
      </div>
      <div className="reg-card-body">{children}</div>
    </div>
  );
}

/* ─── Field wrapper ──────────────────────────────────────────────────────── */
function Field({ label, required, error, children }) {
  return (
    <div className="reg-field">
      <label className={`reg-label${required ? " reg-label--req" : ""}`}>
        {label}
        {required && <span className="req-star" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && (
        <div className="reg-error" role="alert">
          <span className="reg-error-dot" />
          {error}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
export default function Registration() {
  const [formData, setFormData] = useState({
    name: "",
    designation: "",
    organization: "",
    office_address: "",
    mailing_address: "",
    mobile: "",
    email: "",
    education: "",
    computer_skill: "",
    gis_experience: "",
    experience_level: "",
    payment: "",
    payment_type: "",
    transaction_id: "",
  });

  const [loading, setLoading]         = useState(false);
  const [modal, setModal]             = useState(null); // { type: "success"|"error", message: string }
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim())             errors.name             = "Full name is required";
    if (!formData.designation.trim())      errors.designation      = "Designation is required";
    if (!formData.organization.trim())     errors.organization     = "Organization is required";
    if (!formData.office_address.trim())   errors.office_address   = "Office address is required";
    if (!formData.mailing_address.trim())  errors.mailing_address  = "Mailing address is required";
    if (!formData.mobile.trim())           errors.mobile           = "Contact number is required";
    if (!formData.email.trim())            errors.email            = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email   = "Please enter a valid email";
    if (!formData.education.trim())        errors.education        = "Education qualification is required";
    if (!formData.computer_skill)          errors.computer_skill   = "Computer skill level is required";
    if (!formData.gis_experience)          errors.gis_experience   = "GIS experience selection is required";
    if (!formData.experience_level)        errors.experience_level = "GIS experience level is required";
    if (!formData.payment)                 errors.payment          = "Payment selection is required";
    if (!formData.payment_type)            errors.payment_type     = "Payment type is required";
    if (!formData.transaction_id.trim())   errors.transaction_id   = "Transaction ID is required";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      /* Scroll to first error */
      const firstErr = document.querySelector(".reg-error");
      if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/public/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.errors) {
          setFieldErrors(data.errors);
          throw new Error("Validation failed");
        }
        throw new Error(data.message || "Submission failed");
      }

      setModal({ type: "success", message: data.message || "Your registration has been submitted successfully. Our team will confirm within 24 hours." });
      setFormData({
        name: "", designation: "", organization: "", office_address: "",
        mailing_address: "", mobile: "", email: "", education: "",
        computer_skill: "", gis_experience: "", experience_level: "",
        payment: "", payment_type: "", transaction_id: "",
      });
      setFieldErrors({});
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const msg = err.message === "Validation failed"
        ? "Please correct the highlighted fields and try again."
        : (err.message || "Submission failed. Please try again.");
      setModal({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  /* Progress indicator: count filled required fields */
  const requiredKeys = ["name","designation","organization","office_address","mailing_address","mobile","email","education","computer_skill","gis_experience","experience_level","payment","payment_type","transaction_id"];
  const filledCount  = requiredKeys.filter(k => formData[k]?.toString().trim()).length;
  const progress     = Math.round((filledCount / requiredKeys.length) * 100);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: ${T.fontBody}; background: ${T.bg}; color: ${T.textPrimary}; line-height: 1.6; }

        /* ── Layout ── */
        .gw-container { max-width: 860px; margin: 0 auto; padding: 0 clamp(18px, 5vw, 40px); }

        /* ── Chip ── */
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
          border-radius: 50%; flex-shrink: 0;
        }

        /* ── Buttons ── */
        .gw-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 10px;
          padding: 14px 32px;
          background: ${T.accent}; color: #fff;
          font-family: ${T.fontDisplay}; font-weight: 700;
          font-size: 15px; letter-spacing: 0.01em;
          border-radius: ${T.radiusSm};
          transition: all 0.22s cubic-bezier(.4,0,.2,1);
          border: none; cursor: pointer; min-height: 50px; white-space: nowrap;
          box-shadow: 0 2px 12px rgba(31,138,76,0.28);
          text-decoration: none;
        }
        .gw-btn-primary:hover:not(:disabled) {
          background: ${T.accentDim};
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(31,138,76,0.36);
        }
        .gw-btn-primary:active:not(:disabled) { transform: translateY(0); }
        .gw-btn-primary:disabled { opacity: 0.65; cursor: not-allowed; transform: none; box-shadow: none; }

        .gw-btn-ghost {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 13px 28px;
          background: #fff;
          border: 1.5px solid ${T.borderMid};
          color: ${T.textPrimary};
          font-family: ${T.fontDisplay}; font-weight: 600;
          font-size: 14px;
          border-radius: ${T.radiusSm};
          transition: all 0.2s;
          cursor: pointer; text-decoration: none; min-height: 50px;
        }
        .gw-btn-ghost:hover {
          background: ${T.surfaceHigh};
          border-color: ${T.accent};
          color: ${T.accentDim};
        }

        /* ── Spinner ── */
        .gw-spinner {
          width: 17px; height: 17px;
          border: 2.5px solid rgba(255,255,255,0.4);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.65s linear infinite;
          flex-shrink: 0;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Progress bar ── */
        .reg-progress-wrap {
          background: ${T.bg};
          border-bottom: 1px solid ${T.border};
          padding: 10px 0;
          position: sticky; top: 0; z-index: 10;
        }
        .reg-progress-inner {
          max-width: 860px; margin: 0 auto;
          padding: 0 clamp(18px, 5vw, 40px);
          display: flex; align-items: center; gap: 14px;
        }
        .reg-progress-bar-track {
          flex: 1; height: 5px;
          background: rgba(15,42,30,0.09);
          border-radius: 99px; overflow: hidden;
        }
        .reg-progress-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, ${T.accent}, #2ab86a);
          border-radius: 99px;
          transition: width 0.5s cubic-bezier(.4,0,.2,1);
        }
        .reg-progress-label {
          font-size: 12px; font-weight: 600;
          color: ${T.textMuted}; white-space: nowrap; min-width: 52px; text-align: right;
        }
        .reg-progress-label span { color: ${T.accent}; }

        /* ── Section cards ── */
        .reg-cards-stack { display: flex; flex-direction: column; gap: 24px; }

        .reg-card {
          background: ${T.surface};
          border: 1.5px solid ${T.border};
          border-radius: ${T.radiusLg};
          overflow: hidden;
          transition: box-shadow 0.2s;
          box-shadow: 0 2px 12px rgba(15,42,30,0.04);
        }
        .reg-card:hover { box-shadow: 0 4px 24px rgba(15,42,30,0.07); }

        .reg-card-header {
          display: flex; align-items: center; gap: 14px;
          padding: 18px 24px;
          background: linear-gradient(135deg, ${T.accentSubtle} 0%, rgba(255,255,255,0) 100%);
          border-bottom: 1.5px solid ${T.border};
        }
        .reg-card-icon {
          width: 40px; height: 40px;
          background: ${T.accentGlow};
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          color: ${T.accent}; flex-shrink: 0;
        }
        .reg-card-title {
          font-family: ${T.fontDisplay}; font-weight: 700;
          font-size: 15px; color: ${T.textPrimary};
        }
        .reg-card-badge {
          font-size: 11px; font-weight: 600; color: ${T.textMuted};
          margin-top: 2px; letter-spacing: 0.02em;
        }

        .reg-card-body { padding: 24px; }

        /* ── Grid ── */
        .reg-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .reg-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
        .reg-col-span-2 { grid-column: span 2; }

        @media (max-width: 680px) {
          .reg-grid-2, .reg-grid-3 { grid-template-columns: 1fr; }
          .reg-col-span-2 { grid-column: span 1; }
        }

        /* ── Fields ── */
        .reg-field { display: flex; flex-direction: column; gap: 6px; }

        .reg-label {
          font-size: 12.5px; font-weight: 700;
          color: ${T.textSec};
          font-family: ${T.fontDisplay};
          letter-spacing: 0.01em;
          text-transform: uppercase;
        }
        .req-star { color: ${T.accent}; }

        .reg-input, .reg-select, .reg-textarea {
          width: 100%;
          padding: 11px 14px;
          font-family: ${T.fontBody}; font-size: 14.5px;
          color: ${T.textPrimary};
          background: ${T.bg};
          border: 1.5px solid ${T.borderMid};
          border-radius: ${T.radiusSm};
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
          appearance: none; -webkit-appearance: none;
          line-height: 1.5;
        }
        .reg-input::placeholder, .reg-textarea::placeholder { color: ${T.textMuted}; }
        .reg-input:hover, .reg-select:hover, .reg-textarea:hover {
          border-color: rgba(31,138,76,0.35);
          background: #fff;
        }
        .reg-input:focus, .reg-select:focus, .reg-textarea:focus {
          border-color: ${T.accent};
          box-shadow: 0 0 0 3.5px rgba(31,138,76,0.13);
          background: #fff;
        }
        .reg-input.has-error, .reg-select.has-error, .reg-textarea.has-error {
          border-color: #dc2626;
          background: #fff8f8;
        }
        .reg-input.has-error:focus, .reg-select.has-error:focus, .reg-textarea.has-error:focus {
          box-shadow: 0 0 0 3.5px rgba(220,38,38,0.12);
        }
        .reg-input:disabled, .reg-select:disabled, .reg-textarea:disabled {
          opacity: 0.6; cursor: not-allowed;
        }

        /* Custom select arrow */
        .reg-select-wrap { position: relative; }
        .reg-select-wrap .reg-select { padding-right: 36px; cursor: pointer; }
        .reg-select-wrap::after {
          content: '';
          position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
          width: 0; height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid ${T.textMuted};
          pointer-events: none;
        }

        .reg-textarea { resize: vertical; min-height: 88px; }

        .reg-error {
          display: flex; align-items: center; gap: 6px;
          font-size: 12px; font-weight: 500;
          color: #dc2626;
          animation: fadeIn 0.15s ease;
        }
        .reg-error-dot {
          width: 5px; height: 5px;
          background: #dc2626; border-radius: 50%; flex-shrink: 0;
        }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: none; } }

        /* ── Note box ── */
        .reg-note {
          background: linear-gradient(135deg, ${T.accentSubtle} 0%, rgba(255,255,255,0) 100%);
          border: 1.5px solid rgba(31,138,76,0.14);
          border-radius: ${T.radius};
          padding: 18px 22px;
          position: relative; overflow: hidden;
        }
        .reg-note::before {
          content: '';
          position: absolute; left: 0; top: 0; bottom: 0;
          width: 4px; background: ${T.accent};
          border-radius: 0;
        }
        .reg-note-title {
          font-family: ${T.fontDisplay}; font-weight: 700;
          font-size: 13px; color: ${T.accentDim};
          margin-bottom: 10px; text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .reg-note ul { padding-left: 16px; }
        .reg-note li {
          font-size: 13.5px; color: ${T.textSec};
          margin-bottom: 6px; line-height: 1.55;
        }
        .reg-note li:last-child { margin-bottom: 0; }

        /* ── Footer actions ── */
        .reg-actions {
          display: flex; flex-wrap: wrap; gap: 14px;
          align-items: center; justify-content: space-between;
          padding-top: 8px;
        }
        @media (max-width: 480px) {
          .reg-actions { flex-direction: column-reverse; }
          .reg-actions .gw-btn-primary,
          .reg-actions .gw-btn-ghost { width: 100%; justify-content: center; }
        }

        /* ── Modal overlay ── */
        .modal-overlay {
          position: fixed; inset: 0; z-index: 9999;
          background: rgba(10,24,18,0.55);
          backdrop-filter: blur(6px);
          display: flex; align-items: center; justify-content: center;
          padding: 20px;
          animation: overlayIn 0.22s ease;
        }
        @keyframes overlayIn { from { opacity: 0; } to { opacity: 1; } }

        .modal-card {
          position: relative;
          background: #fff;
          border-radius: 22px;
          padding: clamp(32px, 5vw, 48px) clamp(28px, 5vw, 44px);
          max-width: 420px; width: 100%;
          text-align: center;
          box-shadow: 0 24px 72px rgba(10,24,18,0.22), 0 4px 16px rgba(10,24,18,0.08);
          animation: cardIn 0.3s cubic-bezier(.34,1.56,.64,1);
        }
        @keyframes cardIn { from { opacity: 0; transform: scale(0.88) translateY(20px); } to { opacity: 1; transform: none; } }

        .modal-card--success { border-top: 4px solid ${T.accent}; }
        .modal-card--error   { border-top: 4px solid #ef4444; }

        .modal-close-btn {
          position: absolute; top: 16px; right: 16px;
          width: 32px; height: 32px;
          background: ${T.surfaceHigh};
          border: none; border-radius: 50%;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          color: ${T.textMuted}; transition: all 0.15s;
        }
        .modal-close-btn:hover { background: ${T.borderMid}; color: ${T.textPrimary}; }

        .modal-icon-ring {
          width: 68px; height: 68px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 20px;
        }
        .modal-icon-ring--success {
          background: ${T.accentGlow};
          color: ${T.accent};
          box-shadow: 0 0 0 8px ${T.accentSubtle};
        }
        .modal-icon-ring--error {
          background: rgba(239,68,68,0.1);
          color: #ef4444;
          box-shadow: 0 0 0 8px rgba(239,68,68,0.06);
        }

        .modal-title {
          font-family: ${T.fontDisplay}; font-weight: 800;
          font-size: 22px; color: ${T.textPrimary};
          margin-bottom: 10px;
        }
        .modal-body {
          font-size: 14.5px; color: ${T.textSec};
          line-height: 1.65; margin-bottom: 28px;
        }

        .modal-action-btn {
          display: inline-flex; align-items: center; justify-content: center;
          padding: 13px 32px; border-radius: ${T.radiusSm};
          font-family: ${T.fontDisplay}; font-weight: 700; font-size: 14.5px;
          cursor: pointer; border: none; transition: all 0.2s; width: 100%;
        }
        .modal-action-btn--success {
          background: ${T.accent}; color: #fff;
          box-shadow: 0 4px 16px rgba(31,138,76,0.3);
        }
        .modal-action-btn--success:hover { background: ${T.accentDim}; transform: translateY(-1px); }
        .modal-action-btn--error {
          background: #ef4444; color: #fff;
          box-shadow: 0 4px 16px rgba(239,68,68,0.28);
        }
        .modal-action-btn--error:hover { background: #dc2626; transform: translateY(-1px); }

        /* ── CTA section ── */
        .reg-cta {
          background: linear-gradient(135deg, ${T.accentDim} 0%, ${T.accent} 100%);
          border-radius: ${T.radiusLg};
          padding: clamp(32px,5vw,52px) clamp(28px,4vw,52px);
          display: flex; flex-wrap: wrap;
          align-items: center; justify-content: space-between;
          gap: 24px;
        }
        .reg-cta h2 {
          font-family: ${T.fontDisplay}; font-weight: 800;
          font-size: clamp(20px,3vw,30px); color: #fff; margin-bottom: 8px;
        }
        .reg-cta p { font-size: clamp(13px,1.4vw,15px); color: rgba(255,255,255,0.76); max-width: 440px; }
      `}</style>

      {/* ── Modal ─────────────────────────────────────────────────────────── */}
      {modal && (
        <Modal
          type={modal.type}
          message={modal.message}
          onClose={() => setModal(null)}
        />
      )}

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div style={{
        padding: "clamp(40px,10vw,20px) 0 clamp(40px,5vw,20px)",
        background: T.bgDeep,
        textAlign: "center",
        borderBottom: `1px solid ${T.border}`,
      }}>
      </div>

      {/* ── Progress bar ──────────────────────────────────────────────────── */}
      <div className="reg-progress-wrap">
        <div className="reg-progress-inner">
          <div className="reg-progress-bar-track">
            <div className="reg-progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="reg-progress-label">
            <span>{filledCount}</span>/{requiredKeys.length} fields
          </div>
        </div>
      </div>

      {/* ── Form ──────────────────────────────────────────────────────────── */}
      <section style={{ padding: "clamp(40px,2vw,80px) 0 clamp(64px,8vw,112px)", background: T.bg }}>
        <div className="gw-container">
          <form onSubmit={handleSubmit} noValidate>
            <div className="reg-cards-stack">

              {/* ── Applicant Information ── */}
              <SectionCard icon={<IconUser />} title="Applicant Information" badge="Personal details">
                <div className="reg-grid-2">
                  <Field label="Full Name" required error={fieldErrors.name}>
                    <input
                      type="text" name="name" className={`reg-input${fieldErrors.name ? " has-error" : ""}`}
                      placeholder="e.g. John Doe"
                      value={formData.name} onChange={handleChange} disabled={loading}
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Designation" required error={fieldErrors.designation}>
                    <input
                      type="text" name="designation" className={`reg-input${fieldErrors.designation ? " has-error" : ""}`}
                      placeholder="e.g. Senior Analyst"
                      value={formData.designation} onChange={handleChange} disabled={loading}
                    />
                  </Field>
                  <Field label="Organization" required error={fieldErrors.organization}>
                    <input
                      type="text" name="organization" className={`reg-input${fieldErrors.organization ? " has-error" : ""}`}
                      placeholder="Company or institution name"
                      value={formData.organization} onChange={handleChange} disabled={loading}
                      autoComplete="organization"
                    />
                  </Field>
                  <Field label="Education Qualification" required error={fieldErrors.education}>
                    <input
                      type="text" name="education" className={`reg-input${fieldErrors.education ? " has-error" : ""}`}
                      placeholder="e.g. B.Sc. in Geography"
                      value={formData.education} onChange={handleChange} disabled={loading}
                    />
                  </Field>
                  <Field label="Office Address" required error={fieldErrors.office_address}>
                    <textarea
                      name="office_address" className={`reg-textarea${fieldErrors.office_address ? " has-error" : ""}`}
                      placeholder="Street, City, District"
                      value={formData.office_address} onChange={handleChange} disabled={loading}
                      style={{ minHeight: 80 }}
                    />
                  </Field>
                  <Field label="Mailing Address" required error={fieldErrors.mailing_address}>
                    <textarea
                      name="mailing_address" className={`reg-textarea${fieldErrors.mailing_address ? " has-error" : ""}`}
                      placeholder="If different from office address"
                      value={formData.mailing_address} onChange={handleChange} disabled={loading}
                      style={{ minHeight: 80 }}
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* ── Contact Information ── */}
              <SectionCard icon={<IconContact />} title="Contact Information" badge="How we'll reach you">
                <div className="reg-grid-2">
                  <Field label="Mobile / Contact Number" required error={fieldErrors.mobile}>
                    <input
                      type="tel" name="mobile" className={`reg-input${fieldErrors.mobile ? " has-error" : ""}`}
                      placeholder="+880 1X XX XX XXXX"
                      value={formData.mobile} onChange={handleChange} disabled={loading}
                      autoComplete="tel"
                    />
                  </Field>
                  <Field label="Email Address" required error={fieldErrors.email}>
                    <input
                      type="email" name="email" className={`reg-input${fieldErrors.email ? " has-error" : ""}`}
                      placeholder="you@example.com"
                      value={formData.email} onChange={handleChange} disabled={loading}
                      autoComplete="email"
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* ── Technical Skills ── */}
              <SectionCard icon={<IconBrain />} title="Technical Skills" badge="Your experience level">
                <div className="reg-grid-3">
                  <Field label="Level of Computer Skills" required error={fieldErrors.computer_skill}>
                    <div className="reg-select-wrap">
                      <select
                        name="computer_skill" className={`reg-select${fieldErrors.computer_skill ? " has-error" : ""}`}
                        value={formData.computer_skill} onChange={handleChange} disabled={loading}
                      >
                        <option value="">Select level…</option>
                        {COMPUTER_SKILLS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                  </Field>
                  <Field label="Prior GIS Experience" required error={fieldErrors.gis_experience}>
                    <div className="reg-select-wrap">
                      <select
                        name="gis_experience" className={`reg-select${fieldErrors.gis_experience ? " has-error" : ""}`}
                        value={formData.gis_experience} onChange={handleChange} disabled={loading}
                      >
                        <option value="">Yes or No…</option>
                        {GIS_EXPERIENCE.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                  </Field>
                  <Field label="Level of GIS Experience" required error={fieldErrors.experience_level}>
                    <div className="reg-select-wrap">
                      <select
                        name="experience_level" className={`reg-select${fieldErrors.experience_level ? " has-error" : ""}`}
                        value={formData.experience_level} onChange={handleChange} disabled={loading}
                      >
                        <option value="">Select level…</option>
                        {EXPERIENCE_LEVELS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                  </Field>
                </div>
              </SectionCard>

              {/* ── Payment Information ── */}
              <SectionCard icon={<IconCard />} title="Payment Information" badge="Fee payment details">
                <div className="reg-grid-3">
                  <Field label="Payment Selected By" required error={fieldErrors.payment}>
                    <div className="reg-select-wrap">
                      <select
                        name="payment" className={`reg-select${fieldErrors.payment ? " has-error" : ""}`}
                        value={formData.payment} onChange={handleChange} disabled={loading}
                      >
                        <option value="">Select…</option>
                        {PAYMENT_BY.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                  </Field>
                  <Field label="Payment Type" required error={fieldErrors.payment_type}>
                    <div className="reg-select-wrap">
                      <select
                        name="payment_type" className={`reg-select${fieldErrors.payment_type ? " has-error" : ""}`}
                        value={formData.payment_type} onChange={handleChange} disabled={loading}
                      >
                        <option value="">Select type…</option>
                        {PAYMENT_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                  </Field>
                  <Field label="Transaction ID" required error={fieldErrors.transaction_id}>
                    <input
                      type="text" name="transaction_id" className={`reg-input${fieldErrors.transaction_id ? " has-error" : ""}`}
                      placeholder="Bank/mobile transaction ref."
                      value={formData.transaction_id} onChange={handleChange} disabled={loading}
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* ── Note ── */}
              <div className="reg-note">
                <div className="reg-note-title">Important Notes</div>
                <ul>
                  <li>During the training period GPAD will provide snacks and tea.</li>
                  <li>Participants will receive all lectures and training materials as soft copy (DVD version).</li>
                  <li>GPAD will highly encourage you to bring your own laptop during the training period.</li>
                </ul>
              </div>

              {/* ── Actions ── */}
              <div className="reg-actions">
                <button
                  type="submit"
                  className="gw-btn-primary"
                  disabled={loading}
                  style={{ minWidth: 190 }}
                >
                  {loading ? (
                    <><span className="gw-spinner" /> Submitting…</>
                  ) : (
                    <>Submit Registration →</>
                  )}
                </button>
                <Link to="/" className="gw-btn-ghost">
                  ← Back to Home
                </Link>
              </div>

            </div>
          </form>
        </div>
      </section>

    </>
  );
}