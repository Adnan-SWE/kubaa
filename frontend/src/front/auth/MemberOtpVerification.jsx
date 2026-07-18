// src/front/auth/MemberOtpVerification.jsx

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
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

const OTP_LENGTH = 6

const MemberOtpVerification = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { memberVerifyOtp, memberResendOtp, isAuthenticated, isMember } = useAuth()

  // Data handed off from MemberLogin after a successful password check
  const reference = location.state?.reference
  const emailHint = location.state?.email_hint
  const initialExpiresIn = location.state?.expires_in_seconds || 180

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''))
  const [secondsLeft, setSecondsLeft] = useState(initialExpiresIn)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [apiError, setApiError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const inputRefs = useRef([])

  // No reference means someone landed here directly (refresh, back button,
  // deep link) — send them back to start a fresh login.
  useEffect(() => {
    if (!reference) {
      navigate('/member/login', { replace: true })
    }
  }, [reference, navigate])

  useEffect(() => {
    if (isAuthenticated && isMember) {
      navigate('/member/dashboard')
    }
  }, [isAuthenticated, isMember, navigate])

  // ─── Countdown ─────────────────────────────────────────────────────
  useEffect(() => {
    if (secondsLeft <= 0) return undefined
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [secondsLeft > 0])

  const isExpired = secondsLeft <= 0
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  // ─── Digit Input Handling ───────────────────────────────────────────
  const handleDigitChange = (index, value) => {
    const clean = value.replace(/\D/g, '')
    if (!clean) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      return
    }

    // Support pasting the full code into a single box
    if (clean.length > 1) {
      const chars = clean.slice(0, OTP_LENGTH).split('')
      const next = [...digits]
      chars.forEach((c, i) => {
        if (index + i < OTP_LENGTH) next[index + i] = c
      })
      setDigits(next)
      const nextEmpty = next.findIndex((d) => !d)
      const focusIndex = nextEmpty === -1 ? OTP_LENGTH - 1 : nextEmpty
      inputRefs.current[focusIndex]?.focus()
      return
    }

    const next = [...digits]
    next[index] = clean
    setDigits(next)
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const code = digits.join('')
  const isComplete = code.length === OTP_LENGTH

  // ─── Submit ──────────────────────────────────────────────────────────
  const handleVerify = useCallback(async (e) => {
    e?.preventDefault()
    if (!isComplete || isExpired || isVerifying) return

    setIsVerifying(true)
    setApiError('')
    setInfoMessage('')

    try {
      const result = await memberVerifyOtp({ reference, otp: code })

      if (result?.redirect?.needed) {
        navigate(result.redirect.to, {
          state: {
            message: result.redirect.message,
            type: result.redirect.type,
          },
        })
        return
      }

      navigate('/member/dashboard')
    } catch (error) {
      const status = error.response?.data?.data?.status
      const message = error.response?.data?.message || 'Verification failed. Please try again.'
      setApiError(message)

      if (status === 'expired' || status === 'max_attempts' || status === 'invalid_session') {
        setSecondsLeft(0)
      }

      setDigits(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
    } finally {
      setIsVerifying(false)
    }
  }, [isComplete, isExpired, isVerifying, memberVerifyOtp, reference, code, navigate])

  // Auto-submit once all 6 digits are filled
  useEffect(() => {
    if (isComplete && !isExpired && !isVerifying) {
      handleVerify()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isComplete])

  // ─── Resend ──────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (isResending) return
    setIsResending(true)
    setApiError('')
    setInfoMessage('')

    try {
      const result = await memberResendOtp({ reference })
      setSecondsLeft(result?.expires_in_seconds || 180)
      setDigits(Array(OTP_LENGTH).fill(''))
      setInfoMessage('A new verification code has been sent to your email.')
      inputRefs.current[0]?.focus()
    } catch (error) {
      const message = error.response?.data?.message || 'Could not resend the code. Please try again.'
      setApiError(message)
    } finally {
      setIsResending(false)
    }
  }

  if (!reference) return null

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
          }

          .auth-header {
            text-align: center;
            margin-bottom: 28px;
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
            font-size: 26px;
            color: ${T.textPrimary};
            letter-spacing: -0.5px;
            margin-bottom: 8px;
          }

          .auth-title-accent {
            color: ${T.accent};
          }

          .auth-subtitle {
            font-size: 14.5px;
            color: ${T.textSec};
            line-height: 1.6;
          }

          .auth-subtitle strong {
            color: ${T.textPrimary};
          }

          .auth-error, .auth-info {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 16px;
            border-radius: ${T.radiusSm};
            font-size: 13.5px;
            margin-bottom: 20px;
          }

          .auth-error {
            background: ${T.redSubtle};
            border: 1px solid #f5c6cb;
            color: ${T.red};
          }

          .auth-info {
            background: ${T.greenSubtle};
            border: 1px solid rgba(31,138,76,0.25);
            color: ${T.green};
          }

          .otp-input-group {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-bottom: 24px;
          }

          .otp-box {
            width: 46px;
            height: 54px;
            text-align: center;
            font-size: 22px;
            font-weight: 700;
            font-family: ${T.fontDisplay};
            color: ${T.textPrimary};
            background: #fafbfb;
            border: 1.5px solid ${T.borderMid};
            border-radius: ${T.radiusSm};
            outline: none;
            transition: all 0.2s ease;
          }

          .otp-box:focus {
            border-color: ${T.accent};
            background: #ffffff;
            box-shadow: 0 0 0 4px ${T.accentSubtle};
          }

          .otp-box.error {
            border-color: ${T.red};
            background: #fff5f5;
          }

          .otp-box:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          .otp-timer-row {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-bottom: 24px;
            font-size: 13.5px;
            color: ${T.textSec};
          }

          .otp-timer {
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            color: ${T.accentDim};
          }

          .otp-timer.expired {
            color: ${T.red};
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

          .resend-btn {
            width: 100%;
            padding: 11px 24px;
            margin-top: 10px;
            border: 1.5px solid ${T.borderMid};
            border-radius: ${T.radiusSm};
            font-family: ${T.fontDisplay};
            font-size: 14px;
            font-weight: 600;
            color: ${T.accentDim};
            background: #ffffff;
            cursor: pointer;
            transition: all 0.2s ease;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            min-height: 44px;
          }

          .resend-btn:hover:not(:disabled) {
            border-color: ${T.accent};
            background: ${T.accentSubtle};
          }

          .resend-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .spinner {
            display: inline-block;
            width: 16px;
            height: 16px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            border-top-color: #ffffff;
            animation: spin 0.6s linear infinite;
          }

          .spinner-dark {
            border: 2px solid rgba(180, 95, 6, 0.2);
            border-top-color: ${T.accentDim};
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
            font-size: 13.5px;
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

          @media (max-width: 480px) {
            .auth-card {
              padding: 28px 20px;
            }
            .otp-box {
              width: 40px;
              height: 48px;
              font-size: 20px;
            }
            .otp-input-group {
              gap: 7px;
            }
          }
        `}</style>

        <div className="auth-container">
          <div className="auth-card">
            <div className="auth-header">
              <div className="auth-eyebrow">
                <span className="auth-eyebrow-line" />
                Verify It's You
              </div>
              <h1 className="auth-title">
                Enter <span className="auth-title-accent">Verification Code</span>
              </h1>
              <p className="auth-subtitle">
                We sent a 6-digit code to{' '}
                {emailHint ? <strong>{emailHint}</strong> : 'your registered email'}.
                It expires in 3 minutes.
              </p>
            </div>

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

            {infoMessage && !apiError && (
              <div className="auth-info" role="status">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleVerify} noValidate>
              <div className="otp-input-group">
                {digits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (inputRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    maxLength={OTP_LENGTH}
                    value={digit}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    className={`otp-box${apiError ? ' error' : ''}`}
                    disabled={isVerifying || isExpired}
                    autoFocus={i === 0}
                  />
                ))}
              </div>

              <div className="otp-timer-row">
                {isExpired ? (
                  <span className="otp-timer expired">Code expired</span>
                ) : (
                  <>
                    Code expires in <span className="otp-timer">{mm}:{ss}</span>
                  </>
                )}
              </div>

              {!isExpired && (
                <button type="submit" className="auth-submit-btn" disabled={!isComplete || isVerifying}>
                  {isVerifying ? (
                    <>
                      <span className="spinner"></span>
                      Verifying...
                    </>
                  ) : (
                    'Verify & Sign In'
                  )}
                </button>
              )}

              <button
                type="button"
                className="resend-btn"
                onClick={handleResend}
                disabled={isResending || (!isExpired && secondsLeft > 150)}
              >
                {isResending ? (
                  <>
                    <span className="spinner spinner-dark"></span>
                    Sending...
                  </>
                ) : isExpired ? (
                  'Resend Code'
                ) : (
                  `Resend Code${secondsLeft > 150 ? ` (available in ${secondsLeft - 150}s)` : ''}`
                )}
              </button>
            </form>

            <div className="auth-footer">
              <p>
                Wrong account?{' '}
                <Link to="/member/login" className="auth-link">
                  Back to login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

export default MemberOtpVerification