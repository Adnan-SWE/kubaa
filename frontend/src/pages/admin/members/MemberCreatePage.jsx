// src/pages/admin/members/MemberCreatePage.jsx

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  back: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  ),
  save: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  ),
  cancel: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  user: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  graduation: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10l-10-5L2 10l10 5 10-5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  ),
  family: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  briefcase: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </svg>
  ),
  social: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.78.33 1.29.6 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  membership: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  ),
  password: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
}

const MemberCreatePage = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    // Personal Information
    member_name: '',
    member_studentid: '',
    member_email: '',
    member_mobile: '',
    member_gender: 'Male',
    member_dob: '',
    member_bloodgroup: 'A Positive',

    // Academic Information
    member_degree: 'BSC',
    member_batch: '',

    // Password
    member_password: '',
    member_password_confirmation: '',

    // Membership & Status
    member_type: 0,
    member_membershipstatus: -1,
    member_approved: 1,
    member_activestatus: 1,
    member_blocked: 0,
    member_expiredate: '',

    // Family Information
    memberdetail_fathername: '',
    memberdetail_mothername: '',
    memberdetail_emergencymobile: '',
    memberdetail_maritalstatus: 'Single',

    // Professional Information
    memberdetail_profession: 'Private Service',
    memberdetail_professionval1: '',
    memberdetail_professionval2: '',
    memberdetail_professionval3: '',

    // Social Media
    memberdetail_fb: '',
    memberdetail_ln: '',
    memberdetail_tw: '',
  })

  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: '' }))
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched(prev => ({ ...prev, [name]: true }))
  }

  // ─── Validation ──────────────────────────────────────────────────────────────

  const validateForm = () => {
    const newErrors = {}

    // Required fields
    if (!form.member_name?.trim()) {
      newErrors.member_name = 'Full name is required'
    }
    if (!form.member_studentid?.trim()) {
      newErrors.member_studentid = 'Student ID is required'
    }
    if (!form.member_email?.trim()) {
      newErrors.member_email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.member_email)) {
      newErrors.member_email = 'Invalid email format'
    }
    if (!form.member_mobile?.trim()) {
      newErrors.member_mobile = 'Mobile number is required'
    }
    if (!form.member_batch?.trim()) {
      newErrors.member_batch = 'Batch is required'
    }
    if (!form.member_password) {
        newErrors.member_password = 'Password is required'
    } else if (form.member_password.length < 8) {
        newErrors.member_password = 'Password must be at least 8 characters'
    }
    
    // ✅ Check password confirmation
    if (!form.member_password_confirmation) {
        newErrors.member_password_confirmation = 'Please confirm your password'
    } else if (form.member_password !== form.member_password_confirmation) {
        newErrors.member_password_confirmation = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ─── Submit ──────────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
      e.preventDefault()

      // ✅ Log the form data to debug
      console.log('Form Data:', form)
      console.log('Password:', form.member_password)
      console.log('Password Confirmation:', form.member_password_confirmation)
      console.log('Passwords match?', form.member_password === form.member_password_confirmation)

      if (!validateForm()) {
          const firstError = Object.values(errors)[0]
          Swal.fire({
              title: 'Validation Error',
              text: firstError,
              icon: 'error',
              confirmButtonColor: '#b3261e',
          })
          return
      }

      setLoading(true)

      try {
          // ✅ Explicitly include password confirmation
          const submitData = {
              member_name: form.member_name,
              member_studentid: form.member_studentid,
              member_email: form.member_email,
              member_mobile: form.member_mobile,
              member_gender: form.member_gender,
              member_dob: form.member_dob,
              member_bloodgroup: form.member_bloodgroup,
              member_degree: form.member_degree,
              member_batch: form.member_batch,
              member_password: form.member_password,
              member_password_confirmation: form.member_password_confirmation, // ✅ Must match
              member_type: form.member_type,
              member_membershipstatus: form.member_membershipstatus,
              member_approved: form.member_approved,
              member_activestatus: form.member_activestatus,
              member_blocked: form.member_blocked,
              member_expiredate: form.member_expiredate,
              memberdetail_fathername: form.memberdetail_fathername,
              memberdetail_mothername: form.memberdetail_mothername,
              memberdetail_emergencymobile: form.memberdetail_emergencymobile,
              memberdetail_maritalstatus: form.memberdetail_maritalstatus,
              memberdetail_profession: form.memberdetail_profession,
              memberdetail_professionval1: form.memberdetail_professionval1,
              memberdetail_professionval2: form.memberdetail_professionval2,
              memberdetail_professionval3: form.memberdetail_professionval3,
              memberdetail_fb: form.memberdetail_fb,
              memberdetail_ln: form.memberdetail_ln,
              memberdetail_tw: form.memberdetail_tw,
          }

          console.log('Submitting Data:', submitData)

          const response = await adminApi.createMember(submitData)

          if (response.data?.success) {
              await Swal.fire({
                  title: 'Success!',
                  text: 'Member created successfully.',
                  icon: 'success',
                  timer: 2000,
                  showConfirmButton: false,
              })
              navigate('/admin/members')
          }
      } catch (error) {
          console.error('Create error:', error)

          if (error.response?.data?.errors) {
              const backendErrors = error.response.data.errors
              console.log('Backend Errors:', backendErrors)
              setErrors(backendErrors)

              const firstError = Object.values(backendErrors).flat()[0]
              Swal.fire({
                  title: 'Validation Error',
                  text: firstError || 'Please check the form for errors.',
                  icon: 'error',
                  confirmButtonColor: '#b3261e',
              })
          } else {
              toast.error(error.response?.data?.message || 'Failed to create member')
          }
      } finally {
          setLoading(false)
      }
  }

  const handleCancel = async () => {
    const result = await Swal.fire({
      title: 'Cancel Creation',
      text: 'Are you sure you want to cancel? Any entered data will be lost.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#b3261e',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, Cancel',
      cancelButtonText: 'Continue',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      navigate('/admin/members')
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="member-create-page">
      <style>{`
        .member-create-page {
          padding: 24px;
          max-width: 1200px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
        }

        .member-create-page,
        .member-create-page *,
        .member-create-page *::before,
        .member-create-page *::after {
          box-sizing: border-box;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          flex-wrap: wrap;
          gap: 12px;
        }

        .page-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .page-header-left h1 {
          font-size: 24px;
          font-weight: 800;
          color: var(--txt-primary);
          margin: 0;
        }

        .btn {
          padding: 8px 20px;
          border: none;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-family: 'Ubuntu Sans', sans-serif;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          text-decoration: none;
        }

        .btn:hover {
          transform: translateY(-1px);
        }

        .btn-secondary {
          background: var(--bg-hover);
          color: var(--txt-secondary);
        }
        .btn-secondary:hover {
          background: var(--border);
        }

        .btn-primary {
          background: #b45f06;
          color: #fff;
        }
        .btn-primary:hover {
          background: #8e4a05;
          box-shadow: 0 4px 12px rgba(180, 95, 6, 0.25);
        }

        .btn-danger {
          background: #b3261e;
          color: #fff;
        }
        .btn-danger:hover {
          background: #8a1d17;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .create-form {
          background: var(--bg-card);
          border-radius: 16px;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-card);
          overflow: hidden;
        }

        .form-section {
          padding: 24px;
          border-bottom: 1px solid var(--border);
        }

        .form-section:last-child {
          border-bottom: none;
        }

        .form-section-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
        }

        .form-section-header svg {
          color: #b45f06;
        }

        .form-section-header h3 {
          font-size: 15px;
          font-weight: 700;
          color: var(--txt-primary);
          margin: 0;
        }

        .form-section-header .section-badge {
          font-size: 11px;
          font-weight: 600;
          color: var(--txt-muted);
          background: var(--bg-hover);
          padding: 2px 8px;
          border-radius: 100px;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .form-group label {
          font-size: 13px;
          font-weight: 600;
          color: var(--txt-primary);
        }

        .form-group label .required {
          color: var(--danger);
          margin-left: 2px;
        }

        .form-group label .optional {
          color: var(--txt-muted);
          font-weight: 400;
          font-size: 12px;
          margin-left: 4px;
        }

        .form-group input,
        .form-group select {
          padding: 8px 12px;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 14px;
          font-family: 'Ubuntu Sans', sans-serif;
          transition: all 0.2s;
          background: var(--bg-input);
          color: var(--txt-primary);
          width: 100%;
        }

        .form-group input:focus,
        .form-group select:focus {
          outline: none;
          border-color: #b45f06;
          background: var(--bg-card);
          box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
        }

        .form-group input.error,
        .form-group select.error {
          border-color: var(--danger);
          background: color-mix(in srgb, var(--danger) 8%, var(--bg-input));
        }

        .form-group .field-hint {
          font-size: 11px;
          color: var(--txt-muted);
          margin-top: 2px;
        }

        .password-wrapper {
          position: relative;
        }

        .password-wrapper input {
          padding-right: 40px;
        }

        .password-toggle {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: var(--txt-muted);
          padding: 4px;
        }

        .password-toggle:hover {
          color: var(--txt-primary);
        }

        .error-text {
          font-size: 12px;
          color: var(--danger);
          margin-top: 2px;
        }

        .form-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          padding: 20px 24px;
          background: var(--bg-page);
          border-top: 1px solid var(--border);
        }

        @media (max-width: 992px) {
          .form-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 768px) {
          .member-create-page {
            padding: 16px;
          }

          .page-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .page-header-left {
            flex-wrap: wrap;
          }

          .form-grid {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .form-section {
            padding: 16px;
          }

          .form-actions {
            flex-direction: column-reverse;
            padding: 16px;
          }

          .form-actions .btn {
            justify-content: center;
            width: 100%;
          }
        }

        @media (max-width: 480px) {
          .member-create-page {
            padding: 12px;
          }

          .page-header-left h1 {
            font-size: 20px;
          }

          .page-header-actions {
            width: 100%;
          }

          .page-header-actions .btn {
            width: 100%;
            justify-content: center;
          }

          .form-section-header {
            flex-wrap: wrap;
          }

          .form-section-header h3 {
            font-size: 14px;
          }

          /* 16px prevents iOS Safari from auto-zooming on focus */
          .form-group input,
          .form-group select {
            font-size: 16px;
            padding: 10px 12px;
          }

          .btn {
            min-height: 42px;
          }

          .password-toggle {
            min-width: 36px;
            min-height: 36px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }

        @media (max-width: 375px) {
          .member-create-page {
            padding: 10px;
          }

          .form-section {
            padding: 14px 12px;
          }

          .page-header-left h1 {
            font-size: 18px;
          }
        }
      `}</style>

      {/* ─── Page Header ────────────────────────────────────────────────────── */}

      <div className="page-header">
        <div className="page-header-left">
          <button className="btn btn-secondary" onClick={() => navigate('/admin/members')}>
            {Icons.back} Back
          </button>
          <h1>Create New Member</h1>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-danger" onClick={handleCancel}>
            {Icons.cancel} Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {Icons.save} {loading ? 'Creating...' : 'Create Member'}
          </button>
        </div>
      </div>

      {/* ─── Create Form ─────────────────────────────────────────────────────── */}

      <form onSubmit={handleSubmit} className="create-form" noValidate>
        {/* Personal Information */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.user}
            <h3>Personal Information</h3>
            <span className="section-badge">Required</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Full Name <span className="required">*</span></label>
              <input
                type="text"
                name="member_name"
                value={form.member_name}
                onChange={handleChange}
                onBlur={handleBlur}
                className={errors.member_name ? 'error' : ''}
                placeholder="Enter full name"
                required
              />
              {errors.member_name && <span className="error-text">{errors.member_name}</span>}
            </div>
            <div className="form-group">
              <label>Student ID <span className="required">*</span></label>
              <input
                type="text"
                name="member_studentid"
                value={form.member_studentid}
                onChange={handleChange}
                onBlur={handleBlur}
                className={errors.member_studentid ? 'error' : ''}
                placeholder="Enter student ID"
                required
              />
              {errors.member_studentid && <span className="error-text">{errors.member_studentid}</span>}
            </div>
            <div className="form-group">
              <label>Email <span className="required">*</span></label>
              <input
                type="email"
                name="member_email"
                value={form.member_email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={errors.member_email ? 'error' : ''}
                placeholder="Enter email address"
                required
              />
              {errors.member_email && <span className="error-text">{errors.member_email}</span>}
            </div>
            <div className="form-group">
              <label>Mobile <span className="required">*</span></label>
              <input
                type="text"
                name="member_mobile"
                value={form.member_mobile}
                onChange={handleChange}
                onBlur={handleBlur}
                className={errors.member_mobile ? 'error' : ''}
                placeholder="Enter mobile number"
                required
              />
              {errors.member_mobile && <span className="error-text">{errors.member_mobile}</span>}
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select name="member_gender" value={form.member_gender} onChange={handleChange}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Date of Birth</label>
              <input
                type="date"
                name="member_dob"
                value={form.member_dob}
                onChange={handleChange}
                onBlur={handleBlur}
              />
              {errors.member_dob && <span className="error-text">{errors.member_dob}</span>}
            </div>
            <div className="form-group">
              <label>Blood Group</label>
              <select name="member_bloodgroup" value={form.member_bloodgroup} onChange={handleChange}>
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
          </div>
        </div>

        {/* Academic Information */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.graduation}
            <h3>Academic Information</h3>
            <span className="section-badge">Required</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Degree <span className="required">*</span></label>
              <select name="member_degree" value={form.member_degree} onChange={handleChange}>
                <option value="BSC">BSc</option>
                <option value="MSC">MSc</option>
              </select>
              {errors.member_degree && <span className="error-text">{errors.member_degree}</span>}
            </div>
            <div className="form-group">
              <label>Batch <span className="required">*</span></label>
              <input
                type="text"
                name="member_batch"
                value={form.member_batch}
                onChange={handleChange}
                onBlur={handleBlur}
                className={errors.member_batch ? 'error' : ''}
                placeholder="Enter batch year"
                required
              />
              {errors.member_batch && <span className="error-text">{errors.member_batch}</span>}
            </div>
          </div>
        </div>

        {/* Password */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.password}
            <h3>Password</h3>
            <span className="section-badge">Required</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Password <span className="required">*</span></label>
              <div className="password-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="member_password"
                  value={form.member_password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.member_password ? 'error' : ''}
                  placeholder="Min 8 characters"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.member_password && <span className="error-text">{errors.member_password}</span>}
              <span className="field-hint">Must be at least 8 characters with letters and numbers</span>
            </div>
            <div className="form-group">
              <label>Confirm Password <span className="required">*</span></label>
              <div className="password-wrapper">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="member_password_confirmation"
                  value={form.member_password_confirmation}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.member_password_confirmation ? 'error' : ''}
                  placeholder="Confirm your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.member_password_confirmation && <span className="error-text">{errors.member_password_confirmation}</span>}
            </div>
          </div>
        </div>

        {/* Membership & Status */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.membership}
            <h3>Membership & Status</h3>
            <span className="section-badge">Optional</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Membership Type</label>
              <select name="member_type" value={form.member_type} onChange={handleChange}>
                <option value="0">Not Set</option>
                <option value="99">Regular (Yearly)</option>
                <option value="100">Lifetime</option>
              </select>
              {errors.member_type && <span className="error-text">{errors.member_type}</span>}
            </div>
            <div className="form-group">
              <label>Membership Status</label>
              <select name="member_membershipstatus" value={form.member_membershipstatus} onChange={handleChange}>
                <option value="-1">Pending Payment</option>
                <option value="0">Expired</option>
                <option value="1">Active</option>
              </select>
              {errors.member_membershipstatus && <span className="error-text">{errors.member_membershipstatus}</span>}
            </div>
            <div className="form-group">
              <label>Expiry Date</label>
              <input
                type="date"
                name="member_expiredate"
                value={form.member_expiredate}
                onChange={handleChange}
                onBlur={handleBlur}
              />
              {errors.member_expiredate && <span className="error-text">{errors.member_expiredate}</span>}
            </div>
            <div className="form-group">
              <label>Approved</label>
              <select name="member_approved" value={form.member_approved} onChange={handleChange}>
                <option value="0">Pending</option>
                <option value="1">Approved</option>
              </select>
            </div>
            <div className="form-group">
                <label>Active Status</label>
                <select name="member_activestatus" value={form.member_activestatus} onChange={handleChange}>
                    <option value="0">Inactive</option>
                    <option value="1">Active</option>
                    <option value="2">⭐ Special (Discount)</option>
                </select>
                <span className="field-hint">Special status gives discount on membership fees</span>
            </div>
            <div className="form-group">
              <label>Blocked</label>
              <select name="member_blocked" value={form.member_blocked} onChange={handleChange}>
                <option value="0">Not Blocked</option>
                <option value="1">Blocked</option>
              </select>
            </div>
          </div>
        </div>

        {/* Family Information */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.family}
            <h3>Family Information</h3>
            <span className="section-badge">Optional</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Father's Name</label>
              <input
                type="text"
                name="memberdetail_fathername"
                value={form.memberdetail_fathername}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter father's name"
              />
            </div>
            <div className="form-group">
              <label>Mother's Name</label>
              <input
                type="text"
                name="memberdetail_mothername"
                value={form.memberdetail_mothername}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter mother's name"
              />
            </div>
            <div className="form-group">
              <label>Emergency Mobile</label>
              <input
                type="text"
                name="memberdetail_emergencymobile"
                value={form.memberdetail_emergencymobile}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter emergency contact"
              />
            </div>
            <div className="form-group">
              <label>Marital Status</label>
              <select name="memberdetail_maritalstatus" value={form.memberdetail_maritalstatus} onChange={handleChange}>
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Widowed">Widowed</option>
                <option value="Separated">Separated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.briefcase}
            <h3>Professional Information</h3>
            <span className="section-badge">Optional</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Profession</label>
              <select name="memberdetail_profession" value={form.memberdetail_profession} onChange={handleChange}>
                <option value="Public Service">Public Service</option>
                <option value="Private Service">Private Service</option>
                <option value="Masters">Masters</option>
                <option value="Ph.D">Ph.D</option>
                <option value="Doctorate">Doctorate</option>
              </select>
            </div>
            <div className="form-group">
              <label>
                {form.memberdetail_profession === 'Public Service' || form.memberdetail_profession === 'Private Service' 
                  ? 'Designation' 
                  : 'Research Interest'}
              </label>
              <input
                type="text"
                name="memberdetail_professionval1"
                value={form.memberdetail_professionval1}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={
                  form.memberdetail_profession === 'Public Service' || form.memberdetail_profession === 'Private Service'
                    ? 'Enter designation'
                    : 'Enter research interest'
                }
              />
            </div>
            <div className="form-group">
              <label>
                {form.memberdetail_profession === 'Public Service' || form.memberdetail_profession === 'Private Service' 
                  ? 'Sector' 
                  : 'Institute'}
              </label>
              <input
                type="text"
                name="memberdetail_professionval2"
                value={form.memberdetail_professionval2}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={
                  form.memberdetail_profession === 'Public Service' || form.memberdetail_profession === 'Private Service'
                    ? 'Enter sector'
                    : 'Enter institute'
                }
              />
            </div>
            <div className="form-group">
              <label>
                {form.memberdetail_profession === 'Public Service' 
                  ? 'Organization (N/A)' 
                  : form.memberdetail_profession === 'Private Service' 
                    ? 'Organization' 
                    : 'Country'}
              </label>
              <input
                type="text"
                name="memberdetail_professionval3"
                value={form.memberdetail_professionval3}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={
                  form.memberdetail_profession === 'Public Service' 
                    ? 'N/A' 
                    : form.memberdetail_profession === 'Private Service' 
                      ? 'Enter organization'
                      : 'Enter country'
                }
              />
            </div>
          </div>
        </div>

        {/* Social Media */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.social}
            <h3>Social Media</h3>
            <span className="section-badge">Optional</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Facebook URL</label>
              <input
                type="url"
                name="memberdetail_fb"
                value={form.memberdetail_fb}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="https://facebook.com/username"
              />
              <span className="field-hint">Enter full URL to your Facebook profile</span>
            </div>
            <div className="form-group">
              <label>LinkedIn URL</label>
              <input
                type="url"
                name="memberdetail_ln"
                value={form.memberdetail_ln}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="https://linkedin.com/in/username"
              />
              <span className="field-hint">Enter full URL to your LinkedIn profile</span>
            </div>
            <div className="form-group">
              <label>Twitter/X URL</label>
              <input
                type="url"
                name="memberdetail_tw"
                value={form.memberdetail_tw}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="https://twitter.com/username"
              />
              <span className="field-hint">Enter full URL to your Twitter/X profile</span>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={handleCancel}>
            {Icons.cancel} Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {Icons.save} {loading ? 'Creating...' : 'Create Member'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default MemberCreatePage