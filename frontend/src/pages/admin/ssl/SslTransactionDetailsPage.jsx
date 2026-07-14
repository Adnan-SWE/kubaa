// src/pages/admin/ssl/SslTransactionDetailsPage.jsx

import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { adminApi } from '../../../api/adminApi'

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  back: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  ),
  copy: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
}

const SslTransactionDetailsPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [transaction, setTransaction] = useState(null)
  const [loading, setLoading] = useState(true)

  // ─── Fetch Transaction ──────────────────────────────────────────────────────

  useEffect(() => {
    fetchTransaction()
  }, [id])

  const fetchTransaction = async () => {
    setLoading(true)
    try {
      const response = await adminApi.getSslTransaction(id)
      if (response.data?.success) {
        setTransaction(response.data.data)
      }
    } catch (error) {
      console.error('Failed to load SSL transaction:', error)
      toast.error('Failed to load SSL transaction details')
    } finally {
      setLoading(false)
    }
  }

  // ─── Helper Functions ──────────────────────────────────────────────────────

  const getRiskBadge = (level) => {
    const levels = {
      0: { label: 'Safe', class: 'badge-success' },
      1: { label: 'Low', class: 'badge-info' },
      2: { label: 'Medium', class: 'badge-warning' },
      3: { label: 'High', class: 'badge-danger' },
    }
    return levels[level] || { label: 'Unknown', class: 'badge-secondary' }
  }

  const getStatusBadge = (status) => {
    const statuses = {
      'VALID': { label: 'Valid', class: 'badge-success' },
      'COMPLETED': { label: 'Completed', class: 'badge-success' },
      'PENDING': { label: 'Pending', class: 'badge-warning' },
      'FAILED': { label: 'Failed', class: 'badge-danger' },
      'CANCELLED': { label: 'Cancelled', class: 'badge-secondary' },
    }
    return statuses[status] || { label: status || 'Unknown', class: 'badge-secondary' }
  }

  const getPaymentStatusBadge = (statusCode) => {
    const statuses = {
      0: { label: 'Pending', class: 'badge-warning' },
      1: { label: 'Processing', class: 'badge-info' },
      2: { label: 'Completed', class: 'badge-success' },
      3: { label: 'Failed', class: 'badge-danger' },
      4: { label: 'Cancelled', class: 'badge-secondary' },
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
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const copyToClipboard = (text) => {
    if (!text) return
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Copied to clipboard!')
    }).catch(() => {
      toast.error('Failed to copy')
    })
  }

  // ─── Loading State ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="details-loading">
        <style>{`
          .details-loading {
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
        <p>Loading SSL transaction details...</p>
      </div>
    )
  }

  if (!transaction) {
    return (
      <div className="details-error" style={{ textAlign: 'center', padding: '60px' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt-primary)' }}>SSL Transaction Not Found</h2>
        <p style={{ color: 'var(--txt-muted)' }}>The SSL transaction you are looking for does not exist.</p>
        <button className="btn btn-primary" onClick={() => navigate('/admin/ssl/transactions')}>
          Back to SSL Transactions
        </button>
      </div>
    )
  }

  const status = getStatusBadge(transaction.status)
  const risk = getRiskBadge(transaction.risk_level)
  const paymentStatus = getPaymentStatusBadge(transaction.payment_status_code)

  return (
    <div className="ssl-details-page">
      <style>{`
        .ssl-details-page {
          padding: 24px;
          max-width: 1200px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
          box-sizing: border-box;
          overflow-x: hidden;
          width: 100%;
        }

        .ssl-details-page *,
        .ssl-details-page *::before,
        .ssl-details-page *::after {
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
          word-break: break-word;
          max-width: 60%;
        }

        .detail-row .value .copy-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          vertical-align: middle;
          background: none;
          border: none;
          cursor: pointer;
          color: var(--txt-muted);
          padding: 6px;
          margin-left: 4px;
          transition: color 0.2s;
        }

        .detail-row .value .copy-btn:hover {
          color: #b45f06;
        }

        .json-view {
          background: var(--bg-page);
          border-radius: 8px;
          padding: 12px;
          margin-top: 12px;
          max-height: 300px;
          overflow: auto;
          font-size: 12px;
          font-family: 'Courier New', monospace;
          white-space: pre-wrap;
          word-break: break-word;
          border: 1px solid var(--border);
          color: var(--txt-primary);
        }

        .full-width {
          grid-column: 1 / -1;
        }

        @media (max-width: 1024px) {
          .details-grid { grid-template-columns: 1fr; }
          .full-width { grid-column: 1; }
        }

        @media (max-width: 768px) {
          .ssl-details-page { padding: 16px; }
          .page-header { flex-direction: column; align-items: stretch; }
          .page-header-left h1 { font-size: 20px; }
          .detail-row { flex-direction: column; align-items: flex-start; gap: 4px; }
          .detail-row .value { text-align: left; max-width: 100%; }
          .detail-card { padding: 16px 18px; }
          .json-view { font-size: 11px; padding: 10px; max-height: 240px; }
        }

        @media (max-width: 360px) {
          .ssl-details-page { padding: 12px; }
        }
      `}</style>

      {/* ─── Page Header ────────────────────────────────────────────────────── */}

      <div className="page-header">
        <div className="page-header-left">
          <button className="btn btn-secondary" onClick={() => navigate('/admin/ssl/transactions')}>
            {Icons.back} Back
          </button>
          <h1>SSL Transaction Details</h1>
          <span className="badge" style={{ fontWeight: 700, background: 'var(--bg-hover)' }}>
            #{transaction.id}
          </span>
        </div>
      </div>

      {/* ─── Details Grid ────────────────────────────────────────────────────── */}

      <div className="details-grid">
        {/* Transaction Information */}
        <div className="detail-card">
          <h3>Transaction Information</h3>
          <div className="detail-row">
            <span className="label">Transaction ID</span>
            <span className="value">#{transaction.id}</span>
          </div>
          <div className="detail-row">
            <span className="label">Bank Transaction ID</span>
            <span className="value">
              {transaction.bank_tran_id || 'N/A'}
              {transaction.bank_tran_id && (
                <button className="copy-btn" onClick={() => copyToClipboard(transaction.bank_tran_id)}>
                  {Icons.copy}
                </button>
              )}
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Validation ID</span>
            <span className="value">
              {transaction.val_id || 'N/A'}
              {transaction.val_id && (
                <button className="copy-btn" onClick={() => copyToClipboard(transaction.val_id)}>
                  {Icons.copy}
                </button>
              )}
            </span>
          </div>
          <div className="detail-row">
            <span className="label">SSL Status</span>
            <span className="value">
              <span className={`badge ${status.class}`}>{status.label}</span>
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Valid</span>
            <span className="value">
              {transaction.is_valid ? '✅ Yes' : '❌ No'}
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Updated At</span>
            <span className="value">{formatDate(transaction.updated_at)}</span>
          </div>
        </div>

        {/* Payment Information */}
        <div className="detail-card">
          <h3>Payment Information</h3>
          <div className="detail-row">
            <span className="label">Payment ID</span>
            <span className="value">
              {transaction.payment_id ? `#${transaction.payment_id}` : 'N/A'}
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Amount Paid</span>
            <span className="value" style={{ fontWeight: 700, color: '#b45f06' }}>
              {formatCurrency(transaction.paid_amount)}
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Received Amount</span>
            <span className="value">{formatCurrency(transaction.received_amount)}</span>
          </div>
          <div className="detail-row">
            <span className="label">Payment Status</span>
            <span className="value">
              <span className={`badge ${paymentStatus.class}`}>{paymentStatus.label}</span>
            </span>
          </div>
          {transaction.payment && (
            <>
              <div className="detail-row">
                <span className="label">Payment Code</span>
                <span className="value">{transaction.payment.code || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Payment Type</span>
                <span className="value">{transaction.payment.type || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Payment Method</span>
                <span className="value">{transaction.payment.method || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="label">Payment Date</span>
                <span className="value">{transaction.payment.date || 'N/A'}</span>
              </div>
            </>
          )}
        </div>

        {/* Member Information */}
        <div className="detail-card">
          <h3>Member Information</h3>
          <div className="detail-row">
            <span className="label">Member ID</span>
            <span className="value">{transaction.payment?.member?.id || 'N/A'}</span>
          </div>
          <div className="detail-row">
            <span className="label">Name</span>
            <span className="value">{transaction.member_name}</span>
          </div>
          <div className="detail-row">
            <span className="label">Student ID</span>
            <span className="value">{transaction.student_id}</span>
          </div>
          <div className="detail-row">
            <span className="label">Email</span>
            <span className="value">{transaction.member_email}</span>
          </div>
          {transaction.payment?.member && (
            <div className="detail-row">
              <span className="label">Payment Member ID</span>
              <span className="value">{transaction.payment.member.id}</span>
            </div>
          )}
        </div>

        {/* Risk Information */}
        <div className="detail-card">
          <h3>Risk Information</h3>
          <div className="detail-row">
            <span className="label">Risk Level</span>
            <span className="value">
              <span className={`badge ${risk.class}`}>{risk.label}</span>
            </span>
          </div>
          <div className="detail-row">
            <span className="label">Risk Title</span>
            <span className="value">{transaction.risk_title || 'N/A'}</span>
          </div>
          {transaction.notes && (
            <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
              <span className="label">Notes</span>
              <span className="value" style={{ textAlign: 'left', maxWidth: '100%', fontSize: '12px' }}>
                {transaction.notes}
              </span>
            </div>
          )}
        </div>

        {/* IPN Response */}
        {transaction.ipn_response && (
          <div className="detail-card full-width">
            <h3>IPN Response</h3>
            <div className="json-view">
              {JSON.stringify(transaction.ipn_response, null, 2)}
            </div>
          </div>
        )}

        {/* Transaction Validation Response */}
        {transaction.tr_valid_response && (
          <div className="detail-card full-width">
            <h3>Transaction Validation Response</h3>
            <div className="json-view">
              {JSON.stringify(transaction.tr_valid_response, null, 2)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SslTransactionDetailsPage