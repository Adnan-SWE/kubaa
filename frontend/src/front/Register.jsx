/**
 * Register.jsx — KUBAA Member Registration
 * Single self-contained component. No API calls (mock submit only).
 * Ready for future Laravel + Sanctum integration.
 */

import { useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";

// ─── Design Tokens (mirrors Home.jsx) ───────────────────────────────────────

const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",
  borderFocus: "#27ae60",

  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243,156,18,0.18)",

  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39,174,96,0.16)",
  greenSoft: "#e8f8ef",

  blue: "#3498db",
  blueDim: "#2e86c1",

  error: "#e74c3c",
  errorBg: "#fdf2f2",

  textPrimary: "#1e293b",
  textSec: "#475569",
  textMuted: "#94a3b8",

  font: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
};

// ─── Constants ───────────────────────────────────────────────────────────────

const GENDERS = ["Male", "Female", "Other"];
const BLOOD_GROUPS = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"];
const DEGREES = [
  "B.Sc. Engineering",
  "B.Sc. (Hons)",
  "B.A. (Hons)",
  "B.B.A.",
  "M.Sc.",
  "M.A.",
  "M.B.A.",
  "M.Engg.",
  "Ph.D.",
  "Other",
];
const MAX_IMG_MB = 2;
const ALLOWED_IMG_TYPES = ["image/jpeg", "image/png", "image/webp"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function passwordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "transparent" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const levels = [
    { label: "Too short", color: T.error },
    { label: "Weak", color: T.error },
    { label: "Fair", color: T.accent },
    { label: "Good", color: T.blue },
    { label: "Strong", color: T.green },
  ];
  return { score, ...levels[score] };
}

function validate(fields, imageFile) {
  const errs = {};
  if (!fields.member_studentid.trim()) errs.member_studentid = "Student ID is required.";
  else if (!/^[A-Za-z0-9\-_]{4,20}$/.test(fields.member_studentid.trim()))
    errs.member_studentid = "Student ID must be 4–20 alphanumeric characters.";

  if (!fields.member_name.trim()) errs.member_name = "Full name is required.";
  else if (fields.member_name.trim().length < 3) errs.member_name = "Name must be at least 3 characters.";

  if (!fields.member_email.trim()) errs.member_email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.member_email.trim()))
    errs.member_email = "Enter a valid email address.";

  if (!fields.member_mobile.trim()) errs.member_mobile = "Mobile number is required.";
  else if (!/^(\+?880|0)1[3-9]\d{8}$/.test(fields.member_mobile.replace(/\s/g, "")))
    errs.member_mobile = "Enter a valid Bangladeshi mobile number.";

  if (!fields.member_gender) errs.member_gender = "Please select your gender.";
  if (!fields.member_dob) errs.member_dob = "Date of birth is required.";
  if (!fields.member_degree.trim()) errs.member_degree = "Degree / Department is required.";
  if (!fields.member_batch.trim()) errs.member_batch = "Batch / Session is required.";
  if (!fields.member_bloodgroup) errs.member_bloodgroup = "Please select your blood group.";

  if (!fields.member_password) errs.member_password = "Password is required.";
  else if (fields.member_password.length < 8) errs.member_password = "Password must be at least 8 characters.";

  if (!fields.confirm_password) errs.confirm_password = "Please confirm your password.";
  else if (fields.member_password !== fields.confirm_password)
    errs.confirm_password = "Passwords do not match.";

  if (!fields.terms) errs.terms = "You must agree to the terms and conditions.";

  if (imageFile) {
    if (!ALLOWED_IMG_TYPES.includes(imageFile.type))
      errs.member_profilepic = "Only JPG, PNG, or WEBP images are allowed.";
    else if (imageFile.size > MAX_IMG_MB * 1024 * 1024)
      errs.member_profilepic = `Image must be smaller than ${MAX_IMG_MB} MB.`;
  }

  return errs;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ icon, title, subtitle }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: "linear-gradient(135deg, rgba(39,174,96,0.12) 0%, rgba(243,156,18,0.12) 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: T.greenDim,
          }}
        >
          {icon}
        </div>
        <h3
          style={{
            fontFamily: T.font,
            fontWeight: 800,
            fontSize: 15,
            color: T.textPrimary,
            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </h3>
      </div>
      {subtitle && (
        <p style={{ fontFamily: T.font, fontSize: 12.5, color: T.textMuted, paddingLeft: 46 }}>
          {subtitle}
        </p>
      )}
      <div
        style={{
          height: 1,
          background: "linear-gradient(90deg, rgba(39,174,96,0.25) 0%, transparent 100%)",
          marginTop: 14,
        }}
      />
    </div>
  );
}

function Field({ label, required, error, hint, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label
        style={{
          fontFamily: T.font,
          fontWeight: 600,
          fontSize: 12.5,
          color: error ? T.error : T.textSec,
          letterSpacing: "0.02em",
        }}
      >
        {label}
        {required && (
          <span style={{ color: T.error, marginLeft: 3 }}>*</span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span style={{ fontFamily: T.font, fontSize: 11, color: T.textMuted }}>{hint}</span>
      )}
      {error && (
        <span
          style={{
            fontFamily: T.font,
            fontSize: 11.5,
            color: T.error,
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <span>⚠</span> {error}
        </span>
      )}
    </div>
  );
}

const inputBase = (hasError, focused) => ({
  width: "100%",
  padding: "10px 13px",
  fontFamily: T.font,
  fontSize: 14,
  color: T.textPrimary,
  background: T.surface,
  border: `1.5px solid ${hasError ? T.error : focused ? T.borderFocus : T.borderMid}`,
  borderRadius: T.radiusSm,
  outline: "none",
  transition: "border-color 0.18s, box-shadow 0.18s",
  boxShadow: focused
    ? `0 0 0 3px ${hasError ? "rgba(231,76,60,0.12)" : T.greenGlow}`
    : "none",
  appearance: "none",
  WebkitAppearance: "none",
});

function Input({ name, type = "text", value, onChange, error, placeholder, min, max, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      min={min}
      max={max}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={inputBase(!!error, focused)}
      {...rest}
    />
  );
}

function Select({ name, value, onChange, error, children }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <select
        name={name}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...inputBase(!!error, focused),
          paddingRight: 34,
          cursor: "pointer",
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' stroke='%2394a3b8' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3C/svg%3E")`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 12px center",
        }}
      >
        {children}
      </select>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Register() {
  // ── Form state ──
  const [fields, setFields] = useState({
    member_studentid: "",
    member_name: "",
    member_email: "",
    member_mobile: "",
    member_gender: "",
    member_dob: "",
    member_degree: "",
    member_batch: "",
    member_bloodgroup: "",
    member_password: "",
    confirm_password: "",
    terms: false,
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef(null);
  const topRef = useRef(null);

  // ── Handlers ──
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFields((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const handleImageChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
    setErrors((prev) => { const n = { ...prev }; delete n.member_profilepic; return n; });
  }, []);

  const removeImage = useCallback(() => {
    setImageFile(null);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }, []);

  const handleSubmit = useCallback(async () => {
    const errs = validate(fields, imageFile);
    if (Object.keys(errs).length) {
      setErrors(errs);
      // Scroll to first error
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setErrors({});
    setSubmitting(true);

    // ── MOCK: Replace with real API call ──
    // const formData = new FormData();
    // Object.entries(fields).forEach(([k, v]) => formData.append(k, v));
    // if (imageFile) formData.append('member_profilepic', imageFile);
    // await fetch('/api/register', { method: 'POST', body: formData });
    await new Promise((r) => setTimeout(r, 1800));

    setSubmitting(false);
    setSubmitted(true);
  }, [fields, imageFile]);

  const pwStrength = passwordStrength(fields.member_password);

  // ── Success screen ──
  if (submitted) {
    return (
      <>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');`}</style>
        <div
          style={{
            minHeight: "80vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px 20px",
            background: T.bg,
            fontFamily: T.font,
          }}
        >
          <div
            style={{
              background: T.surface,
              borderRadius: T.radiusLg,
              padding: "clamp(36px,6vw,64px) clamp(28px,5vw,56px)",
              maxWidth: 480,
              width: "100%",
              textAlign: "center",
              boxShadow: "0 8px 40px rgba(39,174,96,0.10), 0 2px 12px rgba(0,0,0,0.06)",
              border: `1px solid ${T.border}`,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 24px",
                boxShadow: "0 8px 24px rgba(39,174,96,0.35)",
              }}
            >
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path
                  d="M6 16l8 8L26 8"
                  stroke="#fff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2
              style={{
                fontWeight: 800,
                fontSize: 22,
                color: T.textPrimary,
                marginBottom: 10,
                letterSpacing: "-0.02em",
              }}
            >
              Registration Submitted!
            </h2>
            <p style={{ fontSize: 14, color: T.textSec, lineHeight: 1.65, marginBottom: 8 }}>
              Welcome to KUBAA, <strong>{fields.member_name}</strong>!
            </p>
            <p style={{ fontSize: 13.5, color: T.textMuted, lineHeight: 1.65 }}>
              Your application is under review. You'll receive a confirmation at{" "}
              <strong style={{ color: T.textSec }}>{fields.member_email}</strong> once your
              account is approved by the KUBAA team.
            </p>

            <div
              style={{
                display: "flex",
                gap: 12,
                marginTop: 32,
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              <Link
                to="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 22px",
                  background: "linear-gradient(135deg, #27ae60 0%, #f39c12 100%)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 13.5,
                  borderRadius: T.radiusSm,
                  textDecoration: "none",
                  boxShadow: "0 4px 14px rgba(39,174,96,0.28)",
                }}
              >
                Back to Home
              </Link>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setFields({
                    member_studentid: "", member_name: "", member_email: "",
                    member_mobile: "", member_gender: "", member_dob: "",
                    member_degree: "", member_batch: "", member_bloodgroup: "",
                    member_password: "", confirm_password: "", terms: false,
                  });
                  setImageFile(null);
                  setImagePreview(null);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 22px",
                  background: T.surface,
                  color: T.textSec,
                  fontWeight: 600,
                  fontSize: 13.5,
                  borderRadius: T.radiusSm,
                  border: `1.5px solid ${T.borderMid}`,
                  cursor: "pointer",
                  fontFamily: T.font,
                }}
              >
                Register Another
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ── Form ──
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .reg-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }
        @media (max-width: 600px) {
          .reg-grid-2 { grid-template-columns: 1fr; }
        }

        .reg-img-zone {
          border: 2px dashed ${T.borderMid};
          border-radius: ${T.radius};
          padding: 28px 20px;
          text-align: center;
          cursor: pointer;
          transition: border-color 0.18s, background 0.18s;
          background: ${T.bg};
        }
        .reg-img-zone:hover {
          border-color: ${T.green};
          background: ${T.greenSoft};
        }

        .reg-pw-toggle {
          position: absolute;
          right: 11px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: ${T.textMuted};
          display: flex;
          align-items: center;
          padding: 2px;
          font-family: ${T.font};
        }
        .reg-pw-toggle:hover { color: ${T.textSec}; }

        .reg-submit-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #27ae60 0%, #f39c12 100%);
          color: #fff;
          font-family: ${T.font};
          font-weight: 800;
          font-size: 15px;
          border: none;
          border-radius: ${T.radiusSm};
          cursor: pointer;
          letter-spacing: 0.01em;
          box-shadow: 0 4px 16px rgba(39,174,96,0.28);
          transition: opacity 0.18s, transform 0.18s, box-shadow 0.18s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .reg-submit-btn:hover:not(:disabled) {
          opacity: 0.93;
          transform: translateY(-1px);
          box-shadow: 0 6px 22px rgba(39,174,96,0.34);
        }
        .reg-submit-btn:disabled { opacity: 0.65; cursor: not-allowed; transform: none; }

        @keyframes reg-spin { to { transform: rotate(360deg); } }
        .reg-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.35);
          border-top-color: #fff;
          border-radius: 50%;
          animation: reg-spin 0.7s linear infinite;
          flex-shrink: 0;
        }
      `}</style>

      <div
        ref={topRef}
        style={{
          minHeight: "100vh",
          background: T.bg,
          fontFamily: T.font,
          padding: "clamp(32px,6vw,72px) clamp(16px,4vw,24px)",
        }}
      >
        {/* ── Page header ── */}
        <div style={{ maxWidth: 780, margin: "0 auto 32px" }}>
          <h1
            style={{
              fontWeight: 800,
              fontSize: "clamp(22px,3.5vw,42px)",
              color: T.textPrimary,
              letterSpacing: "-0.03em",
              lineHeight: 1.15,
              marginBottom: 10,
            }}
          >
            Join{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #27ae60 0%, #f39c12 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              KUBAA
            </span>
          </h1>
          <p style={{ fontSize: 14, color: T.textSec, lineHeight: 1.65 }}>
            Complete the form below to register as a KUBAA member. All fields marked{" "}
            <span style={{ color: T.error }}>*</span> are required.
          </p>
        </div>

        {/* ── Error summary ── */}
        {Object.keys(errors).length > 0 && (
          <div
            style={{
              maxWidth: 780,
              margin: "0 auto 20px",
              background: T.errorBg,
              border: `1.5px solid rgba(231,76,60,0.25)`,
              borderRadius: T.radiusSm,
              padding: "13px 16px",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 2L1.5 15.5h15L9 2z" stroke={T.error} strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M9 8v3.5" stroke={T.error} strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="9" cy="13.5" r="0.8" fill={T.error} />
              </svg>
            </span>
            <div>
              <p style={{ fontWeight: 700, fontSize: 13, color: T.error, marginBottom: 3 }}>
                Please fix {Object.keys(errors).length} error{Object.keys(errors).length > 1 ? "s" : ""} before continuing.
              </p>
              <p style={{ fontSize: 12.5, color: "#c0392b" }}>
                Check highlighted fields below.
              </p>
            </div>
          </div>
        )}

        {/* ── Card ── */}
        <div
          style={{
            maxWidth: 780,
            margin: "0 auto",
            background: T.surface,
            borderRadius: T.radiusLg,
            border: `1px solid ${T.border}`,
            boxShadow: "0 4px 28px rgba(0,0,0,0.05)",
            overflow: "hidden",
          }}
        >
          {/* Card top accent bar */}
          <div
            style={{
              height: 4,
              background: "linear-gradient(90deg, #27ae60 0%, #f39c12 50%, #3498db 100%)",
            }}
          />

          <div style={{ padding: "clamp(24px,5vw,44px)" }}>

            {/* ══════════════════════════════════════
                SECTION 1 — Personal Information
            ══════════════════════════════════════ */}
            <SectionHeader
              icon={
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <circle cx="9" cy="6" r="3.2" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M2.5 16c0-3.59 2.91-6.5 6.5-6.5s6.5 2.91 6.5 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              }
              title="Personal Information"
              subtitle="Your basic contact and identity details."
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 18, marginBottom: 36 }}>
              <div className="reg-grid-2">
                <Field label="Student ID" required error={errors.member_studentid}>
                  <Input
                    name="member_studentid"
                    value={fields.member_studentid}
                    onChange={handleChange}
                    error={errors.member_studentid}
                    placeholder="e.g. 1504030"
                  />
                </Field>
                <Field label="Full Name" required error={errors.member_name}>
                  <Input
                    name="member_name"
                    value={fields.member_name}
                    onChange={handleChange}
                    error={errors.member_name}
                    placeholder="As on your official ID"
                  />
                </Field>
              </div>

              <div className="reg-grid-2">
                <Field label="Email Address" required error={errors.member_email}>
                  <Input
                    name="member_email"
                    type="email"
                    value={fields.member_email}
                    onChange={handleChange}
                    error={errors.member_email}
                    placeholder="you@example.com"
                  />
                </Field>
                <Field
                  label="Mobile Number"
                  required
                  error={errors.member_mobile}
                >
                  <Input
                    name="member_mobile"
                    type="tel"
                    value={fields.member_mobile}
                    onChange={handleChange}
                    error={errors.member_mobile}
                    placeholder="XXXXXXXXX"
                  />
                </Field>
              </div>

              <div className="reg-grid-2">
                <Field label="Gender" required error={errors.member_gender}>
                  <Select
                    name="member_gender"
                    value={fields.member_gender}
                    onChange={handleChange}
                    error={errors.member_gender}
                  >
                    <option value="">Select gender</option>
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Date of Birth" required error={errors.member_dob}>
                  <Input
                    name="member_dob"
                    type="date"
                    value={fields.member_dob}
                    onChange={handleChange}
                    error={errors.member_dob}
                    max={new Date().toISOString().split("T")[0]}
                  />
                </Field>
              </div>
            </div>

            {/* ══════════════════════════════════════
                SECTION 2 — Academic Information
            ══════════════════════════════════════ */}
            <SectionHeader
              icon={
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 2L17 6l-8 4L1 6l8-4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <path d="M4 8.5V13c0 1.38 2.24 2.5 5 2.5s5-1.12 5-2.5V8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M17 6v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              }
              title="Academic Information"
              subtitle="Your degree and batch at Khulna University."
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 18, marginBottom: 36 }}>
              <div className="reg-grid-2">
                <Field label="Degree / Department" required error={errors.member_degree}>
                  <Select
                    name="member_degree"
                    value={fields.member_degree}
                    onChange={handleChange}
                    error={errors.member_degree}
                  >
                    <option value="">Select degree</option>
                    {DEGREES.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Batch / Session"
                  required
                  error={errors.member_batch}
                  hint="e.g. 2015–16 or Batch 12"
                >
                  <Input
                    name="member_batch"
                    value={fields.member_batch}
                    onChange={handleChange}
                    error={errors.member_batch}
                    placeholder="e.g. 2015–16"
                  />
                </Field>
              </div>
            </div>

            {/* ══════════════════════════════════════
                SECTION 3 — Additional Information
            ══════════════════════════════════════ */}
            <SectionHeader
              icon={
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 2C6.5 2 4 4 4 7c0 4 5 9 5 9s5-5 5-9c0-3-2.5-5-5-5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <circle cx="9" cy="7" r="1.8" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              }
              title="Additional Information"
              subtitle="Blood group and profile photo."
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 36 }}>
              <Field label="Blood Group" required error={errors.member_bloodgroup}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  {BLOOD_GROUPS.map((bg) => {
                    const selected = fields.member_bloodgroup === bg;
                    return (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => {
                          setFields((p) => ({ ...p, member_bloodgroup: bg }));
                          setErrors((p) => { const n = { ...p }; delete n.member_bloodgroup; return n; });
                        }}
                        style={{
                          padding: "7px 14px",
                          borderRadius: 8,
                          border: `1.5px solid ${selected ? T.green : errors.member_bloodgroup ? T.error : T.borderMid}`,
                          background: selected ? T.greenSoft : T.surface,
                          color: selected ? T.greenDim : T.textSec,
                          fontFamily: T.font,
                          fontWeight: selected ? 700 : 500,
                          fontSize: 13,
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        {bg}
                      </button>
                    );
                  })}
                </div>
                {errors.member_bloodgroup && (
                  <span style={{ fontFamily: T.font, fontSize: 11.5, color: T.error, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                    <span>⚠</span> {errors.member_bloodgroup}
                  </span>
                )}
              </Field>

              {/* Profile picture */}
              <Field
                label="Profile Photo"
                error={errors.member_profilepic}
                hint="JPG, PNG or WEBP · Max 2 MB · Optional"
              >
                {imagePreview ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div
                      style={{
                        width: 88,
                        height: 88,
                        borderRadius: T.radius,
                        overflow: "hidden",
                        border: `2px solid ${T.green}`,
                        flexShrink: 0,
                        boxShadow: "0 4px 14px rgba(39,174,96,0.18)",
                      }}
                    >
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <p style={{ fontSize: 13, color: T.textSec, fontWeight: 600 }}>
                        {imageFile?.name}
                      </p>
                      <p style={{ fontSize: 12, color: T.textMuted }}>
                        {(imageFile?.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          style={{
                            padding: "5px 12px",
                            fontSize: 12,
                            fontFamily: T.font,
                            fontWeight: 600,
                            color: T.green,
                            border: `1.5px solid ${T.green}`,
                            borderRadius: 7,
                            background: T.greenSoft,
                            cursor: "pointer",
                          }}
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={removeImage}
                          style={{
                            padding: "5px 12px",
                            fontSize: 12,
                            fontFamily: T.font,
                            fontWeight: 600,
                            color: T.error,
                            border: `1.5px solid rgba(231,76,60,0.3)`,
                            borderRadius: 7,
                            background: T.errorBg,
                            cursor: "pointer",
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className="reg-img-zone"
                    onClick={() => fileRef.current?.click()}
                    style={{
                      border: errors.member_profilepic
                        ? `2px dashed ${T.error}`
                        : undefined,
                      background: errors.member_profilepic ? T.errorBg : undefined,
                    }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: "linear-gradient(135deg, rgba(39,174,96,0.12) 0%, rgba(243,156,18,0.12) 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 10px",
                        color: T.greenDim,
                      }}
                    >
                      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                        <path d="M8 4H4a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2h-4l-1.5-2h-5L8 4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                        <circle cx="11" cy="11" r="3" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                    </div>
                    <p style={{ fontWeight: 700, fontSize: 13, color: T.textSec, marginBottom: 4 }}>
                      Click to upload photo
                    </p>
                    <p style={{ fontSize: 12, color: T.textMuted }}>JPG, PNG, WEBP — max 2 MB</p>
                  </div>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                />
              </Field>
            </div>

            {/* ══════════════════════════════════════
                SECTION 4 — Account Security
            ══════════════════════════════════════ */}
            <SectionHeader
              icon={
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <rect x="3.5" y="8" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M6 8V5.5a3 3 0 016 0V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="9" cy="12" r="1.2" fill="currentColor" />
                </svg>
              }
              title="Account Security"
              subtitle="Choose a strong password to protect your account."
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 18, marginBottom: 36 }}>
              <div className="reg-grid-2">
                {/* Password */}
                <Field label="Password" required error={errors.member_password}>
                  <div style={{ position: "relative" }}>
                    <Input
                      name="member_password"
                      type={showPassword ? "text" : "password"}
                      value={fields.member_password}
                      onChange={handleChange}
                      error={errors.member_password}
                      placeholder="Min. 8 characters"
                    />
                    <button
                      type="button"
                      className="reg-pw-toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
                          <path d="M2 2l13 13M6.9 6.1A3 3 0 019.9 9.9M1.5 8.5S4 3.5 8.5 3.5M15.5 8.5S13 13.5 8.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
                          <ellipse cx="8.5" cy="8.5" rx="3" ry="3" stroke="currentColor" strokeWidth="1.5" />
                          <path d="M1.5 8.5S4 3.5 8.5 3.5 15.5 8.5 15.5 8.5 13 13.5 8.5 13.5 1.5 8.5 1.5 8.5z" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {/* Strength bar */}
                  {fields.member_password && (
                    <div style={{ marginTop: 8 }}>
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          marginBottom: 4,
                        }}
                      >
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            style={{
                              flex: 1,
                              height: 4,
                              borderRadius: 99,
                              background: i <= pwStrength.score ? pwStrength.color : T.borderMid,
                              transition: "background 0.25s",
                            }}
                          />
                        ))}
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: pwStrength.color,
                        }}
                      >
                        {pwStrength.label}
                      </span>
                    </div>
                  )}
                </Field>

                {/* Confirm password */}
                <Field label="Confirm Password" required error={errors.confirm_password}>
                  <div style={{ position: "relative" }}>
                    <Input
                      name="confirm_password"
                      type={showConfirm ? "text" : "password"}
                      value={fields.confirm_password}
                      onChange={handleChange}
                      error={errors.confirm_password}
                      placeholder="Re-enter password"
                    />
                    <button
                      type="button"
                      className="reg-pw-toggle"
                      onClick={() => setShowConfirm((v) => !v)}
                      tabIndex={-1}
                      aria-label={showConfirm ? "Hide password" : "Show password"}
                    >
                      {showConfirm ? (
                        <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
                          <path d="M2 2l13 13M6.9 6.1A3 3 0 019.9 9.9M1.5 8.5S4 3.5 8.5 3.5M15.5 8.5S13 13.5 8.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
                          <ellipse cx="8.5" cy="8.5" rx="3" ry="3" stroke="currentColor" strokeWidth="1.5" />
                          <path d="M1.5 8.5S4 3.5 8.5 3.5 15.5 8.5 15.5 8.5 13 13.5 8.5 13.5 1.5 8.5 1.5 8.5z" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {/* Match indicator */}
                  {fields.confirm_password && fields.member_password && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color:
                          fields.confirm_password === fields.member_password
                            ? T.green
                            : T.error,
                        marginTop: 4,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      {fields.confirm_password === fields.member_password
                        ? "✓ Passwords match"
                        : "✗ Passwords do not match"}
                    </span>
                  )}
                </Field>
              </div>

              {/* Password tips */}
              <div
                style={{
                  background: T.surfaceHigh,
                  border: `1px solid ${T.border}`,
                  borderRadius: T.radiusSm,
                  padding: "12px 15px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "6px 20px",
                }}
              >
                {[
                  ["8+ characters", fields.member_password.length >= 8],
                  ["Uppercase letter", /[A-Z]/.test(fields.member_password)],
                  ["Number", /[0-9]/.test(fields.member_password)],
                  ["Special character", /[^A-Za-z0-9]/.test(fields.member_password)],
                ].map(([tip, met]) => (
                  <span
                    key={tip}
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: met ? T.greenDim : T.textMuted,
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: "50%",
                        background: met ? T.green : T.borderMid,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontSize: 8,
                        flexShrink: 0,
                        transition: "background 0.2s",
                      }}
                    >
                      {met ? "✓" : ""}
                    </span>
                    {tip}
                  </span>
                ))}
              </div>
            </div>

            {/* ══════════════════════════════════════
                Terms & Submit
            ══════════════════════════════════════ */}
            <div
              style={{
                borderTop: `1px solid ${T.border}`,
                paddingTop: 24,
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
            >
              {/* Terms checkbox */}
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <div style={{ position: "relative", flexShrink: 0, marginTop: 2 }}>
                  <input
                    type="checkbox"
                    name="terms"
                    checked={fields.terms}
                    onChange={handleChange}
                    style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
                  />
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      border: `2px solid ${errors.terms ? T.error : fields.terms ? T.green : T.borderMid}`,
                      background: fields.terms ? T.green : T.surface,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s",
                      boxShadow: fields.terms ? `0 0 0 3px ${T.greenGlow}` : "none",
                    }}
                  >
                    {fields.terms && (
                      <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                        <path d="M1.5 5.5l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: 13.5, color: T.textSec, lineHeight: 1.55 }}>
                    I agree to the{" "}
                    <a
                      href="/constitution"
                      style={{ color: T.green, fontWeight: 700, textDecoration: "none" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      KUBAA Constitution & Terms
                    </a>{" "}
                    and confirm that all provided information is accurate.
                  </span>
                  {errors.terms && (
                    <div style={{ fontSize: 11.5, color: T.error, marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                      <span>⚠</span> {errors.terms}
                    </div>
                  )}
                </div>
              </label>

              {/* Note */}
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(39,174,96,0.06) 0%, rgba(243,156,18,0.06) 100%)",
                  borderRadius: T.radiusSm,
                  border: `1px solid rgba(39,174,96,0.15)`,
                  padding: "12px 15px",
                  fontSize: 12.5,
                  color: T.textSec,
                  lineHeight: 1.6,
                }}
              >
                <strong style={{ color: T.greenDim }}>Note:</strong> Your registration will be
                reviewed by the KUBAA admin team. You will receive a confirmation email once your
                membership is approved.
              </div>

              {/* Submit button */}
              <button
                type="button"
                className="reg-submit-btn"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? (
                  <>
                    <div className="reg-spinner" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
                      <path d="M3 8.5l5 5 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Submit Registration
                  </>
                )}
              </button>

              <p style={{ textAlign: "center", fontSize: 13, color: T.textMuted }}>
                Already a member?{" "}
                <Link to="/login" style={{ color: T.green, fontWeight: 700, textDecoration: "none" }}>
                  Sign in here
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom breathing room */}
        <div style={{ height: 48 }} />
      </div>
    </>
  );
} 