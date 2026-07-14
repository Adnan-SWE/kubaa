// src/pages/admin/payments/PaymentDetailsPage.jsx

import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'
import './PaymentDetailsPage.css'

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  back: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
}

const PaymentDetailsPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [statusNote, setStatusNote] = useState('')
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [newStatus, setNewStatus] = useState('')

  // ─── Fetch Payment (unchanged logic) ───────────────────────────────────────

  useEffect(() => {
    fetchPayment()
  }, [id])

  const fetchPayment = async () => {
    setLoading(true)
    try {
      const response = await adminApi.getPayment(id)
      if (response.data?.success) {
        setPayment(response.data.data)
        setNewStatus(response.data.data.status_code)
      }
    } catch (error) {
      console.error('Failed to load payment:', error)
      toast.error('Failed to load payment details')
    } finally {
      setLoading(false)
    }
  }

  // ─── Handlers (unchanged logic) ─────────────────────────────────────────────

  const handleUpdateStatus = async () => {
    if (!payment) return

    setUpdatingStatus(true)
    try {
      await adminApi.updatePaymentStatus(payment.id, {
        status: newStatus,
        note: statusNote,
      })

      await Swal.fire({
        title: 'Success!',
        text: 'Payment status updated successfully.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      })

      setShowStatusModal(false)
      setStatusNote('')
      fetchPayment()
    } catch (error) {
      toast.error('Failed to update payment status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const getStatusBadge = (statusCode) => {
    const statuses = {
      0: { label: 'Pending', class: 'pdp-badge--warning' },
      1: { label: 'Processing', class: 'pdp-badge--info' },
      2: { label: 'Completed', class: 'pdp-badge--success' },
      3: { label: 'Failed', class: 'pdp-badge--danger' },
      4: { label: 'Cancelled', class: 'pdp-badge--secondary' },
    }
    return statuses[statusCode] || { label: 'Unknown', class: 'pdp-badge--secondary' }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount)
  }

  // ─── Loading State ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="payment-details-loading">
        <div className="spinner"></div>
        <p>Loading payment details...</p>
      </div>
    )
  }

  if (!payment) {
    return (
      <div className="payment-details-error">
        <div className="pdp-error-icon">😕</div>
        <h2>Payment Not Found</h2>
        <p>The payment you are looking for does not exist.</p>
        <button className="pdp-btn pdp-btn-primary" onClick={() => navigate('/admin/payments')}>
          Back to Payments
        </button>
      </div>
    )
  }

  const status = getStatusBadge(payment.status_code)

  return (
    <div className="payment-details-page">

      {/* ─── Page Header ────────────────────────────────────────────────────── */}

      <div className="pdp-header">
        <div className="pdp-header-left">
          <button className="pdp-btn pdp-btn-secondary" onClick={() => navigate('/admin/payments')}>
            {Icons.back} Back
          </button>
          <h1>Payment Details</h1>
          <span className="pdp-badge pdp-status-badge-large">
            #{payment.id}
          </span>
        </div>
        <div className="pdp-header-actions">
          <button className="pdp-btn pdp-btn-primary" onClick={() => setShowStatusModal(true)}>
            {Icons.edit} Update Status
          </button>
        </div>
      </div>

      {/* ─── Details Grid ────────────────────────────────────────────────────── */}

      <div className="pdp-details-grid">
        {/* Payment Information */}
        <div className="pdp-detail-card">
          <h3>Payment Information</h3>
          <div className="pdp-detail-row">
            <span className="pdp-label">Payment ID</span>
            <span className="pdp-value">#{payment.id}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Transaction Code</span>
            <span className="pdp-value">{payment.code}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Amount</span>
            <span className="pdp-value pdp-amount-large">{formatCurrency(payment.paid_amount)}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Bill Amount</span>
            <span className="pdp-value">{formatCurrency(payment.bill_amount)}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Amount Received</span>
            <span className="pdp-value">{formatCurrency(payment.amount_received)}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Date</span>
            <span className="pdp-value">{payment.date}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Status</span>
            <span className="pdp-value">
              <span className={`pdp-badge ${status.class}`}>
                {status.label}
              </span>
            </span>
          </div>
        </div>

        {/* Member Information */}
        <div className="pdp-detail-card">
          <h3>Member Information</h3>
          <div className="pdp-detail-row">
            <span className="pdp-label">Name</span>
            <span className="pdp-value">{payment.member_name}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Student ID</span>
            <span className="pdp-value">{payment.student_id}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Email</span>
            <span className="pdp-value">{payment.email}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Mobile</span>
            <span className="pdp-value">{payment.mobile}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Batch</span>
            <span className="pdp-value">{payment.member_detail?.batch || 'N/A'}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Degree</span>
            <span className="pdp-value">{payment.member_detail?.degree || 'N/A'}</span>
          </div>
        </div>

        {/* Payment Details */}
        <div className="pdp-detail-card">
          <h3>Payment Details</h3>
          <div className="pdp-detail-row">
            <span className="pdp-label">Type</span>
            <span className="pdp-value">{payment.type}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Method</span>
            <span className="pdp-value">{payment.method}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Membership Type</span>
            <span className="pdp-value">{payment.membership_type}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Year</span>
            <span className="pdp-value">{payment.year}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">System Message</span>
            <span className="pdp-value">{payment.system_message || 'N/A'}</span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">Admin Note</span>
            <span className="pdp-value">{payment.admin_note || 'N/A'}</span>
          </div>
        </div>

        {/* SSL Transaction Details */}
        <div className="pdp-detail-card">
          <h3>SSL Transaction</h3>
          <div className="pdp-detail-row">
            <span className="pdp-label">SSL Key</span>
            <span className="pdp-value pdp-value--mono">
              {payment.ssl_key || 'N/A'}
            </span>
          </div>
          <div className="pdp-detail-row">
            <span className="pdp-label">SSL Response</span>
            <span className="pdp-value pdp-value--mono">
              {payment.ssl_response ? '✅ Received' : 'N/A'}
            </span>
          </div>
          {payment.ssl_transaction && (
            <>
              <div className="pdp-detail-row">
                <span className="pdp-label">Bank Transaction ID</span>
                <span className="pdp-value">{payment.ssl_transaction.kubaassltr_bank_tran_id || 'N/A'}</span>
              </div>
              <div className="pdp-detail-row">
                <span className="pdp-label">SSL Status</span>
                <span className="pdp-value">{payment.ssl_transaction.kubaassltr_status || 'N/A'}</span>
              </div>
              <div className="pdp-detail-row">
                <span className="pdp-label">Risk Level</span>
                <span className="pdp-value">{payment.ssl_transaction.kubaassltr_risk_level || 'N/A'}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── Status Update Modal ────────────────────────────────────────────── */}

      {showStatusModal && (
        <div className="pdp-modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="pdp-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Update Payment Status</h3>
            <p>
              Update status for payment <strong>#{payment.id}</strong> of{' '}
              <strong>{payment.member_name}</strong>
            </p>

            <div className="pdp-modal-field">
              <label>Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(parseInt(e.target.value))}
              >
                <option value="0">⏳ Pending</option>
                <option value="1">🔄 Processing</option>
                <option value="2">✅ Completed</option>
                <option value="3">❌ Failed</option>
                <option value="4">🚫 Cancelled</option>
              </select>
            </div>

            <div className="pdp-modal-field">
              <label>Note (Optional)</label>
              <textarea
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Add a note about this status change..."
              />
            </div>

            <div className="pdp-modal-actions">
              <button className="pdp-btn-cancel" onClick={() => setShowStatusModal(false)}>
                Cancel
              </button>
              <button className="pdp-btn-confirm" onClick={handleUpdateStatus} disabled={updatingStatus}>
                {updatingStatus ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PaymentDetailsPage