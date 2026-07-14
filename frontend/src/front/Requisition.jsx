/**
 * RequisitionForm.jsx
 *
 * Public page — route: /requisition
 *
 * Purpose: Public requisition form for project/service requests.
 * API: POST /api/requisition  (auth:sanctum — admin)
 *       or expose a public route as needed; form submits to /api/requisition
 *
 * Design system: identical to Registration.jsx.
 * Backend model fields: name, company_name, project, contact, location, email, file
 */

import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/* ─── Design Tokens (mirrored from Registration.jsx) ────────────────────── */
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

/* ─── Constants ──────────────────────────────────────────────────────────── */
const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];
const ALLOWED_FILE_EXTENSIONS = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp";
const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/* ─── Icon helpers ───────────────────────────────────────────────────────── */
const IconUser = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
  </svg>
);
const IconBriefcase = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" />
    <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
    <line x1="12" y1="12" x2="12" y2="16" />
    <line x1="10" y1="14" x2="14" y2="14" />
  </svg>
);
const IconMapPin = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const IconPaperclip = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66L9.41 17.41a2 2 0 01-2.83-2.83l8.49-8.48" />
  </svg>
);
const IconCheck = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const IconX = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
  </svg>
);

/* ─── Modal Component ────────────────────────────────────────────────────── */
function Modal({ type, message, onClose }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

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
          {isSuccess ? "Requisition Submitted!" : "Submission Failed"}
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
function Field({ label, required, error, children, colSpan2 }) {
  return (
    <div className={`reg-field${colSpan2 ? " reg-col-span-2" : ""}`}>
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
export default function RequisitionForm() {
  const initialForm = {
    name: "",
    company_name: "",
    project: "",
    contact: "",
    location: "",
    email: "",
  };

  const [formData, setFormData] = useState(initialForm);
  const [file, setFile]               = useState(null);       // File object
  const [fileError, setFileError]     = useState("");
  const [loading, setLoading]         = useState(false);
  const [modal, setModal]             = useState(null);        // { type, message }
  const [fieldErrors, setFieldErrors] = useState({});
  const fileInputRef                  = useRef(null);

  /* ── Handlers ─────────────────────────────────────────────────────────── */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] ?? null;
    setFileError("");

    if (!selected) {
      setFile(null);
      return;
    }

    if (!ALLOWED_FILE_TYPES.includes(selected.type)) {
      setFileError("Invalid file type. Allowed: PDF, DOC, DOCX, JPG, PNG, GIF, WEBP.");
      setFile(null);
      e.target.value = "";
      return;
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setFileError(`File too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.`);
      setFile(null);
      e.target.value = "";
      return;
    }

    setFile(selected);
  };

  const removeFile = () => {
    setFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /* ── Validation ───────────────────────────────────────────────────────── */
  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim())
      errors.name = "Full name is required";

    if (!formData.company_name.trim())
      errors.company_name = "Company / organization name is required";

    if (!formData.project.trim())
      errors.project = "Project / requisition title is required";
    else if (formData.project.trim().length < 5)
      errors.project = "Please provide a more descriptive title (min. 5 characters)";

    if (!formData.contact.trim())
      errors.contact = "Contact number is required";
    else if (!/^[+\d\s\-().]{6,20}$/.test(formData.contact.trim()))
      errors.contact = "Please enter a valid contact number";

    if (!formData.location.trim())
      errors.location = "Location / address is required";

    if (!formData.email.trim())
      errors.email = "Email address is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      errors.email = "Please enter a valid email address";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /* ── Submission ───────────────────────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      const firstErr = document.querySelector(".reg-error");
      if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setLoading(true);

    try {
      let body;
      let headers = {};

      if (file) {
        /* multipart/form-data when a file is attached */
        const fd = new FormData();
        Object.entries(formData).forEach(([k, v]) => fd.append(k, v));
        fd.append("file", file);
        body = fd;
        /* Let browser set Content-Type with boundary */
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(formData);
      }

      const response = await fetch(`${API_BASE}/public/requisitions`, {
        method: "POST",
        headers,
        body,
      });

      const data = await response.json();

      if (!response.ok) {
        /* Laravel 422 validation errors */
        if (response.status === 422 && data.errors) {
          /* Flatten Laravel's array-of-strings format */
          const mapped = {};
          Object.entries(data.errors).forEach(([k, v]) => {
            mapped[k] = Array.isArray(v) ? v[0] : v;
          });
          setFieldErrors(mapped);
          throw new Error("Validation failed");
        }
        throw new Error(data.message || "Submission failed");
      }

      /* ── Success ── */
      setModal({
        type: "success",
        message:
          data.message ||
          "Your requisition has been submitted successfully. Our team will review it and get back to you shortly.",
      });
      setFormData(initialForm);
      setFile(null);
      setFieldErrors({});
      if (fileInputRef.current) fileInputRef.current.value = "";
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const msg =
        err.message === "Validation failed"
          ? "Please correct the highlighted fields and try again."
          : err.message || "Submission failed. Please try again.";
      setModal({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  /* ── Progress indicator ───────────────────────────────────────────────── */
  const requiredKeys = ["name", "company_name", "project", "contact", "location", "email"];
  const filledCount  = requiredKeys.filter((k) => formData[k]?.toString().trim()).length;
  const progress     = Math.round((filledCount / requiredKeys.length) * 100);

  /* ── Formatted file size ──────────────────────────────────────────────── */
  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  /* ════════════════════════════════════════════════════════════════════════
     RENDER
     ════════════════════════════════════════════════════════════════════════ */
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

        /* ── File upload zone ── */
        .req-file-zone {
          border: 2px dashed ${T.borderMid};
          border-radius: ${T.radiusSm};
          padding: 28px 20px;
          text-align: center;
          cursor: pointer;
          background: ${T.bg};
          transition: border-color 0.2s, background 0.2s;
          position: relative;
        }
        .req-file-zone:hover {
          border-color: ${T.accent};
          background: ${T.accentSubtle};
        }
        .req-file-zone.has-error {
          border-color: #dc2626;
          background: #fff8f8;
        }
        .req-file-zone input[type="file"] {
          position: absolute; inset: 0;
          width: 100%; height: 100%;
          opacity: 0; cursor: pointer;
        }
        .req-file-icon {
          width: 44px; height: 44px;
          background: ${T.accentGlow};
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          color: ${T.accent};
          margin: 0 auto 12px;
        }
        .req-file-label {
          font-size: 14px; font-weight: 600; color: ${T.textPrimary};
          margin-bottom: 4px;
        }
        .req-file-hint {
          font-size: 12px; color: ${T.textMuted};
        }

        /* ── File preview chip ── */
        .req-file-preview {
          display: flex; align-items: center; gap: 12px;
          background: ${T.accentSubtle};
          border: 1.5px solid rgba(31,138,76,0.18);
          border-radius: ${T.radiusSm};
          padding: 12px 16px;
          margin-top: 12px;
        }
        .req-file-preview-icon {
          width: 36px; height: 36px;
          background: ${T.accentGlow};
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          color: ${T.accent}; flex-shrink: 0;
        }
        .req-file-preview-info { flex: 1; min-width: 0; }
        .req-file-preview-name {
          font-size: 13.5px; font-weight: 600; color: ${T.textPrimary};
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .req-file-preview-size { font-size: 11.5px; color: ${T.textMuted}; }
        .req-file-remove {
          background: none; border: none;
          cursor: pointer; color: #dc2626;
          display: flex; align-items: center; gap: 4px;
          font-size: 12px; font-weight: 600;
          padding: 6px 10px;
          border-radius: 6px;
          transition: background 0.15s;
          flex-shrink: 0;
        }
        .req-file-remove:hover { background: rgba(220,38,38,0.08); }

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
      `}</style>

      {/* ── Modal ─────────────────────────────────────────────────────────── */}
      {modal && (
        <Modal
          type={modal.type}
          message={modal.message}
          onClose={() => setModal(null)}
        />
      )}

      {/* ── Hero / page header ─────────────────────────────────────────────── */}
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

      {/* ── Form section ──────────────────────────────────────────────────── */}
      <section style={{ padding: "clamp(40px,2vw,80px) 0 clamp(64px,8vw,112px)", background: T.bg }}>
        <div className="gw-container">

          <form onSubmit={handleSubmit} noValidate>
            <div className="reg-cards-stack">

              {/* ── Section 1: Applicant Information ────────────────────── */}
              <SectionCard icon={<IconUser />} title="Applicant Information" badge="Personal & contact details">
                <div className="reg-grid-2">
                  <Field label="Full Name" required error={fieldErrors.name}>
                    <input
                      type="text"
                      name="name"
                      className={`reg-input${fieldErrors.name ? " has-error" : ""}`}
                      placeholder="e.g. Jane Smith"
                      value={formData.name}
                      onChange={handleChange}
                      disabled={loading}
                      autoComplete="name"
                    />
                  </Field>

                  <Field label="Company / Organization" required error={fieldErrors.company_name}>
                    <input
                      type="text"
                      name="company_name"
                      className={`reg-input${fieldErrors.company_name ? " has-error" : ""}`}
                      placeholder="e.g. ABC Consulting Ltd."
                      value={formData.company_name}
                      onChange={handleChange}
                      disabled={loading}
                      autoComplete="organization"
                    />
                  </Field>

                  <Field label="Contact Number" required error={fieldErrors.contact}>
                    <input
                      type="tel"
                      name="contact"
                      className={`reg-input${fieldErrors.contact ? " has-error" : ""}`}
                      placeholder="+880 1X XX XX XXXX"
                      value={formData.contact}
                      onChange={handleChange}
                      disabled={loading}
                      autoComplete="tel"
                    />
                  </Field>

                  <Field label="Email Address" required error={fieldErrors.email}>
                    <input
                      type="email"
                      name="email"
                      className={`reg-input${fieldErrors.email ? " has-error" : ""}`}
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      disabled={loading}
                      autoComplete="email"
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* ── Section 2: Requisition Details ──────────────────────── */}
              <SectionCard icon={<IconBriefcase />} title="Requisition Details" badge="Project & request information">
                <div className="reg-grid-2">
                  <Field label="Project / Requisition Title" required error={fieldErrors.project} colSpan2>
                    <input
                      type="text"
                      name="project"
                      className={`reg-input${fieldErrors.project ? " has-error" : ""}`}
                      placeholder="e.g. GIS Data Collection for Coastal Zone"
                      value={formData.project}
                      onChange={handleChange}
                      disabled={loading}
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* ── Section 3: Location ──────────────────────────────────── */}
              <SectionCard icon={<IconMapPin />} title="Location" badge="Where the work is required">
                <div className="reg-grid-2">
                  <Field label="Location / Address" required error={fieldErrors.location} colSpan2>
                    <textarea
                      name="location"
                      className={`reg-textarea${fieldErrors.location ? " has-error" : ""}`}
                      placeholder="Street, City, District — or project site description"
                      value={formData.location}
                      onChange={handleChange}
                      disabled={loading}
                      style={{ minHeight: 80 }}
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* ── Section 4: Attachment ────────────────────────────────── */}
              <SectionCard icon={<IconPaperclip />} title="Attachment" badge="Supporting documents (optional)">
                <div className="reg-field">
                  <label className="reg-label">
                    Supporting Document
                    <span style={{ color: T.textMuted, fontWeight: 500, textTransform: "none", letterSpacing: 0, marginLeft: 6 }}>
                      (optional — PDF, DOC, DOCX, image · max {MAX_FILE_SIZE_MB} MB)
                    </span>
                  </label>

                  {!file ? (
                    <div className={`req-file-zone${fileError ? " has-error" : ""}`}>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={ALLOWED_FILE_EXTENSIONS}
                        onChange={handleFileChange}
                        disabled={loading}
                        aria-label="Upload supporting document"
                      />
                      <div className="req-file-icon">
                        <IconPaperclip />
                      </div>
                      <div className="req-file-label">Click to upload or drag & drop</div>
                      <div className="req-file-hint">PDF, DOC, DOCX, JPG, PNG — up to {MAX_FILE_SIZE_MB} MB</div>
                    </div>
                  ) : (
                    <div className="req-file-preview">
                      <div className="req-file-preview-icon">
                        <IconPaperclip />
                      </div>
                      <div className="req-file-preview-info">
                        <div className="req-file-preview-name">{file.name}</div>
                        <div className="req-file-preview-size">{formatBytes(file.size)}</div>
                      </div>
                      <button
                        type="button"
                        className="req-file-remove"
                        onClick={removeFile}
                        disabled={loading}
                      >
                        <IconTrash /> Remove
                      </button>
                    </div>
                  )}

                  {fileError && (
                    <div className="reg-error" role="alert">
                      <span className="reg-error-dot" />
                      {fileError}
                    </div>
                  )}
                </div>
              </SectionCard>

              {/* ── Note ── */}
              <div className="reg-note">
                <div className="reg-note-title">Important Notes</div>
                <ul>
                  <li>Please ensure all required fields are filled accurately before submission.</li>
                  <li>Attach any relevant documents, specifications, or reference files to help us process your request faster.</li>
                  <li>Our team will acknowledge your requisition via email within 24 hours of submission.</li>
                </ul>
              </div>

              {/* ── Actions ── */}
              <div className="reg-actions">
                <button
                  type="submit"
                  className="gw-btn-primary"
                  disabled={loading}
                  style={{ minWidth: 210 }}
                >
                  {loading ? (
                    <><span className="gw-spinner" /> Submitting…</>
                  ) : (
                    <>Submit Requisition →</>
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