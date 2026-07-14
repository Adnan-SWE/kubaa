// src/pages/admin/offline-payments/OfflinePaymentPage.jsx

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'
import debounce from 'lodash/debounce'

const OfflinePaymentPage = () => {
  const navigate = useNavigate()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [searchMember, setSearchMember] = useState('')
  const [memberSearchResults, setMemberSearchResults] = useState([])
  const [searching, setSearching] = useState(false)

  const [form, setForm] = useState({
    member_id: '',
    member_name: '',
    member_student_id: '',
    member_email: '',
    amount: '',
    payment_type: '1',
    membership_type: '99',
    year: new Date().getFullYear(),
    payment_date: new Date().toISOString().split('T')[0],
    note: '',
    reference_no: '',
    bank_name: '',
  })

  const [filters, setFilters] = useState({
    search: '',
    status: '',
  })

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
  })

  // ─── Debounced Search ──────────────────────────────────────────────────────

  const debouncedMemberSearch = useCallback(
    debounce(async (query) => {
      if (!query.trim() || query.length < 2) {
        setMemberSearchResults([])
        return
      }

      setSearching(true)
      try {
        const params = new URLSearchParams({
          search: query,
          per_page: 10,
          approved: 1,
          active: 1,
        })
        const response = await adminApi.getMembers(params)
        if (response.data?.success) {
          setMemberSearchResults(response.data?.data?.data || [])
        }
      } catch (error) {
        console.error('Search error:', error)
      } finally {
        setSearching(false)
      }
    }, 500),
    []
  )

  // ─── Data Fetching ──────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    try {
      const response = await adminApi.getOfflinePaymentStats()
      if (response.data?.success) {
        setStats(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }, [])

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.current_page,
        per_page: pagination.per_page,
        ...filters,
      })

      const response = await adminApi.getOfflinePayments(params)
      if (response.data?.success) {
        setPayments(response.data?.data?.data || [])
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page: response.data?.data?.last_page || 1,
          total: response.data?.data?.total || 0,
          per_page: response.data?.data?.per_page || 20,
        })
      }
    } catch (error) {
      console.error('Failed to fetch offline payments:', error)
      toast.error('Failed to fetch offline payments')
    } finally {
      setLoading(false)
    }
  }, [pagination.current_page, pagination.per_page, filters])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  // ─── Search Handlers ──────────────────────────────────────────────────────────

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearchMember(value)
    debouncedMemberSearch(value)
  }

  const selectMember = async (member) => {
    try {
      const response = await adminApi.getMemberForOfflinePayment(member.id)
      if (response.data?.success) {
        const data = response.data.data
        setForm(prev => ({
          ...prev,
          member_id: data.id,
          member_name: data.name,
          member_student_id: data.student_id,
          member_email: data.email,
          payment_type: data.membership_status_code === -1 ? '1' : '2',
          membership_type: data.membership_type_code === 100 ? '100' : '99',
        }))
        setMemberSearchResults([])
        setSearchMember('')
        toast.success(`Member ${data.name} selected`)
      }
    } catch (error) {
      toast.error('Failed to load member details')
    }
  }

  // ─── Form Handlers ──────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!form.member_id) {
      toast.error('Please select a member')
      return
    }

    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    const result = await Swal.fire({
      title: 'Confirm Offline Payment',
      html: `
        <p>Are you sure you want to record this offline payment?</p>
        <div style="text-align: left; margin-top: 16px;">
          <p><strong>Member:</strong> ${form.member_name}</p>
          <p><strong>Amount:</strong> BDT ${form.amount}</p>
          <p><strong>Type:</strong> ${form.payment_type === '1' ? 'New Registration' : 'Renewal'}</p>
          <p><strong>Membership:</strong> ${form.membership_type === '99' ? 'Yearly' : 'Lifetime'}</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#1f8a4c',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, Record Payment',
      cancelButtonText: 'Cancel',
    })

    if (!result.isConfirmed) return

    try {
      const response = await adminApi.createOfflinePayment(form)
      if (response.data?.success) {
        await Swal.fire({
          title: 'Success!',
          text: 'Offline payment recorded successfully.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        setShowModal(false)
        resetForm()
        fetchPayments()
        fetchStats()
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record payment')
    }
  }

  const handleDelete = async (payment) => {
    const result = await Swal.fire({
      title: 'Delete Payment',
      html: `Are you sure you want to delete this offline payment?`,
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: '#b3261e',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
    })

    if (result.isConfirmed) {
      try {
        await adminApi.deleteOfflinePayment(payment.id)
        await Swal.fire({
          title: 'Deleted!',
          text: 'Offline payment deleted successfully.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        fetchPayments()
        fetchStats()
      } catch (error) {
        toast.error('Failed to delete payment')
      }
    }
  }

  const resetForm = () => {
    setForm({
      member_id: '',
      member_name: '',
      member_student_id: '',
      member_email: '',
      amount: '',
      payment_type: '1',
      membership_type: '99',
      year: new Date().getFullYear(),
      payment_date: new Date().toISOString().split('T')[0],
      note: '',
      reference_no: '',
      bank_name: '',
    })
    setMemberSearchResults([])
    setSearchMember('')
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount || 0)
  }

  const getStatusBadge = (statusCode) => {
    const statuses = {
      0: { label: 'Pending', class: 'badge-warning' },
      1: { label: 'Processing', class: 'badge-info' },
      2: { label: 'Completed', class: 'badge-success' },
      3: { label: 'Failed', class: 'badge-danger' },
      4: { label: 'Cancelled', class: 'badge-secondary' },
    }
    return statuses[statusCode] || { label: 'Unknown', class: 'badge-secondary' }
  }

  return (
    <div className="offline-payments-page">
      <style>{`
        .offline-payments-page {
          padding: 24px;
          max-width: 1400px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
          box-sizing: border-box;
          overflow-x: hidden;
          width: 100%;
        }

        .offline-payments-page *,
        .offline-payments-page *::before,
        .offline-payments-page *::after {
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

        .page-header-left h1 {
          font-size: 28px;
          font-weight: 800;
          color: var(--txt-primary);
          margin: 0 0 4px;
          word-break: break-word;
        }

        .page-header-left p {
          color: var(--txt-muted);
          font-size: 14px;
          margin: 0;
        }

        .page-header-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .btn {
          padding: 10px 20px;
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

        .btn-primary {
          background: #b45f06;
          color: #fff;
        }
        .btn-primary:hover {
          background: #8e4a05;
          box-shadow: 0 4px 12px rgba(180, 95, 6, 0.25);
        }

        .btn-secondary {
          background: var(--bg-hover);
          color: var(--txt-secondary);
        }
        .btn-secondary:hover {
          background: var(--border);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: var(--bg-card);
          border-radius: 12px;
          padding: 16px 18px;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-card);
        }

        .stat-number {
          font-size: 22px;
          font-weight: 800;
          color: var(--txt-primary);
        }

        .stat-label {
          font-size: 12px;
          color: var(--txt-muted);
          font-weight: 500;
        }

        .stat-amount {
          font-size: 14px;
          font-weight: 700;
          color: #b45f06;
          margin-top: 4px;
        }

        .filters-bar {
          background: var(--bg-card);
          border-radius: 12px;
          padding: 16px 20px;
          border: 1px solid var(--border);
          margin-bottom: 20px;
        }

        .filters-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }

        .filter-group {
          flex: 1 1 200px;
        }

        .filter-group input,
        .filter-group select {
          width: 100%;
          padding: 8px 12px;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 13px;
          font-family: 'Ubuntu Sans', sans-serif;
          background: var(--bg-input);
          color: var(--txt-primary);
        }

        .filter-group input:focus,
        .filter-group select:focus {
          outline: none;
          border-color: #b45f06;
          box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
        }

        .btn-clear {
          padding: 8px 16px;
          background: transparent;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          color: var(--txt-secondary);
          cursor: pointer;
          transition: all 0.2s;
          font-family: 'Ubuntu Sans', sans-serif;
        }

        .btn-clear:hover {
          background: var(--accent-dim);
          border-color: #b45f06;
          color: #b45f06;
        }

        .table-wrap {
          background: var(--bg-card);
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-card);
        }

        .table-scroll {
          overflow-x: auto;
        }

        .table-wrap table {
          width: 100%;
          border-collapse: collapse;
          min-width: 800px;
        }

        .table-wrap thead th {
          background: var(--bg-table-head);
          padding: 12px 16px;
          text-align: left;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--txt-secondary);
          border-bottom: 2px solid var(--border);
        }

        .table-wrap tbody td {
          padding: 12px 16px;
          font-size: 13px;
          color: var(--txt-primary);
          border-bottom: 1px solid var(--border);
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 12px;
          border-radius: 100px;
          font-size: 11px;
          font-weight: 600;
        }

        .badge-success { background: var(--badge-green-bg); color: var(--badge-green-c); }
        .badge-warning { background: var(--badge-orange-bg); color: var(--badge-orange-c); }
        .badge-danger { background: color-mix(in srgb, var(--danger) 12%, transparent); color: var(--danger); }
        .badge-secondary { background: var(--badge-gray-bg); color: var(--badge-gray-c); }

        .btn-action {
          padding: 4px 10px;
          border: none;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          font-family: 'Ubuntu Sans', sans-serif;
          background: transparent;
        }

        .btn-delete { background: color-mix(in srgb, var(--danger) 8%, transparent); color: var(--danger); }
        .btn-delete:hover { background: color-mix(in srgb, var(--danger) 16%, transparent); }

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

        .modal-content {
          background: var(--bg-card);
          border-radius: 16px;
          padding: 32px;
          max-width: 600px;
          width: 90%;
          max-height: 90vh;
          overflow-y: auto;
          animation: slideUp 0.3s ease;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .modal-header h2 {
          font-size: 20px;
          font-weight: 700;
          color: var(--txt-primary);
          margin: 0;
        }

        .modal-close {
          background: none;
          border: none;
          font-size: 24px;
          cursor: pointer;
          color: var(--txt-muted);
        }

        .form-group {
          margin-bottom: 16px;
        }

        .form-group label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          color: var(--txt-primary);
          margin-bottom: 4px;
        }

        .form-group input,
        .form-group select {
          width: 100%;
          padding: 8px 12px;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 14px;
          font-family: 'Ubuntu Sans', sans-serif;
          background: var(--bg-input);
          color: var(--txt-primary);
        }

        .form-group input:focus,
        .form-group select:focus {
          outline: none;
          border-color: #b45f06;
          box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
        }

        .form-group input:disabled {
          background: var(--bg-hover);
          cursor: not-allowed;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .search-member {
          position: relative;
        }

        .search-member input {
          width: 100%;
          padding: 8px 12px;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 14px;
          font-family: 'Ubuntu Sans', sans-serif;
          background: var(--bg-input);
          color: var(--txt-primary);
        }

        .search-member input:focus {
          outline: none;
          border-color: #b45f06;
          box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
        }

        .search-results {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          max-height: 250px;
          overflow-y: auto;
          background: var(--bg-card);
          border: 1px solid var(--border-input);
          border-radius: 8px;
          margin-top: 4px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          z-index: 100;
        }

        .search-result-item {
          padding: 10px 12px;
          cursor: pointer;
          border-bottom: 1px solid var(--border);
          transition: background 0.15s;
        }

        .search-result-item:hover {
          background: var(--bg-hover);
        }

        .search-result-item:last-child {
          border-bottom: none;
        }

        .search-result-item .name {
          font-weight: 600;
          color: var(--txt-primary);
        }

        .search-result-item .detail {
          font-size: 12px;
          color: var(--txt-muted);
          word-break: break-word;
        }

        .search-loading {
          padding: 12px;
          text-align: center;
          color: var(--txt-muted);
        }

        .member-info {
          background: var(--bg-page);
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 16px;
        }

        .member-info .row {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 4px 12px;
          font-size: 13px;
          padding: 4px 0;
        }

        .member-info .label {
          color: var(--txt-muted);
          flex-shrink: 0;
        }

        .member-info .value {
          font-weight: 500;
          text-align: right;
          word-break: break-word;
          min-width: 0;
        }

        .modal-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid var(--border);
        }

        .modal-actions .btn-cancel {
          padding: 10px 24px;
          background: var(--bg-hover);
          color: var(--txt-secondary);
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        .modal-actions .btn-confirm {
          padding: 10px 24px;
          background: var(--success);
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        .pagination-wrap {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-top: 1px solid var(--border);
          flex-wrap: wrap;
          gap: 12px;
        }

        .pagination-info {
          font-size: 13px;
          color: var(--txt-muted);
        }

        .pagination {
          display: flex;
          gap: 4px;
        }

        .pagination button {
          padding: 8px 14px;
          border: 1.5px solid var(--border-input);
          border-radius: 6px;
          background: var(--bg-card);
          cursor: pointer;
          font-size: 13px;
          font-family: 'Ubuntu Sans', sans-serif;
          color: var(--txt-secondary);
          min-width: 40px;
        }

        .pagination button.active {
          background: #b45f06;
          color: #fff;
          border-color: #b45f06;
        }

        .pagination button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        @media (max-width: 1024px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }

        @media (max-width: 768px) {
          .offline-payments-page { padding: 16px; }
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .form-row { grid-template-columns: 1fr; }
          .modal-content { padding: 20px; width: 92%; max-height: 88vh; }
          .modal-overlay { padding: 16px; align-items: flex-start; }
          .modal-overlay { padding-top: 40px; }
          .page-header { flex-direction: column; align-items: stretch; }
          .page-header-left h1 { font-size: 22px; }
          .page-header-actions { flex-direction: column; width: 100%; }
          .page-header-actions .btn { width: 100%; justify-content: center; }
          .filters-row { flex-direction: column; align-items: stretch; }
          .filter-group { flex: 1 1 100%; }
          .filters-row > .btn-clear { width: 100%; justify-content: center; }
          .pagination-wrap { flex-direction: column; text-align: center; }
          .pagination { flex-wrap: wrap; justify-content: center; }
          .modal-actions { flex-direction: column-reverse; }
          .modal-actions button { width: 100%; }
        }

        @media (max-width: 640px) {
          .table-wrap table { min-width: 0; }
          .table-scroll { overflow-x: visible; }
          .table-wrap table thead { display: none; }
          .table-wrap table, .table-wrap tbody, .table-wrap tr, .table-wrap td {
            display: block;
            width: 100%;
          }
          .table-wrap tbody tr {
            margin: 12px;
            border: 1px solid var(--border);
            border-radius: 10px;
            overflow: hidden;
          }
          .table-wrap tbody td {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            text-align: right;
            border-bottom: 1px solid var(--border);
          }
          .table-wrap tbody td:last-child { border-bottom: none; }
          .table-wrap tbody td::before {
            content: attr(data-label);
            font-weight: 700;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: var(--txt-muted);
            text-align: left;
            margin-right: auto;
            flex-shrink: 0;
          }
          .table-wrap tbody td[data-label="Actions"] button { width: 100%; justify-content: center; }
        }

        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: 1fr; }
          .stat-card { padding: 12px 14px; }
          .stat-number { font-size: 18px; }
          .page-header-left h1 { font-size: 20px; }
          .modal-content { padding: 16px; }
          .modal-header h2 { font-size: 17px; }
        }

        @media (max-width: 360px) {
          .offline-payments-page { padding: 12px; }
        }
      `}</style>

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1>Offline Payments</h1>
          <p>Record and manage offline payments</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Record Payment
          </button>
          <button className="btn btn-secondary" onClick={fetchPayments}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">Total Offline Payments</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.completed}</div>
            <div className="stat-label">✅ Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.pending}</div>
            <div className="stat-label">⏳ Pending</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{formatCurrency(stats.total_amount)}</div>
            <div className="stat-label">Total Amount</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters-bar">
        <div className="filters-row">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search by member..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div className="filter-group">
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">All Status</option>
              <option value="0">Pending</option>
              <option value="1">Processing</option>
              <option value="2">Completed</option>
              <option value="3">Failed</option>
              <option value="4">Cancelled</option>
            </select>
          </div>
          <button className="btn-clear" onClick={() => setFilters({ search: '', status: '' })}>
            Clear Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--txt-muted)' }}>Loading...</div>
          ) : payments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--txt-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>💳</div>
              <h3>No offline payments found</h3>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Member</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const status = getStatusBadge(payment.status_code)
                  return (
                    <tr key={payment.id}>
                      <td data-label="ID">#{payment.id}</td>
                      <td data-label="Member">
                        <div style={{ fontWeight: 600 }}>{payment.member_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--txt-muted)' }}>{payment.student_id}</div>
                      </td>
                      <td data-label="Amount" style={{ fontWeight: 700, color: '#b45f06' }}>
                        {formatCurrency(payment.amount)}
                      </td>
                      <td data-label="Type">{payment.type}</td>
                      <td data-label="Status">
                        <span className={`badge ${status.class}`}>
                          {status.label}
                        </span>
                      </td>
                      <td data-label="Date">{payment.date}</td>
                      <td data-label="Actions">
                        <button
                          className="btn-action btn-delete"
                          onClick={() => handleDelete(payment)}
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && payments.length > 0 && (
          <div className="pagination-wrap">
            <div className="pagination-info">
              Showing <strong>{(pagination.current_page - 1) * pagination.per_page + 1}</strong> to{' '}
              <strong>{Math.min(pagination.current_page * pagination.per_page, pagination.total)}</strong> of{' '}
              <strong>{pagination.total}</strong> payments
            </div>
            <div className="pagination">
              <button
                onClick={() => {
                  if (pagination.current_page > 1) {
                    setPagination(prev => ({ ...prev, current_page: prev.current_page - 1 }))
                  }
                }}
                disabled={pagination.current_page === 1}
              >
                ←
              </button>
              {[...Array(Math.min(pagination.last_page, 7))].map((_, i) => {
                let pageNum
                if (pagination.last_page <= 7) {
                  pageNum = i + 1
                } else if (pagination.current_page <= 4) {
                  pageNum = i + 1
                } else if (pagination.current_page >= pagination.last_page - 3) {
                  pageNum = pagination.last_page - 6 + i
                } else {
                  pageNum = pagination.current_page - 3 + i
                }
                return (
                  <button
                    key={pageNum}
                    className={pagination.current_page === pageNum ? 'active' : ''}
                    onClick={() => setPagination(prev => ({ ...prev, current_page: pageNum }))}
                  >
                    {pageNum}
                  </button>
                )
              })}
              <button
                onClick={() => {
                  if (pagination.current_page < pagination.last_page) {
                    setPagination(prev => ({ ...prev, current_page: prev.current_page + 1 }))
                  }
                }}
                disabled={pagination.current_page === pagination.last_page}
              >
                →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Record Offline Payment</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Member Search */}
              <div className="form-group">
                <label>Search Member</label>
                <div className="search-member">
                  <input
                    type="text"
                    value={searchMember}
                    onChange={handleSearchChange}
                    placeholder="Type to search by name, student ID or email..."
                    autoFocus
                  />
                  {searching && (
                    <div className="search-loading">Searching...</div>
                  )}
                  {memberSearchResults.length > 0 && (
                    <div className="search-results">
                      {memberSearchResults.map((member) => (
                        <div key={member.id} className="search-result-item" onClick={() => selectMember(member)}>
                          <div className="name">{member.name}</div>
                          <div className="detail">{member.student_id} • {member.email}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Member Info */}
              {form.member_id && (
                <div className="member-info">
                  <div className="row">
                    <span className="label">Name</span>
                    <span className="value">{form.member_name}</span>
                  </div>
                  <div className="row">
                    <span className="label">Student ID</span>
                    <span className="value">{form.member_student_id}</span>
                  </div>
                  <div className="row">
                    <span className="label">Email</span>
                    <span className="value">{form.member_email}</span>
                  </div>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Amount (BDT) *</label>
                  <input
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    placeholder="Enter amount"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Payment Date *</label>
                  <input
                    type="date"
                    name="payment_date"
                    value={form.payment_date}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Payment Type</label>
                  <select name="payment_type" value={form.payment_type} onChange={handleChange}>
                    <option value="1">New Registration</option>
                    <option value="2">Renewal</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Membership Type</label>
                  <select name="membership_type" value={form.membership_type} onChange={handleChange}>
                    <option value="99">Yearly</option>
                    <option value="100">Lifetime</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Year</label>
                  <input
                    type="number"
                    name="year"
                    value={form.year}
                    onChange={handleChange}
                    min="2000"
                    max={new Date().getFullYear() + 1}
                  />
                </div>
                <div className="form-group">
                  <label>Reference No (Optional)</label>
                  <input
                    type="text"
                    name="reference_no"
                    value={form.reference_no}
                    onChange={handleChange}
                    placeholder="Bank transaction ID"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Bank Name (Optional)</label>
                <input
                  type="text"
                  name="bank_name"
                  value={form.bank_name}
                  onChange={handleChange}
                  placeholder="Name of the bank"
                />
              </div>

              <div className="form-group">
                <label>Note (Optional)</label>
                <input
                  type="text"
                  name="note"
                  value={form.note}
                  onChange={handleChange}
                  placeholder="Additional notes..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-confirm">
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default OfflinePaymentPage