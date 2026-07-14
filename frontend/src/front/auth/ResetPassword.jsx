// src/front/auth/ResetPassword.jsx

import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'

// ─── Design Tokens (matching MemberLogin / ForgotPassword) ─────────────
const T = {
  border: "rgba(15,42,30,0.08)",
  borderMid: "rgba(15,42,30,0.14)",
  accent: "#b45f06",
  accentDim: "#8e4a05",
  accentGlow: "rgba(180,95,6,0.18)",
  accentSubtle: "rgba(180,95,6,0.08)",
  green: "#1f8a4c",
  greenSubtle: "rgba(31,138,76,0.09)",
  red: "#b3261e",
  redSubtle: "rgba(179,38,30,0.08)",
  textPrimary: "#0f1f17",
  textSec: "#475a52",
  textMuted: "#7a8a82",
  fontDisplay: "'Ubuntu Sans', sans-serif",
  radiusSm: "10px",
  radiusLg: "20px",
}

// Token check states
const CHECK_STATUS = {
  CHECKING: 'checking',
  VALID: 'valid',
  INVALID: 'invalid',
}

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifyResetToken, memberResetPassword } = useAuth();

  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';

  const [tokenStatus, setTokenStatus] = useState(CHECK_STATUS.CHECKING);

  const [formData, setFormData] = useState({ password: '', password_confirmation: '' });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  // ─── Validate token/email presence + check with backend on load ───────
  useEffect(() => {
    if (!email || !token) {
      setTokenStatus(CHECK_STATUS.INVALID);
      return;
    }

    let isMounted = true;

    (async () => {
      try {
        const result = await verifyResetToken({ email, token });
        if (!isMounted) return;
        setTokenStatus(result?.valid ? CHECK_STATUS.VALID : CHECK_STATUS.INVALID);
      } catch (err) {
        if (!isMounted) return;
        setTokenStatus(CHECK_STATUS.INVALID);
      }
    })();

    return () => { isMounted = false; };
  }, [email, token, verifyResetToken]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const PASSWORD_POLICY_MESSAGE =
    'Password must be at least 8 characters long and include uppercase and lowercase letters, a number, and a special character.';

  // Mirrors the backend regex: min 8 chars, at least one upper, one lower,
  // one digit, and one special character.
  const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  const validateForm = () => {
    const newErrors = {};

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!PASSWORD_POLICY_REGEX.test(formData.password)) {
      newErrors.password = PASSWORD_POLICY_MESSAGE;
    }

    if (!formData.password_confirmation) {
      newErrors.password_confirmation = 'Please confirm your password';
    } else if (formData.password && formData.password !== formData.password_confirmation) {
      newErrors.password_confirmation = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ password: true, password_confirmation: true });

    if (!validateForm()) return;

    setIsLoading(true);
    setApiError('');

    try {
      const result = await memberResetPassword({
        email,
        token,
        password: formData.password,
        password_confirmation: formData.password_confirmation,
      });

      if (result?.success === false) {
        setApiError(result.message || 'Unable to reset password. Please try again.');
        return;
      }

      setIsSuccess(true);
    } catch (err) {
      console.error('❌ Reset Password Error:', err);
      const message = err.response?.data?.message || 'This reset link may have expired. Please request a new one.';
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

          .auth-success svg { flex-shrink: 0; margin-top: 1px; }

          .auth-form {
            display: flex;
            flex-direction: column;
            gap: 2px;
          }

          .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-bottom: 18px;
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

          .input-wrapper { position: relative; }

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
            padding: 11px 40px 11px 40px;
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

          .password-hint {
            font-size: 12px;
            color: ${T.textMuted};
            margin-top: 2px;
          }

          .password-toggle {
            position: absolute;
            right: 12px;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            cursor: pointer;
            padding: 4px;
            color: ${T.textMuted};
            transition: color 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .password-toggle:hover { color: ${T.textPrimary}; }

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
            margin-top: 8px;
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

          @keyframes spin { to { transform: rotate(360deg); } }

          .auth-footer {
            margin-top: 20px;
            text-align: center;
            padding-top: 16px;
            border-top: 1px solid ${T.border};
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

          .checking-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 16px;
            padding: 24px 0;
          }

          .checking-spinner {
            width: 32px;
            height: 32px;
            border: 3px solid ${T.border};
            border-top-color: ${T.accent};
            border-radius: 50%;
            animation: spin 0.7s linear infinite;
          }

          .checking-state p {
            font-size: 14px;
            color: ${T.textSec};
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
                Reset <span className="auth-title-accent">Password</span>
              </h1>
              <p className="auth-subtitle">
                {tokenStatus === CHECK_STATUS.VALID && !isSuccess && 'Choose a new password for your account'}
                {tokenStatus === CHECK_STATUS.INVALID && 'This reset link is invalid or has expired'}
                {isSuccess && 'Your password has been updated'}
              </p>
            </div>

            {/* Checking token */}
            {tokenStatus === CHECK_STATUS.CHECKING && (
              <div className="checking-state">
                <span className="checking-spinner" />
                <p>Verifying your reset link...</p>
              </div>
            )}

            {/* Invalid / expired token */}
            {tokenStatus === CHECK_STATUS.INVALID && (
              <>
                <div className="auth-error" role="alert">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                    <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
                    <line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" strokeWidth="2" />
                  </svg>
                  <span>This password reset link is invalid or has expired. Please request a new one.</span>
                </div>
                <Link to="/member/forgot-password" className="auth-submit-btn" style={{ textDecoration: 'none' }}>
                  Request New Link
                </Link>
              </>
            )}

            {/* Success */}
            {tokenStatus === CHECK_STATUS.VALID && isSuccess && (
              <>
                <div className="auth-success" role="status">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                    <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>Your password has been reset successfully. You can now log in with your new password.</span>
                </div>
                <button type="button" className="auth-submit-btn" onClick={() => navigate('/member/login')}>
                  Go to Login
                </button>
              </>
            )}

            {/* Form */}
            {tokenStatus === CHECK_STATUS.VALID && !isSuccess && (
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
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

                {/* New Password */}
                <div className="form-group">
                  <label htmlFor="password">
                    New Password
                    <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Enter your new password"
                      className={errors.password && touched.password ? 'error' : ''}
                      autoComplete="new-password"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      disabled={isLoading}
                    >
                      {showPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {errors.password && touched.password ? (
                    <span className="field-error">{errors.password}</span>
                  ) : (
                    <span className="password-hint">
                      Must be at least 8 characters and include uppercase &amp; lowercase letters, a number, and a special character
                    </span>
                  )}
                </div>

                {/* Confirm Password */}
                <div className="form-group">
                  <label htmlFor="password_confirmation">
                    Confirm Password
                    <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </span>
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      id="password_confirmation"
                      name="password_confirmation"
                      value={formData.password_confirmation}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Re-enter your new password"
                      className={errors.password_confirmation && touched.password_confirmation ? 'error' : ''}
                      autoComplete="new-password"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowConfirm(!showConfirm)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      disabled={isLoading}
                    >
                      {showConfirm ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {errors.password_confirmation && touched.password_confirmation && (
                    <span className="field-error">{errors.password_confirmation}</span>
                  )}
                </div>

                {/* Submit */}
                <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <span className="spinner"></span>
                      Resetting...
                    </>
                  ) : (
                    'Reset Password'
                  )}
                </button>
              </form>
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
        </div>
      </main>

      <Footer />
    </>
  )
}

export default ResetPassword