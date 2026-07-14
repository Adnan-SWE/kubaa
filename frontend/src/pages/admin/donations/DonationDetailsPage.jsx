// src/pages/admin/donations/DonationDetailsPage.jsx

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
  transaction: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
}

const DonationDetailsPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [donation, setDonation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [newStatus, setNewStatus] = useState('')

  // ─── Fetch Donation ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchDonation()
  }, [id])

  const fetchDonation = async () => {
    setLoading(true)
    try {
      const response = await adminApi.getDonation(id)
      if (response.data?.success) {
        setDonation(response.data.data)
        setNewStatus(String(response.data.data.status_code))
      }
    } catch (error) {
      console.error('Failed to load donation:', error)
      toast.error('Failed to load donation details')
    } finally {
      setLoading(false)
    }
  }

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleUpdateStatus = async () => {
    if (!donation) return

    setUpdatingStatus(true)
    try {
      await adminApi.updateDonationStatus(donation.id, {
        status: parseInt(newStatus),
      })

      await Swal.fire({
        title: 'Success!',
        text: 'Donation status updated successfully.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      })

      setShowStatusModal(false)
      fetchDonation()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update donation status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleDelete = async () => {
    if (!donation) return

    const result = await Swal.fire({
      title: 'Delete Donation',
      html: `
        Are you sure you want to delete this donation from <strong>${donation.name}</strong>?
        <br><br>
        <span style="color: #b3261e; font-size: 13px;">
          ⚠️ This action cannot be undone.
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
        await adminApi.deleteDonation(donation.id)
        await Swal.fire({
          title: 'Deleted!',
          text: 'Donation deleted successfully.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        navigate('/admin/donations')
      } catch (error) {
        toast.error('Failed to delete donation')
      }
    }
  }

  const getStatusBadge = (statusCode) => {
    const statuses = {
      0: { label: 'Processing', class: 'badge-warning' },
      1: { label: 'Completed', class: 'badge-success' },
      2: { label: 'Failed', class: 'badge-danger' },
      3: { label: 'Cancelled', class: 'badge-secondary' },
    }
    return statuses[statusCode] || { label: 'Unknown', class: 'badge-secondary' }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount || 0)
  }

  const formatDate = (date) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  // ─── Loading State ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="donation-details-loading">
        <style>{`
          .donation-details-loading {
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
        <p>Loading donation details...</p>
      </div>
    )
  }

  if (!donation) {
    return (
      <div className="donation-details-error" style={{ textAlign: 'center', padding: '60px' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>😕</div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt-primary)' }}>Donation Not Found</h2>
        <p style={{ color: 'var(--txt-muted)' }}>The donation you are looking for does not exist.</p>
        <button className="btn btn-primary" onClick={() => navigate('/admin/donations')}>
          Back to Donations
        </button>
      </div>
    )
  }

  const status = getStatusBadge(donation.status_code)

  return (
    <div className="donation-details-page">
      <style>{`
        .donation-details-page {
          padding: 24px;
          max-width: 1200px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
          box-sizing: border-box;
          overflow-x: hidden;
          width: 100%;
        }

        .donation-details-page *,
        .donation-details-page *::before,
        .donation-details-page *::after {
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
          flex-wrap: wrap;
        }

        .page-header-left h1 {
          font-size: 24px;
          font-weight: 800;
          color: var(--txt-primary);
          margin: 0;
          word-break: break-word;
        }

        .page-header-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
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

        .details-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .detail-card {
          background: var(--bg-card);
          border-radius: 12px;
          padding: 20px 24px;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-card);
        }

        .detail-card h3 {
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
          align-items: flex-start;
          gap: 12px;
          padding: 6px 0;
          font-size: 13px;
          border-bottom: 1px solid var(--border);
          flex-wrap: wrap;
        }

        .detail-row:last-child {
          border-bottom: none;
        }

        .detail-row .label {
          color: var(--txt-muted);
          flex-shrink: 0;
        }

        .detail-row .value {
          color: var(--txt-primary);
          font-weight: 500;
          text-align: right;
          word-break: break-word;
          overflow-wrap: anywhere;
          min-width: 0;
          max-width: 65%;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 12px;
          border-radius: 100px;
          font-size: 12px;
          font-weight: 600;
        }

        .badge-success { background: var(--badge-green-bg); color: var(--badge-green-c); }
        .badge-warning { background: var(--badge-orange-bg); color: var(--badge-orange-c); }
        .badge-danger { background: color-mix(in srgb, var(--danger) 12%, transparent); color: var(--danger); }
        .badge-secondary { background: var(--badge-gray-bg); color: var(--badge-gray-c); }
        .badge-info { background: var(--badge-blue-bg); color: var(--badge-blue-c); }

        .status-badge-large {
          font-size: 14px;
          padding: 6px 16px;
        }

        .full-width {
          grid-column: 1 / -1;
        }

        .amount-large {
          font-size: 28px;
          font-weight: 800;
          color: #b45f06;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .modal-content {
          background: var(--bg-card);
          border-radius: 16px;
          padding: 32px;
          max-width: 480px;
          width: 90%;
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .modal-content h3 {
          font-size: 20px;
          font-weight: 700;
          color: var(--txt-primary);
          margin: 0 0 8px;
        }

        .modal-content p {
          color: var(--txt-secondary);
          font-size: 14px;
          line-height: 1.6;
        }

        .modal-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          margin-top: 20px;
        }

        .modal-actions button {
          padding: 10px 24px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: 'Ubuntu Sans', sans-serif;
          transition: all 0.2s;
        }

        .modal-actions .btn-cancel {
          background: var(--bg-hover);
          color: var(--txt-secondary);
        }

        .modal-actions .btn-confirm {
          background: var(--success);
          color: #fff;
        }

        .modal-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 16px;
        }

        .modal-field label {
          font-size: 13px;
          font-weight: 600;
          color: var(--txt-primary);
        }

        .modal-field select {
          width: 100%;
          padding: 8px 12px;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 14px;
          font-family: 'Ubuntu Sans', sans-serif;
          transition: all 0.2s;
          background: var(--bg-input);
          color: var(--txt-primary);
        }

        .modal-field select:focus {
          outline: none;
          border-color: #b45f06;
          box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
        }

        @media (max-width: 1024px) {
          .details-grid { grid-template-columns: 1fr; }
          .full-width { grid-column: 1; }
        }

        @media (max-width: 768px) {
          .donation-details-page { padding: 16px; }
          .page-header { flex-direction: column; align-items: stretch; }
          .page-header-left h1 { font-size: 20px; }
          .page-header-actions { width: 100%; }
          .page-header-actions .btn { flex: 1 1 auto; justify-content: center; }
          .amount-large { font-size: 22px; }
          .modal-content { padding: 20px; width: 92%; max-height: 85vh; overflow-y: auto; }
          .modal-actions { flex-direction: column-reverse; }
          .modal-actions button { width: 100%; }
        }

        @media (max-width: 480px) {
          .detail-row { flex-direction: column; align-items: flex-start; gap: 4px; }
          .detail-row .value { text-align: left; max-width: 100%; }
          .detail-card { padding: 16px; }
          .modal-content { padding: 16px; }
        }

        @media (max-width: 360px) {
          .donation-details-page { padding: 12px; }
        }
      `}</style>

      {/* ─── Page Header ────────────────────────────────────────────────────── */}

      <div className="page-header">
        <div className="page-header-left">
          <button className="btn btn-secondary" onClick={() => navigate('/admin/donations')}>
            {Icons.back} Back
          </button>
          <h1>Donation Details</h1>
          <span className="badge status-badge-large" style={{ fontWeight: 700 }}>
            #{donation.id}
          </span>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={() => setShowStatusModal(true)}>
            {Icons.edit} Update Status
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            {Icons.delete} Delete
          </button>
        </div>
      </div>

      {/* ─── Details Grid ────────────────────────────────────────────────────── */}

      <div className="details-grid">
        {/* Donation Information */}
        <div className="detail-card">
          <h3>Donation Information</h3>
          <div className="detail-row">
            <span className="label">Donation ID</span>
            <span className="value">#{donation.id}</span>
          </div>
          <div className="detail-row">
            <span className="label">Transaction ID</span>
            <span className="value">{donation.transaction_id || 'N/A'}</span>
          </div>
          <div className="detail-row">
            <span className="label">Amount</span>
            <span className="value amount-large">{formatCurrency(donation.amount)}</span>
          </div>
          <div className="detail-row">
            <span className="label">Date</span>
            <span className="value">{formatDate(donation.date)}</span>
          </div>
          <div className="detail-row">
            <span className="label">Status</span>
            <span className="value">
              <span className={`badge ${status.class}`}>
                {status.label}
              </span>
            </span>
          </div>
        </div>

        {/* Donor Information */}
        <div className="detail-card">
          <h3>Donor Information</h3>
          <div className="detail-row">
            <span className="label">Name</span>
            <span className="value">{donation.name}</span>
          </div>
          <div className="detail-row">
            <span className="label">Email</span>
            <span className="value">
              {donation.email ? (
                <a href={`mailto:${donation.email}`} style={{ color: '#b45f06', textDecoration: 'none' }}>
                  {donation.email}
                </a>
              ) : 'N/A'}
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Phone</span>
            <span className="value">
              {donation.phone ? (
                <a href={`tel:${donation.phone}`} style={{ color: '#b45f06', textDecoration: 'none' }}>
                  {donation.phone}
                </a>
              ) : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* ─── Status Update Modal ────────────────────────────────────────────── */}

      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Update Donation Status</h3>
            <p>
              Update status for donation <strong>#{donation.id}</strong> from{' '}
              <strong>{donation.name}</strong>
            </p>

            <div className="modal-field">
              <label>Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                <option value="0">⏳ Processing</option>
                <option value="1">✅ Completed</option>
                <option value="2">❌ Failed</option>
                <option value="3">🚫 Cancelled</option>
              </select>
            </div>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowStatusModal(false)}>
                Cancel
              </button>
              <button className="btn-confirm" onClick={handleUpdateStatus} disabled={updatingStatus}>
                {updatingStatus ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DonationDetailsPage