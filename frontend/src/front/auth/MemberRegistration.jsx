// src/front/auth/MemberRegistration.jsx

import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'

// ─── Design Tokens ────────────────────────────────────────────────────────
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

const MAX_PUBLICATIONS = 5
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/rtf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters long and include uppercase and lowercase letters, a number, and a special character.'

// Mirrors the backend regex: min 8 chars, at least one upper, one lower,
// one digit, and one special character.
const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

const MemberRegistration = () => {
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    // Personal Information
    member_name: '',
    member_mobile: '',
    member_email: '',
    member_bloodgroup: 'A Positive',
    member_dob: '',
    member_gender: 'Male',
    member_password: '',
    member_password_confirmation: '',

    // Family Information
    memberdetail_fathername: '',
    memberdetail_mothername: '',
    memberdetail_emergencymobile: '',
    memberdetail_maritalstatus: 'Single',

    // Academic Information
    member_degree: 'BSC',
    member_batch: '',
    member_studentid: '',
    memberdetail_highetsdegree: 'BSC',
    memberdetail_ms_completed: false,
    memberdetail_phd_completed: false,

    // Professional Information
    memberdetail_profession: 'Private Service',
    memberdetail_professionval1: '',
    memberdetail_professionval2: '',
    memberdetail_professionval3: '',

    // Current Location (optional; latitude/longitude come from the
    // browser's geolocation, city/country stay editable by the user)
    memberdetail_current_city: '',
    memberdetail_current_country: '',
    memberdetail_latitude: '',
    memberdetail_longitude: '',

    // Social Media (Optional)
    memberdetail_fb: '',
    memberdetail_ln: '',
    memberdetail_tw: '',

    // Terms
    agree_terms: false,
  })

  // ─── Publications State ──────────────────────────────────────────────────
  const [publications, setPublications] = useState([])
  const [publicationErrors, setPublicationErrors] = useState([])
  const fileInputRef = useRef(null)

  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [apiError, setApiError] = useState('')
  const [touched, setTouched] = useState({})

  // ─── Location State ───────────────────────────────────────────────────────
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [locationCaptured, setLocationCaptured] = useState(false)

  const { memberRegister, isAuthenticated, isMember } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated && isMember) {
      navigate('/dashboard')
    }
  }, [isAuthenticated, isMember, navigate])

  const batchOptions = Array.from({ length: 31 }, (_, i) => 1995 + i)

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    setApiError('')
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
  }

  // ─── Location Handler ─────────────────────────────────────────────────────
  // Uses the browser's native navigator.geolocation API only — no Google
  // Maps or any third-party geocoding service. City/Country stay
  // manually editable by the user.
  const handleGetCurrentLocation = () => {
    setLocationError('')

    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported by your browser.')
      return
    }

    setIsLocating(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          memberdetail_latitude: position.coords.latitude.toFixed(8),
          memberdetail_longitude: position.coords.longitude.toFixed(8),
        }))
        setLocationCaptured(true)
        setIsLocating(false)
      },
      (error) => {
        setIsLocating(false)
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Location permission denied. You can still enter your city/country manually.')
        } else {
          setLocationError('Could not detect your location. Please try again or enter it manually.')
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  // ─── Publication Handlers ─────────────────────────────────────────────────
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files)
    const newErrors = []
    const validFiles = []

    // Check total limit
    if (publications.length + files.length > MAX_PUBLICATIONS) {
      newErrors.push(`You can upload a maximum of ${MAX_PUBLICATIONS} publications.`)
      // Only add files up to the limit
      const remaining = MAX_PUBLICATIONS - publications.length
      files.splice(remaining)
    }

    files.forEach((file) => {
      // Check file type
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        newErrors.push(`"${file.name}" is not supported. Allowed: PDF, DOC, DOCX, RTF, PPT.`)
        return
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        newErrors.push(`"${file.name}" exceeds the 5MB limit.`)
        return
      }

      validFiles.push(file)
    })

    if (newErrors.length > 0) {
      setPublicationErrors(newErrors)
    }

    if (validFiles.length > 0) {
      setPublications((prev) => [...prev, ...validFiles])
      setPublicationErrors([])
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removePublication = (index) => {
    setPublications((prev) => prev.filter((_, i) => i !== index))
  }

  const getFileIcon = (file) => {
    const type = file.type
    if (type === 'application/pdf') return '📄'
    if (type.includes('word')) return '📝'
    if (type.includes('presentation')) return '📊'
    if (type === 'application/rtf') return '📃'
    return '📎'
  }

  const getFileSizeLabel = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // ─── Validation ──────────────────────────────────────────────────────────
  const validateStep = (stepNumber) => {
    const newErrors = {}

    if (stepNumber === 1) {
      if (!formData.member_name.trim()) {
        newErrors.member_name = 'Full name is required'
      }
      if (!formData.member_mobile.trim()) {
        newErrors.member_mobile = 'Mobile number is required'
      } else if (!/^[0-9+\-\s()]{10,18}$/.test(formData.member_mobile)) {
        newErrors.member_mobile = 'Invalid mobile number format'
      }
      if (!formData.member_email.trim()) {
        newErrors.member_email = 'Email address is required'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.member_email)) {
        newErrors.member_email = 'Invalid email format'
      }
      if (!formData.member_dob) {
        newErrors.member_dob = 'Date of birth is required'
      }
      if (!formData.memberdetail_fathername.trim()) {
        newErrors.memberdetail_fathername = "Father's name is required"
      }
      if (!formData.memberdetail_mothername.trim()) {
        newErrors.memberdetail_mothername = "Mother's name is required"
      }
      if (!formData.member_password) {
        newErrors.member_password = 'Password is required'
      } else if (!PASSWORD_POLICY_REGEX.test(formData.member_password)) {
        newErrors.member_password = PASSWORD_POLICY_MESSAGE
      }
      if (formData.member_password !== formData.member_password_confirmation) {
        newErrors.member_password_confirmation = 'Passwords do not match'
      }
    }

    if (stepNumber === 2) {
      if (!formData.member_batch) {
        newErrors.member_batch = 'Batch is required'
      }
      if (!formData.member_studentid.trim()) {
        newErrors.member_studentid = 'Student ID is required'
      }
    }

    if (stepNumber === 3) {
      if (!formData.memberdetail_profession) {
        newErrors.memberdetail_profession = 'Profession is required'
      }
      if (!formData.memberdetail_professionval1.trim()) {
        newErrors.memberdetail_professionval1 = 'This field is required'
      }
      if (!formData.memberdetail_professionval2.trim()) {
        newErrors.memberdetail_professionval2 = 'This field is required'
      }
      if (!formData.memberdetail_professionval3.trim()) {
        newErrors.memberdetail_professionval3 = 'This field is required'
      }
      if (!formData.agree_terms) {
        newErrors.agree_terms = 'You must agree to the terms of service'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    const stepFields = step === 1
      ? ['member_name', 'member_mobile', 'member_email', 'member_dob', 'memberdetail_fathername', 'memberdetail_mothername', 'member_password', 'member_password_confirmation']
      : ['member_batch', 'member_studentid']

    const newTouched = {}
    stepFields.forEach(field => {
      newTouched[field] = true
    })
    setTouched(prev => ({ ...prev, ...newTouched }))

    if (validateStep(step)) {
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handlePrev = () => {
    setStep(step - 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ─── Submit ──────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()

    // Mark all fields as touched
    const allFields = [
      'memberdetail_profession', 
      'memberdetail_professionval1', 
      'memberdetail_professionval2', 
      'memberdetail_professionval3', 
      'agree_terms'
    ]
    const newTouched = {}
    allFields.forEach(field => {
      newTouched[field] = true
    })
    setTouched(prev => ({ ...prev, ...newTouched }))

    if (!validateStep(3)) return

    setIsLoading(true)
    setApiError('')
    setErrors({})

    try {
      const submitData = new FormData()
      
      // ✅ Send ALL form fields
      Object.entries(formData).forEach(([key, value]) => {
        // For boolean values (agree_terms), send as string
        if (typeof value === 'boolean') {
          submitData.append(key, value ? '1' : '0')
        } 
        // Skip empty strings for optional fields
        else if (value !== undefined && value !== null && value !== '') {
          submitData.append(key, value)
        }
      })

      // Add publications
      publications.forEach((file, index) => {
        submitData.append(`publications[${index}]`, file)
      })

      const result = await memberRegister(submitData)
      
      navigate('/member/registration-success', {
        state: {
          name: formData.member_name,
          email: formData.member_email,
          member_id: result?.data?.member_id,
        },
      })
    } catch (error) {
      console.error('Registration error:', error)
      
      // ✅ Handle validation errors from backend
      if (error.response?.data?.errors) {
        const validationErrors = error.response.data.errors
        setErrors(validationErrors)
        
        // Mark all fields as touched to show errors
        const allFieldNames = Object.keys(formData)
        const allTouched = {}
        allFieldNames.forEach(field => {
          allTouched[field] = true
        })
        setTouched(prev => ({ ...prev, ...allTouched }))
        
        // Show first error
        const firstError = Object.values(validationErrors)[0]?.[0]
        setApiError(firstError ? `⚠️ ${firstError}` : 'Please fix the highlighted fields.')
      } else {
        const message = error.response?.data?.message || 'Registration failed. Please try again.'
        setApiError(message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  // ─── Render Helpers ──────────────────────────────────────────────────────
  const renderStepIndicator = () => (
    <div className="step-indicator">
      <div className={`step-dot ${step >= 1 ? 'active' : ''}`}>
        <span>{step === 1 ? '1' : '✓'}</span>
        <label>Personal</label>
      </div>
      <div className={`step-line ${step >= 2 ? 'active' : ''}`} />
      <div className={`step-dot ${step >= 2 ? 'active' : ''}`}>
        <span>{step === 2 ? '2' : step > 2 ? '✓' : '2'}</span>
        <label>Academic</label>
      </div>
      <div className={`step-line ${step >= 3 ? 'active' : ''}`} />
      <div className={`step-dot ${step >= 3 ? 'active' : ''}`}>
        <span>{step === 3 ? '3' : '3'}</span>
        <label>Professional</label>
      </div>
    </div>
  )

  const renderPublicationsSection = () => (
    <div className="publications-section">
      <h4 className="publications-title">Publications <span className="optional">(Optional)</span></h4>
      <p className="publications-subtitle">
        Upload your publications to share with fellow alumni.
        <br />
        <small>Supported formats: PDF, DOC, DOCX, RTF, PPT (Max 5MB each, up to 5 files)</small>
      </p>

      {/* File Upload Area */}
      <div className="file-upload-area">
        <input
          ref={fileInputRef}
          type="file"
          id="publications"
          name="publications"
          accept=".pdf,.doc,.docx,.rtf,.ppt,.pptx"
          onChange={handleFileChange}
          disabled={isLoading || publications.length >= MAX_PUBLICATIONS}
          multiple
        />
        <label htmlFor="publications" className="file-upload-label">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>Click to upload publications</span>
          <span className="file-upload-hint">
            {publications.length}/{MAX_PUBLICATIONS} files added
          </span>
        </label>
      </div>

      {/* Publication Errors */}
      {publicationErrors.length > 0 && (
        <div className="publication-errors">
          {publicationErrors.map((err, i) => (
            <div key={i} className="publication-error-item">
              ⚠️ {err}
            </div>
          ))}
        </div>
      )}

      {/* Publication List */}
      {publications.length > 0 && (
        <div className="publication-list">
          {publications.map((file, index) => (
            <div key={index} className="publication-item">
              <span className="publication-icon">{getFileIcon(file)}</span>
              <span className="publication-name">{file.name}</span>
              <span className="publication-size">{getFileSizeLabel(file.size)}</span>
              <button
                type="button"
                className="publication-remove"
                onClick={() => removePublication(index)}
                disabled={isLoading}
                aria-label="Remove publication"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  // ─── Main Render ─────────────────────────────────────────────────────────
  return (
    <>
      <Header />

      <main className="member-register-page">
        <style>{`
          /* ── Base Styles ────────────────────────────────────────────────── */
          @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:wght@400;500;600;700;800&display=swap');

          .member-register-page {
            min-height: 100vh;
            padding-top: 80px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: ${T.fontDisplay};
          }

          .register-container {
            width: 100%;
            max-width: 1140px;
            margin: 0 auto;
            padding: 40px 20px 60px;
          }

          .register-card {
            background: #ffffff;
            border-radius: ${T.radiusLg};
            padding: 40px 36px;
            border: 1px solid ${T.border};
            box-shadow: 0 8px 40px rgba(15, 42, 30, 0.06);
            transition: border-color 0.25s, box-shadow 0.25s;
          }

          .register-card:hover {
            border-color: ${T.accentGlow};
            box-shadow: 0 12px 48px rgba(15, 42, 30, 0.09);
          }

          /* ── Header ─────────────────────────────────────────────────────── */
          .register-header {
            text-align: center;
            margin-bottom: 32px;
          }

          .register-eyebrow {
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

          .register-eyebrow-line {
            width: 22px;
            height: 2px;
            background: ${T.accent};
            border-radius: 2px;
            flex-shrink: 0;
          }

          .register-title {
            font-family: ${T.fontDisplay};
            font-weight: 800;
            font-size: 28px;
            color: ${T.textPrimary};
            letter-spacing: -0.5px;
            margin-bottom: 8px;
          }

          .register-title-accent {
            color: ${T.accent};
          }

          .register-subtitle {
            font-size: 15px;
            color: ${T.textSec};
            line-height: 1.6;
          }

          /* ── Error ─────────────────────────────────────────────────────── */
          .register-error {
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

          /* ── Step Indicator ────────────────────────────────────────────── */
          .step-indicator {
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 32px;
            gap: 0;
          }

          .step-dot {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
          }

          .step-dot span {
            width: 34px;
            height: 34px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: ${T.fontDisplay};
            font-size: 13px;
            font-weight: 700;
            background: ${T.surfaceHigh};
            color: ${T.textMuted};
            border: 2px solid ${T.borderMid};
            transition: all 0.3s ease;
          }

          .step-dot.active span {
            background: ${T.accent};
            color: #ffffff;
            border-color: ${T.accent};
            box-shadow: 0 4px 12px ${T.accentGlow};
          }

          .step-dot.completed span {
            background: ${T.green};
            color: #ffffff;
            border-color: ${T.green};
          }

          .step-dot label {
            font-size: 11px;
            font-weight: 600;
            color: ${T.textMuted};
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .step-dot.active label {
            color: ${T.accent};
          }

          .step-line {
            width: 48px;
            height: 2px;
            background: ${T.borderMid};
            flex-shrink: 0;
            transition: background 0.3s ease;
          }

          .step-line.active {
            background: ${T.accent};
          }

          /* ── Form Elements ─────────────────────────────────────────────── */
          .register-form {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }

          .step-content {
            animation: fadeUp 0.3s ease;
          }

          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(12px); }
            to { opacity: 1; transform: translateY(0); }
          }

          .step-title {
            font-size: 18px;
            font-weight: 700;
            color: ${T.textPrimary};
            margin-bottom: 20px;
            padding-bottom: 12px;
            border-bottom: 2px solid ${T.border};
          }

          .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
          }

          .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .form-group.full-width {
            grid-column: 1 / -1;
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

          .form-group label .optional {
            color: ${T.textMuted};
            font-weight: 400;
            font-size: 12px;
          }

          .form-group input,
          .form-group select {
            width: 100%;
            padding: 10px 14px;
            font-family: ${T.fontDisplay};
            font-size: 14px;
            color: ${T.textPrimary};
            background: #fafbfb;
            border: 1.5px solid ${T.borderMid};
            border-radius: ${T.radiusSm};
            outline: none;
            transition: all 0.2s ease;
          }

          .form-group input:focus,
          .form-group select:focus {
            border-color: ${T.accent};
            background: #ffffff;
            box-shadow: 0 0 0 4px ${T.accentSubtle};
          }

          .form-group input.error,
          .form-group select.error {
            border-color: ${T.red};
            background: #fff5f5;
          }

          .form-group input:disabled,
          .form-group select:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .field-error {
            font-size: 12px;
            color: ${T.red};
            margin-top: 2px;
          }

          .password-wrapper {
            position: relative;
          }

          .password-toggle {
            position: absolute;
            right: 12px;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            cursor: pointer;
            font-size: 18px;
            padding: 4px;
            color: ${T.textMuted};
            transition: color 0.2s;
          }

          .password-toggle:hover {
            color: ${T.textPrimary};
          }

          .password-hint {
            font-size: 12px;
            color: ${T.textMuted};
            margin-top: 4px;
          }

          /* ── Buttons ────────────────────────────────────────────────────── */
          .btn-next,
          .btn-prev,
          .btn-submit {
            padding: 12px 24px;
            border: none;
            border-radius: ${T.radiusSm};
            font-family: ${T.fontDisplay};
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            min-height: 46px;
          }

          .btn-next {
            background: ${T.accent};
            color: #ffffff;
            box-shadow: 0 4px 16px ${T.accentGlow};
            margin-left: auto;
          }

          .btn-next:hover:not(:disabled) {
            background: ${T.accentDim};
            transform: translateY(-1px);
          }

          .btn-prev {
            background: ${T.surfaceHigh};
            color: ${T.textSec};
          }

          .btn-prev:hover:not(:disabled) {
            background: #dce3e0;
          }

          .btn-submit {
            width: 100%;
            background: ${T.accent};
            color: #ffffff;
            box-shadow: 0 4px 16px ${T.accentGlow};
          }

          .btn-submit:hover:not(:disabled) {
            background: ${T.accentDim};
            transform: translateY(-1px);
          }

          .btn-next:disabled,
          .btn-prev:disabled,
          .btn-submit:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
          }

          .step-actions {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            margin-top: 16px;
            padding-top: 16px;
            border-top: 1px solid ${T.border};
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

          /* ── Publications ───────────────────────────────────────────────── */
          .publications-section {
            margin-top: 12px;
            padding: 16px;
            background: ${T.surfaceHigh};
            border-radius: ${T.radiusSm};
            border: 1px solid ${T.border};
          }

          .publications-title {
            font-size: 15px;
            font-weight: 600;
            color: ${T.textPrimary};
            margin-bottom: 4px;
          }

          .publications-subtitle {
            font-size: 13px;
            color: ${T.textMuted};
            margin-bottom: 14px;
          }

          .publications-subtitle small {
            display: block;
            margin-top: 2px;
            font-size: 12px;
          }

          .file-upload-area {
            position: relative;
          }

          .file-upload-area input[type="file"] {
            position: absolute;
            opacity: 0;
            width: 0.1px;
            height: 0.1px;
            pointer-events: none;
          }

          .file-upload-label {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 24px 16px;
            border: 2px dashed ${T.borderMid};
            border-radius: ${T.radiusSm};
            background: #ffffff;
            cursor: pointer;
            transition: all 0.2s ease;
            color: ${T.textMuted};
            text-align: center;
            min-height: 100px;
          }

          .file-upload-label:hover {
            border-color: ${T.accent};
            background: ${T.accentSubtle};
            color: ${T.accent};
          }

          .file-upload-label svg {
            color: ${T.accent};
          }

          .file-upload-label span {
            font-size: 14px;
            font-weight: 500;
          }

          .file-upload-hint {
            font-size: 12px !important;
            font-weight: 400 !important;
            color: ${T.textMuted};
          }

          .publication-errors {
            margin-top: 12px;
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .publication-error-item {
            font-size: 12.5px;
            color: ${T.red};
            padding: 6px 10px;
            background: ${T.redSubtle};
            border-radius: 6px;
          }

          .publication-list {
            margin-top: 12px;
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .publication-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px;
            background: #ffffff;
            border: 1px solid ${T.border};
            border-radius: ${T.radiusSm};
            animation: fadeUp 0.2s ease;
          }

          .publication-icon {
            font-size: 18px;
            flex-shrink: 0;
          }

          .publication-name {
            flex: 1;
            font-size: 13px;
            color: ${T.textPrimary};
            font-weight: 500;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .publication-size {
            font-size: 12px;
            color: ${T.textMuted};
            flex-shrink: 0;
          }

          .publication-remove {
            background: none;
            border: none;
            cursor: pointer;
            color: ${T.textMuted};
            font-size: 16px;
            padding: 4px 8px;
            border-radius: 6px;
            transition: all 0.15s;
            flex-shrink: 0;
            line-height: 1;
          }

          .publication-remove:hover:not(:disabled) {
            background: ${T.redSubtle};
            color: ${T.red};
          }

          .publication-remove:disabled {
            opacity: 0.4;
            cursor: not-allowed;
          }

          /* ── Social Section ────────────────────────────────────────────── */
          .social-section {
            margin-top: 8px;
            padding: 16px;
            background: ${T.surfaceHigh};
            border-radius: ${T.radiusSm};
            border: 1px solid ${T.border};
          }

          .social-title {
            font-size: 15px;
            font-weight: 600;
            color: ${T.textPrimary};
            margin-bottom: 4px;
          }

          .social-subtitle {
            font-size: 13px;
            color: ${T.textMuted};
            margin-bottom: 12px;
          }

          /* ── Inline Checkboxes (MS/PhD Completed) ─────────────────────────── */
          .checkbox-group {
            display: flex;
            align-items: center;
          }

          .inline-checkbox {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 14px;
            font-weight: 500;
            color: ${T.textPrimary};
            cursor: pointer;
            margin-top: 8px;
          }

          .inline-checkbox input[type="checkbox"] {
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            accent-color: ${T.accent};
            cursor: pointer;
          }

          /* ── Location ──────────────────────────────────────────────────── */
          .location-actions {
            display: flex;
            align-items: center;
            gap: 12px;
            margin: 4px 0 20px;
            flex-wrap: wrap;
          }

          .btn-location {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 10px 18px;
            background: ${T.blueSubtle};
            color: ${T.blue};
            font-family: ${T.fontDisplay};
            font-weight: 600;
            font-size: 13px;
            border-radius: ${T.radiusSm};
            border: 1px solid rgba(29,111,165,0.2);
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .btn-location:hover:not(:disabled) {
            background: rgba(29,111,165,0.16);
          }

          .btn-location:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .location-status {
            font-size: 13px;
            color: ${T.green};
          }

          .location-error {
            font-size: 13px;
            color: ${T.red};
          }

          /* ── Terms ─────────────────────────────────────────────────────── */
          .terms-section {
            margin: 8px 0 4px;
          }

          .terms-checkbox {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            font-size: 13px;
            color: ${T.textSec};
            cursor: pointer;
          }

          .terms-checkbox input[type="checkbox"] {
            margin-top: 2px;
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            accent-color: ${T.accent};
            cursor: pointer;
          }

          .terms-checkbox input[type="checkbox"].error {
            outline: 2px solid ${T.red};
          }

          .terms-checkbox a {
            color: ${T.accent};
            text-decoration: none;
            font-weight: 500;
          }

          .terms-checkbox a:hover {
            text-decoration: underline;
          }

          /* ── Footer ─────────────────────────────────────────────────────── */
          .register-footer {
            margin-top: 24px;
            text-align: center;
            padding-top: 16px;
            border-top: 1px solid ${T.border};
          }

          .register-footer p {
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

          /* ── Responsive ────────────────────────────────────────────────── */
          @media (max-width: 768px) {
            .register-card {
              padding: 28px 20px;
            }

            .register-title {
              font-size: 24px;
            }

            .form-row {
              grid-template-columns: 1fr;
              gap: 12px;
            }

            .step-actions {
              flex-direction: column;
            }

            .step-actions button {
              width: 100%;
            }

            .step-line {
              width: 24px;
            }

            .file-upload-label {
              padding: 18px 12px;
              min-height: 80px;
            }

            .publication-item {
              flex-wrap: wrap;
            }

            .publication-name {
              white-space: normal;
              flex-basis: 100%;
              order: 3;
            }

            .publication-size {
              order: 2;
            }

            .publication-remove {
              order: 1;
            }
          }

          @media (max-width: 480px) {
            .register-container {
              padding: 20px 12px 40px;
            }

            .register-card {
              padding: 24px 16px;
            }

            .register-title {
              font-size: 22px;
            }
          }
        `}</style>

        <div className="register-container">
          <div className="register-card">
            {/* Header */}
            <div className="register-header">
              <div className="register-eyebrow">
                <span className="register-eyebrow-line" />
                Join KUBAA
              </div>
              <h1 className="register-title">
                Become a <span className="register-title-accent">Member</span>
              </h1>
              <p className="register-subtitle">
                Join the Khulna University Biotechnology &amp; Genetic Engineering Alumni Association
              </p>
            </div>

            {/* Step Indicator */}
            {renderStepIndicator()}

            {/* API Error */}
            {apiError && (
              <div className="register-error" role="alert">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
                  <line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="register-form" noValidate>
              {/* Step 1: Personal Information */}
              {step === 1 && (
                <div className="step-content">
                  <h3 className="step-title">Personal Information</h3>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="member_name">Full Name <span className="required">*</span></label>
                      <input
                        type="text"
                        id="member_name"
                        name="member_name"
                        value={formData.member_name}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter your full name"
                        className={errors.member_name && touched.member_name ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.member_name && touched.member_name && (
                        <span className="field-error">{errors.member_name}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="memberdetail_fathername">Father's Name <span className="required">*</span></label>
                      <input
                        type="text"
                        id="memberdetail_fathername"
                        name="memberdetail_fathername"
                        value={formData.memberdetail_fathername}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter father's name"
                        className={errors.memberdetail_fathername && touched.memberdetail_fathername ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.memberdetail_fathername && touched.memberdetail_fathername && (
                        <span className="field-error">{errors.memberdetail_fathername}</span>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="memberdetail_mothername">Mother's Name <span className="required">*</span></label>
                      <input
                        type="text"
                        id="memberdetail_mothername"
                        name="memberdetail_mothername"
                        value={formData.memberdetail_mothername}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter mother's name"
                        className={errors.memberdetail_mothername && touched.memberdetail_mothername ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.memberdetail_mothername && touched.memberdetail_mothername && (
                        <span className="field-error">{errors.memberdetail_mothername}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="member_mobile">Mobile Number <span className="required">*</span></label>
                      <input
                        type="tel"
                        id="member_mobile"
                        name="member_mobile"
                        value={formData.member_mobile}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter mobile number"
                        className={errors.member_mobile && touched.member_mobile ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.member_mobile && touched.member_mobile && (
                        <span className="field-error">{errors.member_mobile}</span>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="member_email">Email Address <span className="required">*</span></label>
                      <input
                        type="email"
                        id="member_email"
                        name="member_email"
                        value={formData.member_email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter your email"
                        className={errors.member_email && touched.member_email ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.member_email && touched.member_email && (
                        <span className="field-error">{errors.member_email}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="memberdetail_emergencymobile">Emergency Mobile <span className="optional">(Optional)</span></label>
                      <input
                        type="tel"
                        id="memberdetail_emergencymobile"
                        name="memberdetail_emergencymobile"
                        value={formData.memberdetail_emergencymobile}
                        onChange={handleChange}
                        placeholder="Emergency contact number"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="member_dob">Date of Birth <span className="required">*</span></label>
                      <input
                        type="date"
                        id="member_dob"
                        name="member_dob"
                        value={formData.member_dob}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={errors.member_dob && touched.member_dob ? 'error' : ''}
                        disabled={isLoading}
                        max={new Date().toISOString().split('T')[0]}
                      />
                      {errors.member_dob && touched.member_dob && (
                        <span className="field-error">{errors.member_dob}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="member_gender">Gender <span className="required">*</span></label>
                      <select
                        id="member_gender"
                        name="member_gender"
                        value={formData.member_gender}
                        onChange={handleChange}
                        disabled={isLoading}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="member_bloodgroup">Blood Group <span className="required">*</span></label>
                      <select
                        id="member_bloodgroup"
                        name="member_bloodgroup"
                        value={formData.member_bloodgroup}
                        onChange={handleChange}
                        disabled={isLoading}
                      >
                        <option value="A Positive">A Positive</option>
                        <option value="A Negative">A Negative</option>
                        <option value="B Positive">B Positive</option>
                        <option value="B Negative">B Negative</option>
                        <option value="O Positive">O Positive</option>
                        <option value="O Negative">O Negative</option>
                        <option value="AB Positive">AB Positive</option>
                        <option value="AB Negative">AB Negative</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="memberdetail_maritalstatus">Marital Status <span className="required">*</span></label>
                      <select
                        id="memberdetail_maritalstatus"
                        name="memberdetail_maritalstatus"
                        value={formData.memberdetail_maritalstatus}
                        onChange={handleChange}
                        disabled={isLoading}
                      >
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Separated">Separated</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group full-width">
                      <label htmlFor="member_password">Password <span className="required">*</span></label>
                      <div className="password-wrapper">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          id="member_password"
                          name="member_password"
                          value={formData.member_password}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="Create a strong password"
                          className={errors.member_password && touched.member_password ? 'error' : ''}
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          disabled={isLoading}
                        >
                          {showPassword ? '🙈' : '👁️'}
                        </button>
                      </div>
                      {errors.member_password && touched.member_password && (
                        <span className="field-error">{errors.member_password}</span>
                      )}
                      <div className="password-hint">Must be at least 8 characters and include uppercase &amp; lowercase letters, a number, and a special character</div>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group full-width">
                      <label htmlFor="member_password_confirmation">Confirm Password <span className="required">*</span></label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="member_password_confirmation"
                        name="member_password_confirmation"
                        value={formData.member_password_confirmation}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Confirm your password"
                        className={errors.member_password_confirmation && touched.member_password_confirmation ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.member_password_confirmation && touched.member_password_confirmation && (
                        <span className="field-error">{errors.member_password_confirmation}</span>
                      )}
                    </div>
                  </div>

                  <div className="step-actions">
                    <button type="button" className="btn-next" onClick={handleNext} disabled={isLoading}>
                      Next Step →
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Academic Information */}
              {step === 2 && (
                <div className="step-content">
                  <h3 className="step-title">Academic Information</h3>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="member_degree">First Degree from KU.BGE <span className="required">*</span></label>
                      <select
                        id="member_degree"
                        name="member_degree"
                        value={formData.member_degree}
                        onChange={handleChange}
                        disabled={isLoading}
                      >
                        <option value="BSC">BSc</option>
                        <option value="MSC">MSc</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="member_batch">Batch <span className="required">*</span></label>
                      <select
                        id="member_batch"
                        name="member_batch"
                        value={formData.member_batch}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={errors.member_batch && touched.member_batch ? 'error' : ''}
                        disabled={isLoading}
                      >
                        <option value="">Select Batch</option>
                        {batchOptions.map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                      {errors.member_batch && touched.member_batch && (
                        <span className="field-error">{errors.member_batch}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="member_studentid">Student ID <span className="required">*</span></label>
                      <input
                        type="text"
                        id="member_studentid"
                        name="member_studentid"
                        value={formData.member_studentid}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter your student ID"
                        className={errors.member_studentid && touched.member_studentid ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.member_studentid && touched.member_studentid && (
                        <span className="field-error">{errors.member_studentid}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="memberdetail_highetsdegree">Highest Degree from KU.BGE <span className="required">*</span></label>
                      <select
                        id="memberdetail_highetsdegree"
                        name="memberdetail_highetsdegree"
                        value={formData.memberdetail_highetsdegree}
                        onChange={handleChange}
                        disabled={isLoading}
                      >
                        <option value="BSC">BSc</option>
                        <option value="MSC">MSc</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group checkbox-group">
                      <label className="inline-checkbox">
                        <input
                          type="checkbox"
                          name="memberdetail_ms_completed"
                          checked={formData.memberdetail_ms_completed}
                          onChange={handleChange}
                          disabled={isLoading}
                        />
                        <span>MS Completed</span>
                      </label>
                    </div>

                    <div className="form-group checkbox-group">
                      <label className="inline-checkbox">
                        <input
                          type="checkbox"
                          name="memberdetail_phd_completed"
                          checked={formData.memberdetail_phd_completed}
                          onChange={handleChange}
                          disabled={isLoading}
                        />
                        <span>PhD Completed</span>
                      </label>
                    </div>
                  </div>

                  <div className="step-actions">
                    <button type="button" className="btn-prev" onClick={handlePrev} disabled={isLoading}>
                      ← Previous
                    </button>
                    <button type="button" className="btn-next" onClick={handleNext} disabled={isLoading}>
                      Next Step →
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Professional Information */}
              {step === 3 && (
                <div className="step-content">
                  <h3 className="step-title">Professional Information</h3>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="memberdetail_profession">Profession <span className="required">*</span></label>
                      <select
                        id="memberdetail_profession"
                        name="memberdetail_profession"
                        value={formData.memberdetail_profession}
                        onChange={handleChange}
                        disabled={isLoading}
                      >
                        <option value="Public Service">Public Service</option>
                        <option value="Private Service">Private Service</option>
                        <option value="Masters">Masters</option>
                        <option value="Ph.D">Ph.D</option>
                        <option value="Doctorate">Doctorate</option>
                        <option value="Researcher">Researcher</option>
                        <option value="Scientist">Scientist</option>
                        <option value="Teacher">Teacher</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="memberdetail_professionval1">
                        {formData.memberdetail_profession === 'Public Service' ? 'Designation' :
                         formData.memberdetail_profession === 'Private Service' ? 'Designation' :
                         'Research Interest'} <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        id="memberdetail_professionval1"
                        name="memberdetail_professionval1"
                        value={formData.memberdetail_professionval1}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder={
                          formData.memberdetail_profession === 'Public Service' ? 'e.g., Professor' :
                          formData.memberdetail_profession === 'Private Service' ? 'e.g., Software Engineer' :
                          'e.g., Infection Biology, Tissue Engineering'
                        }
                        className={errors.memberdetail_professionval1 && touched.memberdetail_professionval1 ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.memberdetail_professionval1 && touched.memberdetail_professionval1 && (
                        <span className="field-error">{errors.memberdetail_professionval1}</span>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="memberdetail_professionval2">
                        {formData.memberdetail_profession === 'Public Service' ? 'Sector' :
                         formData.memberdetail_profession === 'Private Service' ? 'Sector' :
                         'Institute'} <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        id="memberdetail_professionval2"
                        name="memberdetail_professionval2"
                        value={formData.memberdetail_professionval2}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder={
                          formData.memberdetail_profession === 'Public Service' ? 'e.g., Education, Health' :
                          formData.memberdetail_profession === 'Private Service' ? 'e.g., IT, Finance' :
                          'e.g., KU, Dhaka University'
                        }
                        className={errors.memberdetail_professionval2 && touched.memberdetail_professionval2 ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.memberdetail_professionval2 && touched.memberdetail_professionval2 && (
                        <span className="field-error">{errors.memberdetail_professionval2}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="memberdetail_professionval3">
                        {formData.memberdetail_profession === 'Public Service' ? 'Organization (N/A)' :
                         formData.memberdetail_profession === 'Private Service' ? 'Organization' :
                         'Country'} <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        id="memberdetail_professionval3"
                        name="memberdetail_professionval3"
                        value={formData.memberdetail_professionval3}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder={
                          formData.memberdetail_profession === 'Public Service' ? 'N/A' :
                          formData.memberdetail_profession === 'Private Service' ? 'e.g., Google' :
                          'e.g., Bangladesh, USA'
                        }
                        className={errors.memberdetail_professionval3 && touched.memberdetail_professionval3 ? 'error' : ''}
                        disabled={isLoading}
                      />
                      {errors.memberdetail_professionval3 && touched.memberdetail_professionval3 && (
                        <span className="field-error">{errors.memberdetail_professionval3}</span>
                      )}
                    </div>
                  </div>

                  {/* Current Location */}
                  <div className="social-section">
                    <h4 className="social-title">Current Location <span className="optional">(Optional)</span></h4>
                    <p className="social-subtitle">
                      Let other alumni know roughly where you're based. You can enter it manually,
                      or use your browser to detect it automatically.
                    </p>

                    <div className="location-actions">
                      <button
                        type="button"
                        className="btn-location"
                        onClick={handleGetCurrentLocation}
                        disabled={isLoading || isLocating}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path d="M12 21c-4.5-4-7-7.5-7-11a7 7 0 1 1 14 0c0 3.5-2.5 7-7 11z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                        {isLocating ? 'Detecting Location…' : 'Get Current Location'}
                      </button>

                      {locationCaptured && !locationError && (
                        <span className="location-status">
                          ✓ Location captured ({Number(formData.memberdetail_latitude).toFixed(4)}, {Number(formData.memberdetail_longitude).toFixed(4)})
                        </span>
                      )}
                      {locationError && <span className="location-error">{locationError}</span>}
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="memberdetail_current_city">City</label>
                        <input
                          type="text"
                          id="memberdetail_current_city"
                          name="memberdetail_current_city"
                          value={formData.memberdetail_current_city}
                          onChange={handleChange}
                          placeholder="e.g., Dhaka"
                          maxLength={100}
                          disabled={isLoading}
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="memberdetail_current_country">Country</label>
                        <input
                          type="text"
                          id="memberdetail_current_country"
                          name="memberdetail_current_country"
                          value={formData.memberdetail_current_country}
                          onChange={handleChange}
                          placeholder="e.g., Bangladesh"
                          maxLength={100}
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Publications Section */}
                  {renderPublicationsSection()}

                  {/* Social Media */}
                  <div className="social-section">
                    <h4 className="social-title">Social Media Links</h4>
                    <p className="social-subtitle">Connect with fellow alumni (Optional)</p>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="memberdetail_fb">Facebook Profile URL</label>
                        <input
                          type="url"
                          id="memberdetail_fb"
                          name="memberdetail_fb"
                          value={formData.memberdetail_fb}
                          onChange={handleChange}
                          placeholder="https://facebook.com/your-profile"
                          disabled={isLoading}
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="memberdetail_ln">LinkedIn Profile URL</label>
                        <input
                          type="url"
                          id="memberdetail_ln"
                          name="memberdetail_ln"
                          value={formData.memberdetail_ln}
                          onChange={handleChange}
                          placeholder="https://linkedin.com/in/your-profile"
                          disabled={isLoading}
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="memberdetail_tw">Twitter/X Profile URL</label>
                        <input
                          type="url"
                          id="memberdetail_tw"
                          name="memberdetail_tw"
                          value={formData.memberdetail_tw}
                          onChange={handleChange}
                          placeholder="https://twitter.com/your-profile"
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Terms */}
                  <div className="terms-section">
                    <label className="terms-checkbox">
                      <input
                        type="checkbox"
                        name="agree_terms"
                        checked={formData.agree_terms}
                        onChange={handleChange}
                        className={errors.agree_terms ? 'error' : ''}
                        disabled={isLoading}
                      />
                      <span>
                        I have read and agree to the{' '}
                        <Link to="/terms" target="_blank">Terms of Service</Link>
                        {' '}and{' '}
                        <Link to="/privacy" target="_blank">Privacy Policy</Link>
                      </span>
                    </label>
                    {errors.agree_terms && <span className="field-error">{errors.agree_terms}</span>}
                  </div>

                  <div className="step-actions">
                    <button type="button" className="btn-prev" onClick={handlePrev} disabled={isLoading}>
                      ← Previous
                    </button>
                    <button type="submit" className="btn-submit" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <span className="spinner"></span>
                          Registering...
                        </>
                      ) : (
                        'Complete Registration'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* Login Link */}
            <div className="register-footer">
              <p>
                Already have an account?{' '}
                <Link to="/login" className="auth-link">Sign in here</Link>
              </p>
            </div>
          </div>
        </div>
      </main>

    </>
  )
}

export default MemberRegistration