/**
 * KUBAA — Contact Us page
 * Wired to POST /api/contact via submitContact().
 * All styling/layout is preserved from the original.
 */

import { useState, useEffect, useRef } from "react";
import { submitContact } from "../../src/api/contactApi";
// ─── Combined Color Tokens ──────────────────────────────────────────────
const T = {
  bg: "#f8fafc",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#f1f9f0",
  border: "rgba(0,0,0,0.06)",
  borderMid: "rgba(0,0,0,0.12)",
  accent: "#f39c12",
  accentDim: "#d68910",
  accentGlow: "rgba(243, 156, 18, 0.25)",
  green: "#27ae60",
  greenDim: "#1e8449",
  greenGlow: "rgba(39, 174, 96, 0.20)",
  blue: "#3498db",
  blueDim: "#2e86c1",
  blueGlow: "rgba(52, 152, 219, 0.20)",
  textPrimary: "#1e293b",
  textSec: "#475569",
  textMuted: "#94a3b8",
  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
  error: "#e74c3c",
  errorBg: "rgba(231,76,60,0.06)",
};

const FontImport = () => (
  <style>{`@import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');`}</style>
);

const GlobalStyles = () => (
  <style>{`
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: hidden; }
    body {
      font-family: ${T.fontBody}; font-optical-sizing: auto; font-style: normal;
      background: ${T.bg}; color: ${T.textPrimary};
      line-height: 1.6; -webkit-font-smoothing: antialiased; overflow-x: hidden;
    }
    img { max-width: 100%; display: block; }
    a { color: inherit; text-decoration: none; }
    ul { list-style: none; }
    button { cursor: pointer; border: none; background: none; font-family: inherit; }
    ::selection { background: ${T.accent}; color: #fff; }

    .gw-container { width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 clamp(20px,5vw,64px); }
    main { margin-top: var(--header-h, clamp(56px, 8vw, 80px)); }
    @media (max-width: 1024px) { main { margin-top: var(--header-h, clamp(56px, 8vw, 72px)); } }
    @media (max-width: 640px) { main { margin-top: var(--header-h, 56px); } }

    @keyframes gw-fade-up   { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
    @keyframes gw-pulse-dot { 0%,100% { transform:scale(1); opacity:0.7; } 50% { transform:scale(1.4); opacity:1; } }
    @keyframes gw-spin      { to { transform:rotate(360deg); } }
    @keyframes gw-success-pop { 0%{transform:scale(.85);opacity:0} 60%{transform:scale(1.05)} 100%{transform:scale(1);opacity:1} }

    .gw-reveal { opacity:0; transform:translateY(20px); transition:opacity 0.55s ease, transform 0.55s ease; }
    .gw-reveal.visible { opacity:1; transform:translateY(0); }

    .gw-btn-primary {
      display:inline-flex; align-items:center; gap:8px;
      padding: 13px 26px;
      background: ${T.accent}; color:#fff;
      font-family:${T.fontDisplay}; font-weight:700; font-size:14px;
      border-radius:${T.radiusSm}; transition:all 0.22s cubic-bezier(.4,0,.2,1);
      letter-spacing:0.3px; white-space:nowrap;
      box-shadow: 0 2px 12px ${T.accentGlow};
    }
    .gw-btn-primary:hover { background:${T.accentDim}; transform:translateY(-2px); box-shadow:0 8px 22px ${T.accentGlow}; }
    .gw-btn-primary:active { transform:translateY(0); box-shadow:0 2px 8px ${T.accentGlow}; }
    .gw-btn-primary:disabled { opacity:0.65; cursor:not-allowed; transform:none; }
    .gw-btn-ghost {
      display:inline-flex; align-items:center; gap:8px;
      padding: 13px 26px;
      background:#fff; border:1.5px solid ${T.borderMid};
      color:${T.textPrimary}; font-family:${T.fontDisplay}; font-weight:700; font-size:14px;
      border-radius:${T.radiusSm}; transition:all 0.22s cubic-bezier(.4,0,.2,1); white-space:nowrap;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .gw-btn-ghost:hover {
      background:${T.surfaceHigh}; border-color:${T.accent}; color:${T.accentDim};
      transform:translateY(-2px); box-shadow:0 6px 18px rgba(0,0,0,0.08);
    }
    @media (max-width: 640px) {
      .gw-btn-primary, .gw-btn-ghost { padding: 11px 20px !important; font-size: 13px !important; }
    }

    .gw-card {
      background:#fff; border:1px solid ${T.border}; border-radius:${T.radiusLg};
      transition: border-color 0.28s, transform 0.28s cubic-bezier(.4,0,.2,1), box-shadow 0.28s; overflow:hidden;
    }

    .gw-eyebrow {
      display:inline-flex; align-items:center; gap:7px;
      padding: 6px 14px;
      background: rgba(255,255,255,0.16); border:1px solid rgba(255,255,255,0.3);
      color:#fff; font-family:${T.fontDisplay};
      font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase;
      border-radius:100px;
    }
    .gw-eyebrow.is-light {
      background: rgba(243,156,18,0.08); border-color: rgba(243,156,18,0.22); color:${T.accentDim};
    }
    .gw-eyebrow::before {
      content:''; width:6px; height:6px; background:currentColor; border-radius:50%;
      animation: gw-pulse-dot 2s ease-in-out infinite; flex-shrink:0;
    }

    .gw-input, .gw-textarea {
      width:100%; padding: 13px 16px;
      background: #fff; border: 1.5px solid ${T.borderMid};
      border-radius: ${T.radiusSm};
      font-family: ${T.fontBody}; font-size: 14.5px; color: ${T.textPrimary};
      transition: border-color 0.2s, box-shadow 0.2s; outline: none; line-height: 1.5;
    }
    .gw-input::placeholder, .gw-textarea::placeholder { color: ${T.textMuted}; }
    .gw-input:focus, .gw-textarea:focus {
      border-color: ${T.accent};
      box-shadow: 0 0 0 3px ${T.accentGlow};
    }
    .gw-input.error, .gw-textarea.error {
      border-color: ${T.error};
      box-shadow: 0 0 0 3px ${T.errorBg};
    }
    .gw-textarea { resize: vertical; min-height: 130px; }

    .gw-label {
      display:block; margin-bottom:7px;
      font-family:${T.fontDisplay}; font-size:13px; font-weight:600;
      color:${T.textSec}; letter-spacing:.2px;
    }
    .gw-label span { color:${T.error}; margin-left:2px; }
    .gw-field-error {
      font-size:12px; color:${T.error}; margin-top:5px;
      font-family:${T.fontBody}; display:flex; align-items:center; gap:5px;
    }
    .gw-icon-circle {
      width: 46px; height: 46px; border-radius: 13px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }
    .gw-contact-two-col { grid-template-columns: 1fr 1.1fr; }
    @media (max-width: 900px) { .gw-contact-two-col { grid-template-columns: 1fr !important; } }
    @media (max-width: 720px) { .gw-contact-form-grid { grid-template-columns: 1fr !important; } }
  `}</style>
);

// ─── Hooks ───────────────────────────────────────────────────────────────
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add("visible"); ob.disconnect(); } },
      { threshold: 0.12 }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return ref;
}

// ─── Icons ───────────────────────────────────────────────────────────────
function MailIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <rect x="2.5" y="4.5" width="17" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 6l7.5 6 7.5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <path d="M5 3.5h2.6c.4 1.3.9 2.5 1.6 3.6L7.6 8.7c1 2.2 2.7 3.9 4.9 4.9l1.6-1.6c1.1.7 2.3 1.2 3.6 1.6V16c0 1.1-.9 2-2 2C9.6 18 4 12.4 4 5.5c0-1.1.9-2 1-2z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}
function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M14.5 1.5L7.4 8.6M14.5 1.5L9.8 14.5l-2.4-5.9-5.9-2.4L14.5 1.5z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <rect x="2" y="6" width="9" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4 6V4.2a2.5 2.5 0 0 1 5 0V6" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
function AlertIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.4" />
      <line x1="6.5" y1="4" x2="6.5" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="6.5" y1="9" x2="6.5" y2="9.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <polyline points="24,8 12,21 5,15" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Validation ──────────────────────────────────────────────────────────
function validate(fields) {
  const errors = {};
  if (!fields.name.trim())    errors.name    = "Full name is required.";
  if (!fields.email.trim())   errors.email   = "Email address is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email))
                              errors.email   = "Please enter a valid email address.";
  if (!fields.subject.trim()) errors.subject = "Subject is required.";
  if (!fields.message.trim()) errors.message = "Message is required.";
  return errors;
}

// ─── Field wrapper ───────────────────────────────────────────────────────
function Field({ label, required, error, touched, children }) {
  return (
    <div>
      <label className="gw-label">{label}{required && <span>*</span>}</label>
      {children}
      {error && touched && (
        <div className="gw-field-error"><AlertIcon />{error}</div>
      )}
    </div>
  );
}

// ─── Success state ───────────────────────────────────────────────────────
function SuccessState({ onReset }) {
  return (
    <div style={{ animation: "gw-success-pop 0.45s cubic-bezier(.22,.61,.36,1) forwards", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "clamp(28px,4vw,48px) 16px", textAlign: "center" }}>
      <div style={{ width: 68, height: 68, borderRadius: 18, background: `linear-gradient(135deg, ${T.green}, ${T.greenDim})`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 22, boxShadow: `0 12px 30px ${T.greenGlow}` }}>
        <CheckIcon />
      </div>
      <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 21, color: T.textPrimary, marginBottom: 10 }}>Message Sent!</h3>
      <p style={{ fontSize: 14.5, color: T.textSec, lineHeight: 1.7, maxWidth: 320, marginBottom: 26 }}>
        Thanks for reaching out to KUBAA. A member of our team will get back to you within one business day.
      </p>
      <button onClick={onReset} className="gw-btn-ghost" style={{ borderColor: "rgba(243,156,18,0.3)", color: T.accentDim }}>
        Send Another Message
      </button>
    </div>
  );
}

// ─── Form body ────────────────────────────────────────────────────────────
function FormBody({ fields, errors, touched, submitting, serverError, onChange, onBlur, onSubmit }) {
  return (
    <>
      <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 20, color: T.textPrimary, marginBottom: 6 }}>
        Send Us a Message
      </h3>
      <p style={{ fontSize: 13.5, color: T.textMuted, marginBottom: 26 }}>
        All fields marked with <span style={{ color: T.error }}>*</span> are required.
      </p>

      {serverError && (
        <div style={{ padding: "12px 16px", background: T.errorBg, border: `1px solid ${T.error}`, borderRadius: T.radiusSm, marginBottom: 18, fontSize: 13.5, color: T.error, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertIcon />
          {serverError}
        </div>
      )}

      <div className="gw-contact-form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
        <Field label="Full Name" required error={errors.name} touched={touched.name}>
          <input
            className={`gw-input${errors.name && touched.name ? " error" : ""}`}
            type="text"
            placeholder="e.g. Sadia Afrin"
            value={fields.name}
            onChange={onChange("name")}
            onBlur={onBlur("name")}
            maxLength={255}
            disabled={submitting}
          />
        </Field>
        <Field label="Email Address" required error={errors.email} touched={touched.email}>
          <input
            className={`gw-input${errors.email && touched.email ? " error" : ""}`}
            type="email"
            placeholder="you@example.com"
            value={fields.email}
            onChange={onChange("email")}
            onBlur={onBlur("email")}
            maxLength={255}
            disabled={submitting}
          />
        </Field>
      </div>

      <div className="gw-contact-form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
        <Field label="Phone Number">
          <input
            className="gw-input"
            type="tel"
            placeholder="+880 17XX XXXXXX"
            value={fields.phone}
            onChange={onChange("phone")}
            maxLength={30}
            disabled={submitting}
          />
        </Field>
        <Field label="Subject" required error={errors.subject} touched={touched.subject}>
          <input
            className={`gw-input${errors.subject && touched.subject ? " error" : ""}`}
            type="text"
            placeholder="e.g. Membership Inquiry"
            value={fields.subject}
            onChange={onChange("subject")}
            onBlur={onBlur("subject")}
            maxLength={255}
            disabled={submitting}
          />
        </Field>
      </div>

      <div style={{ marginBottom: 24 }}>
        <Field label="Your Message" required error={errors.message} touched={touched.message}>
          <textarea
            className={`gw-textarea${errors.message && touched.message ? " error" : ""}`}
            placeholder="Tell us how we can help — membership, events, scholarships, or anything else…"
            value={fields.message}
            onChange={onChange("message")}
            onBlur={onBlur("message")}
            rows={5}
            disabled={submitting}
          />
        </Field>
        <div style={{ textAlign: "right", fontSize: 11.5, color: T.textMuted, marginTop: 5 }}>
          {fields.message.length} characters
        </div>
      </div>

      <button
        className="gw-btn-primary"
        onClick={onSubmit}
        disabled={submitting}
        style={{ width: "100%", justifyContent: "center", minHeight: 50 }}
      >
        {submitting ? (
          <>
            <span style={{ width: 16, height: 16, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "gw-spin .7s linear infinite", flexShrink: 0 }} />
            Sending Message…
          </>
        ) : (
          <><SendIcon />Send Message</>
        )}
      </button>

      <p style={{ textAlign: "center", fontSize: 12, color: T.textMuted, marginTop: 16, lineHeight: 1.6, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <LockIcon />
        Your information is kept private and never shared with third parties.
      </p>
    </>
  );
}

// ─── Contact form section ────────────────────────────────────────────────
function ContactFormSection() {
  const ref = useReveal();

  const INITIAL = { name: "", email: "", phone: "", subject: "", message: "" };
  const [fields,     setFields]     = useState(INITIAL);
  const [errors,     setErrors]     = useState({});
  const [touched,    setTouched]    = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [serverError, setServerError] = useState("");

  const change = (key) => (e) => {
    const val = e.target.value;
    setFields((p) => ({ ...p, [key]: val }));
    if (touched[key]) {
      const errs = validate({ ...fields, [key]: val });
      setErrors((p) => ({ ...p, [key]: errs[key] || "" }));
    }
  };

  const blur = (key) => () => {
    setTouched((p) => ({ ...p, [key]: true }));
    const errs = validate(fields);
    setErrors((p) => ({ ...p, [key]: errs[key] || "" }));
  };

  const submit = async () => {
    const allTouched = Object.fromEntries(Object.keys(INITIAL).map((k) => [k, true]));
    setTouched(allTouched);
    const errs = validate(fields);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setServerError("");

    try {
      await submitContact(fields);
      setSubmitted(true);
      setFields(INITIAL);
      setTouched({});
      setErrors({});
    } catch (err) {
      // Laravel validation errors (422)
      const laravelErrors = err.response?.data?.errors;
      if (laravelErrors) {
        const mapped = {};
        Object.entries(laravelErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : msgs;
        });
        setErrors(mapped);
        setTouched(allTouched);
      } else {
        setServerError(
          err.response?.data?.message || "Something went wrong. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setServerError("");
  };

  return (
    <section style={{ padding: "clamp(56px,7vw,52px) 0", background: T.bgDeep }}>
      <div className="gw-container">
        <div className="gw-contact-two-col gw-reveal" ref={ref} style={{ display: "grid", gap: "clamp(40px,6vw,80px)", alignItems: "start" }}>

          {/* ── Left: intro ── */}
          <div style={{ paddingTop: 8 }}>
            <div className="gw-eyebrow is-light" style={{ marginBottom: 18 }}>Reach Out</div>
            <h2 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: "clamp(26px,3.2vw,40px)", lineHeight: 1.1, letterSpacing: "-0.025em", color: T.textPrimary, marginBottom: 16 }}>
              We'd Love to Hear{" "}
              <span style={{ background: "linear-gradient(135deg, #f39c12, #27ae60)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>From You</span>
            </h2>
            <p style={{ fontSize: "clamp(14px,1.3vw,15.5px)", color: T.textSec, lineHeight: 1.8, marginBottom: 32 }}>
              Whether you're a fellow BGE graduate looking to reconnect, a current student curious about the association, or a partner interested in collaborating — fill in the form and our team will respond promptly.
            </p>
            <div style={{ height: 1, background: T.border, marginBottom: 32 }} />
            {[
              { icon: <PhoneIcon />, text: "+8801819231824", color: T.green, bg: "rgba(39,174,96,0.08)" },
              { icon: <MailIcon />, text: "info@kubaa.org", color: T.accent, bg: "rgba(243,156,18,0.08)" },
            ].map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
                <div className="gw-icon-circle" style={{ width: 38, height: 38, borderRadius: 10, background: item.bg, color: item.color }}>{item.icon}</div>
                <span style={{ fontSize: 14, color: T.textSec, lineHeight: 1.5, paddingTop: 8 }}>{item.text}</span>
              </div>
            ))}
            <div style={{ marginTop: 32, padding: "20px 22px", background: "rgba(243,156,18,0.06)", borderLeft: `3px solid ${T.accent}`, borderRadius: "0 12px 12px 0" }}>
              <p style={{ fontFamily: T.fontDisplay, fontStyle: "italic", fontSize: 14, color: T.textSec, lineHeight: 1.7 }}>
                "KUBAA exists to keep the BGE family connected — across cities, careers, and generations."
              </p>
              <div style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 12.5, color: T.accentDim, marginTop: 10 }}>
                — KUBAA Executive Committee
              </div>
            </div>
          </div>

          {/* ── Right: form card ── */}
          <div className="gw-card" style={{ padding: "clamp(24px,3.5vw,40px)", boxShadow: "0 4px 24px rgba(0,0,0,0.05)" }}>
            {submitted ? (
              <SuccessState onReset={resetForm} />
            ) : (
              <FormBody
                fields={fields}
                errors={errors}
                touched={touched}
                submitting={submitting}
                serverError={serverError}
                onChange={change}
                onBlur={blur}
                onSubmit={submit}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── MAIN EXPORT ─────────────────────────────────────────────────────────
export default function ContactPage() {
  return (
    <>
      <FontImport />
      <GlobalStyles />
      <main>
        <ContactFormSection />
      </main>
    </>
  );
}