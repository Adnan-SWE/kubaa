// src/pages/admin/members/MemberDetailsPage.jsx

import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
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
  edit: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  delete: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  approve: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  block: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  ),
  unblock: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12h8" />
    </svg>
  ),
  mail: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 7l-10 7L2 7" />
    </svg>
  ),
  phone: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  location: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  facebook: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  ),
  linkedin: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  ),
  twitter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4l11.733 16h4.267l-11.733 -16zM4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
    </svg>
  ),
  download: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  // ─── NEW: external link icon for map ─────────────────────────────────────
  external: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
}

const MemberDetailsPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [member, setMember] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // ─── Fetch Member ───────────────────────────────────────────────────────────

  useEffect(() => {
    fetchMember()
  }, [id])

  const fetchMember = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await adminApi.getMember(id)
      if (response.data?.success) {
        setMember(response.data.data)
      } else {
        setError('Member not found')
      }
    } catch (error) {
      console.error('Failed to load member:', error)
      setError('Failed to load member details')
    } finally {
      setLoading(false)
    }
  }

  // ─── Action Handlers ──────────────────────────────────────────────────────

  const handleApprove = async () => {
    if (!member) return

    const result = await Swal.fire({
      title: 'Approve Member',
      html: `Are you sure you want to approve <strong>${member.name}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#1f8a4c',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, Approve',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      try {
        await adminApi.approveMember(member.id)
        await Swal.fire({
          title: 'Approved!',
          text: `${member.name} has been approved successfully.`,
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        fetchMember()
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to approve member. Please try again.',
          icon: 'error',
          confirmButtonColor: '#b3261e',
        })
      }
    }
  }

  const handleBlockToggle = async () => {
    if (!member) return

    const action = member.is_blocked ? 'unblock' : 'block'
    const actionLabel = member.is_blocked ? 'Unblock' : 'Block'
    const icon = member.is_blocked ? 'info' : 'warning'

    const result = await Swal.fire({
      title: `${actionLabel} Member`,
      html: `Are you sure you want to <strong>${actionLabel.toLowerCase()}</strong> <strong>${member.name}</strong>?`,
      icon: icon,
      showCancelButton: true,
      confirmButtonColor: member.is_blocked ? '#1f8a4c' : '#b3261e',
      cancelButtonColor: '#6c757d',
      confirmButtonText: `Yes, ${actionLabel}`,
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      try {
        if (member.is_blocked) {
          await adminApi.unblockMember(member.id)
        } else {
          await adminApi.blockMember(member.id)
        }
        await Swal.fire({
          title: `${actionLabel}ed!`,
          text: `${member.name} has been ${actionLabel.toLowerCase()}ed successfully.`,
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        fetchMember()
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: `Failed to ${actionLabel.toLowerCase()} member. Please try again.`,
          icon: 'error',
          confirmButtonColor: '#b3261e',
        })
      }
    }
  }

  const handleDelete = async () => {
    if (!member) return

    const result = await Swal.fire({
      title: 'Delete Member',
      html: `
        Are you sure you want to delete <strong>${member.name}</strong>?
        <br><br>
        <span style="color: #b3261e; font-size: 13px;">
          ⚠️ This action cannot be undone. All associated data will be removed.
        </span>
      `,
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: '#b3261e',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      try {
        await adminApi.deleteMember(member.id)
        await Swal.fire({
          title: 'Deleted!',
          text: `${member.name} has been deleted successfully.`,
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        navigate('/admin/members')
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete member. Please try again.',
          icon: 'error',
          confirmButtonColor: '#b3261e',
        })
      }
    }
  }

  // ─── Helper Functions ──────────────────────────────────────────────────────

  const getStatusBadge = () => {
    if (!member) return { label: 'Unknown', class: 'badge-secondary' }
    if (member.is_blocked) return { label: 'Blocked', class: 'badge-danger' }
    if (!member.is_approved) return { label: 'Pending', class: 'badge-warning' }
    if (!member.is_active) return { label: 'Inactive', class: 'badge-secondary' }
    if (member.membership_status_code === 0) return { label: 'Expired', class: 'badge-danger' }
    if (member.membership_status_code === -1) return { label: 'Pending Payment', class: 'badge-warning' }
    return { label: 'Active', class: 'badge-success' }
  }

  const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  }

  const formatDate = (date) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatDateTime = (date) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // ─── Loading State ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="member-details-loading">
        <style>{`
          .member-details-loading {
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
        <p>Loading member details...</p>
      </div>
    )
  }

  if (error || !member) {
    return (
      <div className="member-details-error">
        <style>{`
          .member-details-error {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 400px;
            text-align: center;
          }
          .error-icon {
            font-size: 48px;
            margin-bottom: 16px;
          }
          .error-title {
            font-size: 20px;
            font-weight: 700;
            color: var(--txt-primary);
            margin-bottom: 8px;
          }
          .error-message {
            color: var(--txt-muted);
            margin-bottom: 20px;
          }
        `}</style>
        <div className="error-icon">😕</div>
        <div className="error-title">Member Not Found</div>
        <div className="error-message">{error || 'The member you are looking for does not exist.'}</div>
        <button className="btn btn-primary" onClick={() => navigate('/admin/members')}>
          Back to Members
        </button>
      </div>
    )
  }

  const status = getStatusBadge()
  const initials = getInitials(member.name)

  return (
    <div className="member-details-page">
      <style>{`
        .member-details-page {
          padding: 24px;
          max-width: 1200px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
        }

        .member-details-page,
        .member-details-page *,
        .member-details-page *::before,
        .member-details-page *::after {
          box-sizing: border-box;
        }

        /* ─── Header ────────────────────────────────────────────────────────── */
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

        .page-header-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .btn {
          padding: 8px 16px;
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

        .btn-success {
          background: #1f8a4c;
          color: #fff;
        }
        .btn-success:hover {
          background: #176b3a;
        }

        .btn-danger {
          background: #b3261e;
          color: #fff;
        }
        .btn-danger:hover {
          background: #8a1d17;
        }

        .btn-warning {
          background: #f59e0b;
          color: #fff;
        }
        .btn-warning:hover {
          background: #d97706;
        }

        .btn-outline {
          background: transparent;
          color: #b45f06;
          border: 1.5px solid #b45f06;
        }
        .btn-outline:hover {
          background: rgba(180, 95, 6, 0.08);
        }

        /* ─── Profile Card ──────────────────────────────────────────────────── */
        .profile-card {
          background: var(--bg-card);
          border-radius: 16px;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-card);
          overflow: hidden;
          margin-bottom: 24px;
        }

        .profile-header {
          padding: 32px;
          background: var(--bg-page);
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
        }

        .profile-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          font-weight: 700;
          color: #fff;
          flex-shrink: 0;
          background: #b45f06;
        }

        .profile-avatar img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
        }

        .profile-info {
          flex: 1;
        }

        .profile-name {
          font-size: 24px;
          font-weight: 800;
          color: var(--txt-primary);
          margin: 0 0 4px;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .profile-id {
          font-size: 14px;
          color: var(--txt-muted);
          font-weight: 400;
        }

        .profile-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          margin-top: 4px;
        }

        .profile-meta-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: var(--txt-secondary);
        }

        .profile-meta-item svg {
          color: var(--txt-muted);
        }

        .profile-meta-item a {
          color: #b45f06;
          text-decoration: none;
        }
        .profile-meta-item a:hover {
          text-decoration: underline;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 12px;
          border-radius: 100px;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
        }

        .badge-success { background: var(--badge-green-bg); color: var(--badge-green-c); }
        .badge-warning { background: var(--badge-orange-bg); color: var(--badge-orange-c); }
        .badge-danger { background: color-mix(in srgb, var(--danger) 12%, transparent); color: var(--danger); }
        .badge-secondary { background: var(--badge-gray-bg); color: var(--badge-gray-c); }
        .badge-info { background: var(--badge-blue-bg); color: var(--badge-blue-c); }

        /* ─── Details Grid ──────────────────────────────────────────────────── */
        .details-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          padding: 24px;
        }

        .detail-section {
          background: var(--bg-page);
          border-radius: 12px;
          padding: 20px;
        }

        .detail-section h3 {
          font-size: 13px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #b45f06;
          margin: 0 0 16px;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--border);
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          padding: 6px 0;
          font-size: 13px;
          border-bottom: 1px solid var(--border);
        }

        .detail-row:last-child {
          border-bottom: none;
        }

        .detail-row .label {
          color: var(--txt-muted);
        }

        .detail-row .value {
          color: var(--txt-primary);
          font-weight: 500;
          text-align: right;
          max-width: 60%;
          word-break: break-word;
        }

        .detail-row .value a {
          color: #b45f06;
          text-decoration: none;
        }
        .detail-row .value a:hover {
          text-decoration: underline;
        }

        .social-links {
          display: flex;
          gap: 8px;
        }

        .social-link {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          text-decoration: none;
          background: color-mix(in srgb, #b45f06 8%, var(--bg-card));
          color: #b45f06;
          transition: all 0.2s;
        }

        .social-link:hover {
          background: color-mix(in srgb, #b45f06 16%, var(--bg-card));
        }

        .social-link svg {
          width: 14px;
          height: 14px;
        }

        /* ─── Responsive ────────────────────────────────────────────────────── */
        @media (max-width: 992px) {
          .details-grid {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 768px) {
          .member-details-page {
            padding: 16px;
          }

          .profile-header {
            padding: 24px;
            flex-direction: column;
            text-align: center;
          }

          .profile-meta {
            justify-content: center;
          }

          .profile-name {
            justify-content: center;
          }

          .page-header {
            flex-direction: column;
            align-items: stretch;
          }

          .page-header-actions {
            justify-content: center;
          }

          .details-grid {
            grid-template-columns: 1fr;
            padding: 16px;
            gap: 14px;
          }

          .page-header-left {
            justify-content: center;
          }
        }

        @media (max-width: 480px) {
          .member-details-page {
            padding: 12px;
          }

          .page-header-left h1 {
            font-size: 20px;
          }

          .page-header-actions {
            flex-direction: column;
            width: 100%;
          }

          .page-header-actions .btn {
            justify-content: center;
            width: 100%;
          }

          .profile-header {
            padding: 20px 16px;
            gap: 16px;
          }

          .profile-avatar {
            width: 64px;
            height: 64px;
            font-size: 26px;
          }

          .profile-name {
            font-size: 20px;
            flex-direction: column;
            gap: 6px;
          }

          .profile-meta {
            flex-direction: column;
            align-items: center;
            gap: 8px;
          }

          .detail-section {
            padding: 16px;
          }

          /* Below 480px, side-by-side label:value gets cramped — stack instead */
          .detail-row {
            flex-direction: column;
            gap: 2px;
            align-items: flex-start;
          }

          .detail-row .value {
            text-align: left;
            max-width: 100%;
          }

          .social-links,
          .social-link {
            flex-wrap: wrap;
          }
        }

        @media (max-width: 375px) {
          .member-details-page {
            padding: 10px;
          }

          .profile-header {
            padding: 16px 12px;
          }

          .page-header-left h1 {
            font-size: 18px;
          }

          .detail-section h3 {
            font-size: 12px;
          }
        }
      `}</style>

      {/* ─── Page Header ────────────────────────────────────────────────────── */}

      <div className="page-header">
        <div className="page-header-left">
          <button className="btn btn-secondary" onClick={() => navigate('/admin/members')}>
            {Icons.back} Back
          </button>
          <h1>Member Details</h1>
        </div>
        <div className="page-header-actions">
          {!member.is_approved && (
            <button className="btn btn-success" onClick={handleApprove}>
              {Icons.approve} Approve
            </button>
          )}
          <button
            className={`btn ${member.is_blocked ? 'btn-success' : 'btn-warning'}`}
            onClick={handleBlockToggle}
          >
            {member.is_blocked ? Icons.unblock : Icons.block}
            {member.is_blocked ? 'Unblock' : 'Block'}
          </button>
          <button className="btn btn-primary" onClick={() => navigate(`/admin/members/${member.id}/edit`)}>
            {Icons.edit} Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            {Icons.delete} Delete
          </button>
        </div>
      </div>

      {/* ─── Profile Card ───────────────────────────────────────────────────── */}

      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar" style={{ background: `hsl(${member.id * 37 % 360}, 70%, 50%)` }}>
            {member.profile_pic ? (
              <img src={member.profile_pic} alt={member.name} />
            ) : (
              initials
            )}
          </div>
          <div className="profile-info">
            <div className="profile-name">
              {member.name}
              <span className={`badge ${status.class}`}>{status.label}</span>
              <span className="profile-id">ID: {member.student_id}</span>
            </div>
            <div className="profile-meta">
              <span className="profile-meta-item">
                {Icons.mail}
                <a href={`mailto:${member.email}`}>{member.email}</a>
              </span>
              {member.mobile && (
                <span className="profile-meta-item">
                  {Icons.phone}
                  <a href={`tel:${member.mobile}`}>{member.mobile}</a>
                </span>
              )}
              <span className="profile-meta-item">
                {Icons.calendar}
                Registered: {formatDateTime(member.registration_date)}
              </span>
              {member.last_login && member.last_login !== 'Never' && (
                <span className="profile-meta-item">
                  Last Login: {formatDateTime(member.last_login)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ─── Details Grid ──────────────────────────────────────────────────── */}

        <div className="details-grid">
          {/* Personal Information */}
          <div className="detail-section">
            <h3>Personal Information</h3>
            <div className="detail-row">
              <span className="label">Full Name</span>
              <span className="value">{member.name}</span>
            </div>
            <div className="detail-row">
              <span className="label">Student ID</span>
              <span className="value">{member.student_id}</span>
            </div>
            <div className="detail-row">
              <span className="label">Email</span>
              <span className="value"><a href={`mailto:${member.email}`}>{member.email}</a></span>
            </div>
            <div className="detail-row">
              <span className="label">Mobile</span>
              <span className="value"><a href={`tel:${member.mobile}`}>{member.mobile}</a></span>
            </div>
            <div className="detail-row">
              <span className="label">Gender</span>
              <span className="value">{member.gender || 'N/A'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Date of Birth</span>
              <span className="value">{member.dob ? formatDate(member.dob) : 'N/A'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Blood Group</span>
              <span className="value">{member.blood_group || 'N/A'}</span>
            </div>
          </div>

          {/* Academic Information */}
          <div className="detail-section">
            <h3>Academic Information</h3>
            <div className="detail-row">
              <span className="label">Degree</span>
              <span className="value">{member.degree || 'N/A'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Batch</span>
              <span className="value">{member.batch || 'N/A'}</span>
            </div>
            {member.detail && (
              <>
                <div className="detail-row">
                  <span className="label">Highest Degree</span>
                  <span className="value">{member.detail.highest_degree || 'N/A'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Profession</span>
                  <span className="value">{member.detail.profession || 'N/A'}</span>
                </div>
                {member.detail.profession_details && (
                  <>
                    {member.detail.profession_details.detail_1 && (
                      <div className="detail-row">
                        <span className="label">Designation / Research</span>
                        <span className="value">{member.detail.profession_details.detail_1}</span>
                      </div>
                    )}
                    {member.detail.profession_details.detail_2 && (
                      <div className="detail-row">
                        <span className="label">Sector / Institute</span>
                        <span className="value">{member.detail.profession_details.detail_2}</span>
                      </div>
                    )}
                    {member.detail.profession_details.detail_3 && (
                      <div className="detail-row">
                        <span className="label">Organization / Country</span>
                        <span className="value">{member.detail.profession_details.detail_3}</span>
                      </div>
                    )}
                  </>
                )}

                {/* ===== NEW: MS Completed & PhD Completed ===== */}
                <div className="detail-row">
                  <span className="label">MS Completed</span>
                  <span className="value">
                    {member.detail.ms_completed !== null && member.detail.ms_completed !== undefined
                      ? member.detail.ms_completed ? '✅ Yes' : '❌ No'
                      : 'N/A'}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="label">PhD Completed</span>
                  <span className="value">
                    {member.detail.phd_completed !== null && member.detail.phd_completed !== undefined
                      ? member.detail.phd_completed ? '✅ Yes' : '❌ No'
                      : 'N/A'}
                  </span>
                </div>

                {/* ===== NEW: Location fields ===== */}
                <div className="detail-row">
                  <span className="label">Current City</span>
                  <span className="value">{member.detail.current_city || 'N/A'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Current Country</span>
                  <span className="value">{member.detail.current_country || 'N/A'}</span>
                </div>
                {/* Google Map link if both coordinates exist */}
                {member.detail.latitude && member.detail.longitude && (
                  <div className="detail-row">
                    <span className="label">Google Map</span>
                    <span className="value">
                    <a
                        href={`https://www.google.com/maps?q=${member.detail.latitude},${member.detail.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline"
                        style={{ fontSize: '12px', padding: '4px 12px' }}
                      >
                        {Icons.external} View on Map
                      </a>
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Membership & Status */}
          <div className="detail-section">
            <h3>Membership & Status</h3>
            <div className="detail-row">
              <span className="label">Membership Status</span>
              <span className="value">{member.membership_status || 'N/A'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Membership Type</span>
              <span className="value">{member.membership_type || 'N/A'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Expiry Date</span>
              <span className="value">{member.expiry_date ? formatDate(member.expiry_date) : 'N/A'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Registration Paid</span>
              <span className="value">{member.registration_paid ? '✅ Yes' : '❌ No'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Payment Complete</span>
              <span className="value">{member.payment_complete ? '✅ Yes' : '❌ No'}</span>
            </div>
            <div className="detail-row">
                <span className="label">Account Status</span>
                <span className="value">
                    {member.is_blocked ? '🚫 Blocked' : 
                    member.is_active ? (
                        member.activestatus === 2 ? '⭐ Special (Discount)' : '✅ Active'
                    ) : '❌ Inactive'}
                </span>
            </div>
            <div className="detail-row">
              <span className="label">Approved</span>
              <span className="value">{member.is_approved ? '✅ Yes' : '⏳ Pending'}</span>
            </div>
          </div>

          {/* Family Information */}
          {member.detail && (
            <div className="detail-section">
              <h3>Family Information</h3>
              <div className="detail-row">
                <span className="label">Father's Name</span>
                <span className="value">{member.detail.father_name || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Mother's Name</span>
                <span className="value">{member.detail.mother_name || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Emergency Mobile</span>
                <span className="value">{member.detail.emergency_mobile || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Marital Status</span>
                <span className="value">{member.detail.marital_status || 'N/A'}</span>
              </div>
            </div>
          )}

          {/* Social Media */}
          {member.detail && member.detail.social_links && (
            <div className="detail-section">
              <h3>Social Media</h3>
              <div className="detail-row">
                <span className="label">Facebook</span>
                <span className="value">
                  {member.detail.social_links.facebook ? (
                    <a href={member.detail.social_links.facebook} target="_blank" rel="noopener noreferrer">
                      <span className="social-link">
                        {Icons.facebook} Facebook
                      </span>
                    </a>
                  ) : 'N/A'}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">LinkedIn</span>
                <span className="value">
                  {member.detail.social_links.linkedin ? (
                    <a href={member.detail.social_links.linkedin} target="_blank" rel="noopener noreferrer">
                      <span className="social-link">
                        {Icons.linkedin} LinkedIn
                      </span>
                    </a>
                  ) : 'N/A'}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Twitter</span>
                <span className="value">
                  {member.detail.social_links.twitter ? (
                    <a href={member.detail.social_links.twitter} target="_blank" rel="noopener noreferrer">
                      <span className="social-link">
                        {Icons.twitter} Twitter
                      </span>
                    </a>
                  ) : 'N/A'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default MemberDetailsPage