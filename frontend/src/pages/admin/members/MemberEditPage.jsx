// src/pages/admin/members/MemberEditPage.jsx

import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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
}

const MemberEditPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [form, setForm] = useState({
    member_name: '',
    member_studentid: '',
    member_email: '',
    member_mobile: '',
    member_gender: 'Male',
    member_dob: '',
    member_bloodgroup: 'A Positive',
    member_degree: 'BSC',
    member_batch: '',
    member_type: 0,
    member_membershipstatus: -1,
    member_approved: 1,
    member_activestatus: 1,
    member_blocked: 0,
    member_expiredate: '',
    memberdetail_fathername: '',
    memberdetail_mothername: '',
    memberdetail_emergencymobile: '',
    memberdetail_maritalstatus: 'Single',
    memberdetail_profession: 'Private Service',
    memberdetail_professionval1: '',
    memberdetail_professionval2: '',
    memberdetail_professionval3: '',
    memberdetail_fb: '',
    memberdetail_ln: '',
    memberdetail_tw: '',
  })

  const [errors, setErrors] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [touched, setTouched] = useState({})

  // ─── Fetch Member ───────────────────────────────────────────────────────────

  useEffect(() => {
    fetchMember()
  }, [id])

  const fetchMember = async () => {
    try {
        const response = await adminApi.getMember(id)
        if (response.data?.success) {
            const data = response.data.data
            setForm({
                member_name: data.name || '',
                member_studentid: data.student_id || '',
                member_email: data.email || '',
                member_mobile: data.mobile || '',
                member_gender: data.gender || 'Male',
                member_dob: data.dob || '',
                member_bloodgroup: data.blood_group || 'A Positive',
                member_degree: data.degree || 'BSC',
                member_batch: data.batch || '',
                // ✅ Ensure member_type is set correctly
                member_type: data.membership_type_code !== undefined ? data.membership_type_code : 0,
                member_membershipstatus: data.membership_status_code !== undefined ? data.membership_status_code : -1,
                member_approved: data.is_approved ? 1 : 0,
                member_activestatus: data.is_active ? 1 : 0,
                member_blocked: data.is_blocked ? 1 : 0,
                member_expiredate: data.expiry_date || '',
                memberdetail_fathername: data.detail?.father_name || '',
                memberdetail_mothername: data.detail?.mother_name || '',
                memberdetail_emergencymobile: data.detail?.emergency_mobile || '',
                memberdetail_maritalstatus: data.detail?.marital_status || 'Single',
                memberdetail_profession: data.detail?.profession || 'Private Service',
                memberdetail_professionval1: data.detail?.profession_details?.detail_1 || '',
                memberdetail_professionval2: data.detail?.profession_details?.detail_2 || '',
                memberdetail_professionval3: data.detail?.profession_details?.detail_3 || '',
                memberdetail_fb: data.detail?.social_links?.facebook || '',
                memberdetail_ln: data.detail?.social_links?.linkedin || '',
                memberdetail_tw: data.detail?.social_links?.twitter || '',
            })
        }
    } catch (error) {
        console.error('Failed to load member:', error)
        toast.error('Failed to load member data')
    } finally {
        setFetching(false)
    }
}

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    setFieldErrors(prev => ({ ...prev, [name]: '' }))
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

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ─── Submit ──────────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validate before submit
    if (!validateForm()) {
      // Show first error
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
      const response = await adminApi.updateMember(id, form)

      if (response.data?.success) {
        await Swal.fire({
          title: 'Success!',
          text: 'Member updated successfully.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        navigate(`/admin/members/${id}`)
      }
    } catch (error) {
      console.error('Update error:', error)

      // Handle validation errors from backend
      if (error.response?.data?.errors) {
        const backendErrors = error.response.data.errors
        setFieldErrors(backendErrors)
        setErrors(backendErrors)

        // Show first backend error
        const firstError = Object.values(backendErrors).flat()[0]
        Swal.fire({
          title: 'Validation Error',
          text: firstError || 'Please check the form for errors.',
          icon: 'error',
          confirmButtonColor: '#b3261e',
        })
      } else {
        toast.error(error.response?.data?.message || 'Failed to update member')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async () => {
    const result = await Swal.fire({
      title: 'Cancel Edit',
      text: 'Are you sure you want to cancel? Any unsaved changes will be lost.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#b3261e',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, Cancel',
      cancelButtonText: 'Continue Editing',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      navigate(`/admin/members/${id}`)
    }
  }

  // ─── Loading State ────────────────────────────────────────────────────────

  if (fetching) {
    return (
      <div className="edit-loading">
        <style>{`
          .edit-loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 400px;
            color: var(--txt-muted);
          }
          .spinner {
            width: 40px;
            height: 40px;
            border: 3px solid var(--border);
            border-top-color: #b45f06;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
        <div className="spinner"></div>
        <p>Loading member data...</p>
      </div>
    )
  }

  return (
    <div className="member-edit-page">
      <style>{`
        .member-edit-page {
          padding: 24px;
          max-width: 1200px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
        }

        .member-edit-page,
        .member-edit-page *,
        .member-edit-page *::before,
        .member-edit-page *::after {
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

        .page-header-left .member-id {
          font-size: 14px;
          color: var(--txt-muted);
          font-weight: 400;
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

        .edit-form {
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

        .form-group input:disabled {
          background: var(--bg-hover);
          cursor: not-allowed;
          opacity: 0.7;
        }

        .form-group .field-hint {
          font-size: 11px;
          color: var(--txt-muted);
          margin-top: 2px;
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
          .member-edit-page {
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
          .member-edit-page {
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
        }

        @media (max-width: 375px) {
          .member-edit-page {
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
          <button className="btn btn-secondary" onClick={() => navigate(`/admin/members/${id}`)}>
            {Icons.back} Back
          </button>
          <h1>Edit Member</h1>
          <span className="member-id">ID: {id}</span>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-danger" onClick={handleCancel}>
            {Icons.cancel} Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {Icons.save} {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* ─── Edit Form ───────────────────────────────────────────────────────── */}

      <form onSubmit={handleSubmit} className="edit-form" noValidate>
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
                className={(errors.member_name || fieldErrors.member_name) ? 'error' : ''}
                placeholder="Enter full name"
                required
              />
              {(errors.member_name || fieldErrors.member_name) && (
                <span className="error-text">{errors.member_name || fieldErrors.member_name}</span>
              )}
            </div>
            <div className="form-group">
              <label>Student ID <span className="required">*</span></label>
              <input
                type="text"
                name="member_studentid"
                value={form.member_studentid}
                onChange={handleChange}
                onBlur={handleBlur}
                className={(errors.member_studentid || fieldErrors.member_studentid) ? 'error' : ''}
                placeholder="Enter student ID"
                required
              />
              {(errors.member_studentid || fieldErrors.member_studentid) && (
                <span className="error-text">{errors.member_studentid || fieldErrors.member_studentid}</span>
              )}
            </div>
            <div className="form-group">
              <label>Email <span className="required">*</span></label>
              <input
                type="email"
                name="member_email"
                value={form.member_email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={(errors.member_email || fieldErrors.member_email) ? 'error' : ''}
                placeholder="Enter email address"
                required
              />
              {(errors.member_email || fieldErrors.member_email) && (
                <span className="error-text">{errors.member_email || fieldErrors.member_email}</span>
              )}
            </div>
            <div className="form-group">
              <label>Mobile <span className="required">*</span></label>
              <input
                type="text"
                name="member_mobile"
                value={form.member_mobile}
                onChange={handleChange}
                onBlur={handleBlur}
                className={(errors.member_mobile || fieldErrors.member_mobile) ? 'error' : ''}
                placeholder="Enter mobile number"
                required
              />
              {(errors.member_mobile || fieldErrors.member_mobile) && (
                <span className="error-text">{errors.member_mobile || fieldErrors.member_mobile}</span>
              )}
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
              {(errors.member_dob || fieldErrors.member_dob) && (
                <span className="error-text">{errors.member_dob || fieldErrors.member_dob}</span>
              )}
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
              {(errors.member_degree || fieldErrors.member_degree) && (
                <span className="error-text">{errors.member_degree || fieldErrors.member_degree}</span>
              )}
            </div>
            <div className="form-group">
              <label>Batch <span className="required">*</span></label>
              <input
                type="text"
                name="member_batch"
                value={form.member_batch}
                onChange={handleChange}
                onBlur={handleBlur}
                className={(errors.member_batch || fieldErrors.member_batch) ? 'error' : ''}
                placeholder="Enter batch year"
                required
              />
              {(errors.member_batch || fieldErrors.member_batch) && (
                <span className="error-text">{errors.member_batch || fieldErrors.member_batch}</span>
              )}
            </div>
          </div>
        </div>

        {/* Membership & Status */}
        <div className="form-section">
          <div className="form-section-header">
            {Icons.membership}
            <h3>Membership & Status</h3>
          </div>
          <div className="form-grid">
            <div className="form-group">
                <label>Membership Type</label>
                <select 
                    name="member_type" 
                    value={String(form.member_type)} 
                    onChange={handleChange}
                    className={(errors.member_type || fieldErrors.member_type) ? 'error' : ''}
                >
                    <option value="0">Not Set</option>
                    <option value="99">Regular (Yearly)</option>
                    <option value="100">Lifetime</option>
                </select>
                {(errors.member_type || fieldErrors.member_type) && (
                    <span className="error-text">{errors.member_type || fieldErrors.member_type}</span>
                )}
            </div>
            <div className="form-group">
              <label>Membership Status</label>
              <select name="member_membershipstatus" value={form.member_membershipstatus} onChange={handleChange}>
                <option value="-1">Pending Payment</option>
                <option value="0">Expired</option>
                <option value="1">Active</option>
              </select>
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
            {Icons.save} {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default MemberEditPage