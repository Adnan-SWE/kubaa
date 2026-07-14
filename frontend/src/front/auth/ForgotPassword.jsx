// src/front/auth/ForgotPassword.jsx

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'

// ─── Design Tokens (matching MemberLogin) ───────────────────────────────
const T = {
  bg: "#f6f9f7",
  bgDeep: "#ffffff",
  surfaceHigh: "#eef4f0",
  border: "rgba(15,42,30,0.08)",
  borderMid: "rgba(15,42,30,0.14)",
  accent: "#b45f06",
  accentDim: "#8e4a05",
  accentGlow: "rgba(180,95,6,0.18)",
  accentSubtle: "rgba(180,95,6,0.08)",
  green: "#1f8a4c",
  greenSubtle: "rgba(31,138,76,0.09)",
  blue: "#1d6fa5",
  blueSubtle: "rgba(29,111,165,0.09)",
  red: "#b3261e",
  redSubtle: "rgba(179,38,30,0.08)",
  textPrimary: "#0f1f17",
  textSec: "#475a52",
  textMuted: "#7a8a82",
  fontDisplay: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
}

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const { memberForgotPassword } = useAuth();

  const validateEmail = (value) => {
    if (!value.trim()) {
      return 'Email address is required';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) {
      return 'Enter a valid email address';
    }
    return '';
  };

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (error) setError('');
    if (apiError) setApiError('');
  };

  const handleBlur = () => {
    setTouched(true);
    setError(validateEmail(email));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);

    const validationError = validateEmail(email);
    setError(validationError);
    if (validationError) return;

    setIsLoading(true);
    setApiError('');

    try {
      const result = await memberForgotPassword({ email: email.trim() });

      if (result?.success === false) {
        setApiError(result.message || 'Unable to send reset link. Please try again.');
        return;
      }

      setIsSubmitted(true);
    } catch (err) {
      console.error('❌ Forgot Password Error:', err);
      const message = err.response?.data?.message || 'Something went wrong. Please try again.';
      setApiError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Header />

      <main className="member-auth-page">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:wght@400;500;600;700;800&display=swap');

          .member-auth-page {
            min-height: 100vh;
            padding-top: 80px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: ${T.fontDisplay};
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .auth-container {
            width: 100%;
            max-width: 480px;
            padding: 40px 20px 60px;
          }

          .auth-card {
            background: #ffffff;
            border-radius: ${T.radiusLg};
            padding: 40px 36px;
            border: 1px solid ${T.border};
            box-shadow: 0 8px 40px rgba(15, 42, 30, 0.06);
            transition: border-color 0.25s, box-shadow 0.25s;
          }

          .auth-card:hover {
            border-color: ${T.accentGlow};
            box-shadow: 0 12px 48px rgba(15, 42, 30, 0.09);
          }

          .auth-header {
            text-align: center;
            margin-bottom: 32px;
          }

          .auth-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-size: 10.5px;
            font-weight: 800;
            letter-spacing: 2px;
            text-transform: uppercase;
            color: ${T.accentDim};
            margin-bottom: 12px;
          }

          .auth-eyebrow-line {
            width: 22px;
            height: 2px;
            background: ${T.accent};
            border-radius: 2px;
            flex-shrink: 0;
          }

          .auth-title {
            font-family: ${T.fontDisplay};
            font-weight: 800;
            font-size: 28px;
            color: ${T.textPrimary};
            letter-spacing: -0.5px;
            margin-bottom: 8px;
          }

          .auth-title-accent {
            color: ${T.accent};
          }

          .auth-subtitle {
            font-size: 15px;
            color: ${T.textSec};
            line-height: 1.6;
          }

          .auth-error {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 16px;
            border-radius: ${T.radiusSm};
            background: ${T.redSubtle};
            border: 1px solid #f5c6cb;
            color: ${T.red};
            font-size: 13.5px;
            margin-bottom: 20px;
          }

          .auth-success {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            padding: 14px 16px;
            border-radius: ${T.radiusSm};
            background: ${T.greenSubtle};
            border: 1px solid rgba(31,138,76,0.25);
            color: ${T.green};
            font-size: 13.5px;
            line-height: 1.5;
            margin-bottom: 20px;
          }

          .auth-success svg {
            flex-shrink: 0;
            margin-top: 1px;
          }

          .auth-form {
            display: flex;
            flex-direction: column;
            gap: 2px;
          }

          .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .form-group label {
            font-size: 13px;
            font-weight: 600;
            color: ${T.textPrimary};
          }

          .form-group label .required {
            color: ${T.red};
            margin-left: 2px;
          }

          .input-wrapper {
            position: relative;
          }

          .input-icon {
            position: absolute;
            left: 14px;
            top: 50%;
            transform: translateY(-50%);
            color: ${T.textMuted};
            pointer-events: none;
          }

          .form-group input {
            width: 100%;
            padding: 11px 14px 11px 40px;
            font-family: ${T.fontDisplay};
            font-size: 14px;
            color: ${T.textPrimary};
            background: #fafbfb;
            border: 1.5px solid ${T.borderMid};
            border-radius: ${T.radiusSm};
            outline: none;
            transition: all 0.2s ease;
            min-height: 46px;
          }

          .form-group input:focus {
            border-color: ${T.accent};
            background: #ffffff;
            box-shadow: 0 0 0 4px ${T.accentSubtle};
          }

          .form-group input.error {
            border-color: ${T.red};
            background: #fff5f5;
          }

          .form-group input:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .field-error {
            font-size: 12px;
            color: ${T.red};
            margin-top: 2px;
          }

          .auth-submit-btn {
            width: 100%;
            padding: 12px 24px;
            border: none;
            border-radius: ${T.radiusSm};
            font-family: ${T.fontDisplay};
            font-size: 15px;
            font-weight: 600;
            color: #ffffff;
            background: ${T.accent};
            box-shadow: 0 4px 16px ${T.accentGlow};
            cursor: pointer;
            transition: all 0.2s ease;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            min-height: 48px;
            margin-top: 12px;
          }

          .auth-submit-btn:hover:not(:disabled) {
            background: ${T.accentDim};
            transform: translateY(-1px);
            box-shadow: 0 6px 24px rgba(180, 95, 6, 0.3);
          }

          .auth-submit-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
          }

          .spinner {
            display: inline-block;
            width: 18px;
            height: 18px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            border-top-color: #ffffff;
            animation: spin 0.6s linear infinite;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          .auth-footer {
            margin-top: 20px;
            text-align: center;
            padding-top: 16px;
            border-top: 1px solid ${T.border};
          }

          .auth-footer p {
            font-size: 14px;
            color: ${T.textSec};
          }

          .auth-link {
            color: ${T.accent};
            font-weight: 600;
            text-decoration: none;
            transition: color 0.2s;
          }

          .auth-link:hover {
            color: ${T.accentDim};
            text-decoration: underline;
          }

          .back-to-login {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 14px;
            color: ${T.accent};
            font-weight: 600;
            text-decoration: none;
            transition: color 0.2s;
          }

          .back-to-login:hover {
            color: ${T.accentDim};
            text-decoration: underline;
          }

          /* ── Features Section ───────────────────────────────────────────── */
          .auth-features {
            margin-top: 24px;
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 12px;
          }

          .feature-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 14px;
            background: rgba(255, 255, 255, 0.6);
            border-radius: ${T.radiusSm};
            border: 1px solid ${T.border};
            font-size: 12.5px;
            color: ${T.textSec};
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
          }

          .feature-item svg {
            flex-shrink: 0;
            color: ${T.accent};
          }

          /* ── Responsive ───────────────────────────────────────────────────── */
          @media (max-width: 768px) {
            .auth-card {
              padding: 28px 20px;
            }

            .auth-title {
              font-size: 24px;
            }

            .auth-features {
              grid-template-columns: 1fr;
            }
          }

          @media (max-width: 480px) {
            .auth-container {
              padding: 20px 12px 40px;
            }

            .auth-card {
              padding: 24px 16px;
            }

            .auth-title {
              font-size: 22px;
            }
          }
        `}</style>

        <div className="auth-container">
          <div className="auth-card">
            {/* Header */}
            <div className="auth-header">
              <div className="auth-eyebrow">
                <span className="auth-eyebrow-line" />
                Account Recovery
              </div>
              <h1 className="auth-title">
                Forgot <span className="auth-title-accent">Password</span>
              </h1>
              <p className="auth-subtitle">
                {isSubmitted
                  ? 'Check your inbox for a link to reset your password'
                  : 'Enter your email address and we\'ll send you a link to reset your password'}
              </p>
            </div>

            {/* API Error */}
            {apiError && (
              <div className="auth-error" role="alert">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
                  <line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>{apiError}</span>
              </div>
            )}

            {/* Success State */}
            {isSubmitted && (
              <div className="auth-success" role="status">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>
                  If an account exists for <strong>{email}</strong>, a password reset link has been sent. Please check your inbox and spam folder.
                </span>
              </div>
            )}

            {/* Form */}
            {!isSubmitted && (
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                {/* Email Field */}
                <div className="form-group">
                  <label htmlFor="email">
                    Email Address
                    <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M4 4h16v16H4V4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                        <path d="M4 6l8 7 8-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Enter your registered email"
                      className={error && touched ? 'error' : ''}
                      autoComplete="email"
                      disabled={isLoading}
                    />
                  </div>
                  {error && touched && (
                    <span className="field-error">{error}</span>
                  )}
                </div>

                {/* Submit Button */}
                <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <span className="spinner"></span>
                      Sending...
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </form>
            )}

            {/* Resend option after submission */}
            {isSubmitted && (
              <button
                type="button"
                className="auth-submit-btn"
                onClick={() => setIsSubmitted(false)}
              >
                Send to a different email
              </button>
            )}

            {/* Back to Login */}
            <div className="auth-footer">
              <Link to="/member/login" className="back-to-login">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M19 12H5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to Login
              </Link>
            </div>
          </div>

          {/* Features */}
          <div className="auth-features">
            <div className="feature-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Secure password recovery</span>
            </div>
            <div className="feature-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Verified alumni accounts</span>
            </div>
            <div className="feature-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Quick link expiry for safety</span>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

export default ForgotPassword