// src/pages/admin/ssl/SslTransactionsPage.jsx

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  chevronLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  view: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  lock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
}

const SslTransactionsPage = () => {
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    payment_status: '',
    risk_level: '',
    date_from: '',
    date_to: '',
  })

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
  })

  const [filterOptions, setFilterOptions] = useState({
    statuses: [],
    payment_statuses: [],
    risk_levels: [],
  })

  // ─── Helper Functions ────────────────────────────────────────────────────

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

  // ─── Data Fetching ──────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      Object.keys(filters).forEach(key => {
        if (filters[key] && filters[key] !== '') {
          params.append(key, filters[key])
        }
      })
      
      const response = await adminApi.getSslTransactionStats(params)
      if (response.data?.success) {
        setStats(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }, [filters])

  const fetchTransactions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      
      params.append('page', pagination.current_page)
      params.append('per_page', pagination.per_page)
      
      Object.keys(filters).forEach(key => {
        if (filters[key] && filters[key] !== '') {
          params.append(key, filters[key])
        }
      })

      const response = await adminApi.getSslTransactions(params)

      if (response.data?.success) {
        const data = response.data?.data?.data || []
        setTransactions(data)
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page: response.data?.data?.last_page || 1,
          total: response.data?.data?.total || 0,
          per_page: response.data?.data?.per_page || 20,
        })

        const filtersData = response.data?.data?.filters || {}
        setFilterOptions({
          statuses: filtersData.statuses || [],
          payment_statuses: filtersData.payment_statuses || [],
          risk_levels: filtersData.risk_levels || [],
        })
        
        await fetchStats()
      }
    } catch (error) {
      console.error('Failed to fetch SSL transactions:', error)
      toast.error('Failed to fetch SSL transactions')
    } finally {
      setLoading(false)
    }
  }, [pagination.current_page, pagination.per_page, filters, fetchStats])

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters(prev => ({ ...prev, [name]: value }))
    setPagination(prev => ({ ...prev, current_page: 1 }))
  }

  const handleClearFilters = () => {
    setFilters({
      search: '',
      status: '',
      payment_status: '',
      risk_level: '',
      date_from: '',
      date_to: '',
    })
    setPagination(prev => ({ ...prev, current_page: 1 }))
  }

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.last_page) return
    setPagination(prev => ({ ...prev, current_page: page }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hasActiveFilters = Object.values(filters).some(v => v && v !== '')

  return (
    <div className="ssl-transactions-page">
      <style>{`
        .ssl-transactions-page {
          padding: 24px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
          box-sizing: border-box;
          overflow-x: hidden;
          width: 100%;
        }

        .ssl-transactions-page *,
        .ssl-transactions-page *::before,
        .ssl-transactions-page *::after {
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

        .btn-secondary {
          padding: 10px 20px;
          background: var(--bg-hover);
          color: var(--txt-secondary);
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

        .btn-secondary:hover {
          background: var(--border);
          transform: translateY(-1px);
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
          box-shadow: var(--shadow-card);
        }

        .filters-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }

        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1 1 150px;
          position: relative;
        }

        .filter-group .search-icon {
          position: absolute;
          left: 12px;
          color: var(--txt-muted);
        }

        .filter-group input,
        .filter-group select {
          padding: 8px 12px 8px 36px;
          border: 1.5px solid var(--border-input);
          border-radius: 8px;
          font-size: 13px;
          font-family: 'Ubuntu Sans', sans-serif;
          background: var(--bg-input);
          transition: all 0.2s;
          width: 100%;
          color: var(--txt-primary);
        }

        .filter-group input:focus,
        .filter-group select:focus {
          outline: none;
          border-color: #b45f06;
          background: var(--bg-card);
          box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
        }

        .filter-group select {
          padding: 8px 12px;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%237a8a82' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 12px center;
          padding-right: 32px;
        }

        .filter-group input[type="date"] {
          padding: 8px 12px;
        }

        .filter-actions {
          display: flex;
          gap: 8px;
          margin-left: auto;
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
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .btn-clear:hover {
          background: var(--accent-dim);
          border-color: #b45f06;
          color: #b45f06;
        }

        .active-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding-top: 12px;
          margin-top: 12px;
          border-top: 1px solid var(--border);
        }

        .filter-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px 4px 12px;
          background: color-mix(in srgb, #b45f06 8%, transparent);
          border: 1px solid color-mix(in srgb, #b45f06 15%, transparent);
          border-radius: 100px;
          font-size: 12px;
          color: #b45f06;
          font-weight: 500;
        }

        .filter-tag .remove {
          cursor: pointer;
          display: flex;
          align-items: center;
          opacity: 0.6;
          transition: opacity 0.2s;
        }

        .filter-tag .remove:hover {
          opacity: 1;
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
          min-width: 1000px;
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
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .table-wrap tbody td {
          padding: 12px 16px;
          font-size: 13px;
          color: var(--txt-primary);
          border-bottom: 1px solid var(--border);
          vertical-align: middle;
        }

        .table-wrap tbody tr:hover {
          background: var(--bg-hover);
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
        .badge-info { background: var(--badge-blue-bg); color: var(--badge-blue-c); }

        .actions-cell {
          display: flex;
          gap: 4px;
          flex-wrap: wrap;
        }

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

        .btn-action:hover {
          transform: translateY(-1px);
        }

        .btn-view { background: color-mix(in srgb, var(--success) 8%, transparent); color: var(--success); }
        .btn-view:hover { background: color-mix(in srgb, var(--success) 16%, transparent); }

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
          align-items: center;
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
          transition: all 0.15s;
          min-width: 40px;
        }

        .pagination button:hover:not(:disabled):not(.active) {
          background: var(--bg-hover);
          border-color: #b45f06;
          color: #b45f06;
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

        .loading-spinner {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 300px;
        width: 100%;
        color: var(--txt-muted);
        }

        .spinner {
        width: 40px;
        height: 40px;
        border: 3px solid var(--border);
        border-top-color: #b45f06;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
        margin: 0 auto 16px;
        flex-shrink: 0;
        }

        .spinner-text {
        font-size: 14px;
        color: var(--txt-muted);
        text-align: center;
        }

        @keyframes spin {
        to { transform: rotate(360deg); }
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
        }

        .empty-state .empty-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .empty-state h3 {
          font-size: 18px;
          font-weight: 700;
          color: var(--txt-primary);
          margin-bottom: 8px;
        }

        .empty-state p {
          color: var(--txt-muted);
          font-size: 14px;
        }

        @media (max-width: 1200px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }

        @media (max-width: 768px) {
          .ssl-transactions-page { padding: 16px; }
          .page-header { flex-direction: column; align-items: stretch; }
          .page-header-left h1 { font-size: 22px; }
          .page-header > .btn-secondary { width: 100%; justify-content: center; }
          .stats-grid { grid-template-columns: 1fr 1fr; }
          .filters-row { flex-direction: column; align-items: stretch; }
          .filter-group { width: 100%; flex: none; }
          .filter-actions { width: 100%; margin-left: 0; }
          .filter-actions .btn-clear { width: 100%; justify-content: center; }
          .pagination-wrap { flex-direction: column; text-align: center; }
          .pagination { flex-wrap: wrap; justify-content: center; }
          .actions-cell { flex-direction: row; }
          .btn-action { justify-content: center; }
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
          .table-wrap tbody tr:hover { background: transparent; }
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
          .table-wrap tbody td[data-label="Actions"] {
            flex-direction: column;
            align-items: stretch;
          }
          .table-wrap tbody td[data-label="Actions"]::before { margin-bottom: 6px; }
          .actions-cell { flex-direction: column; width: 100%; }
          .btn-action { width: 100%; justify-content: center; padding: 8px 10px; }
        }

        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: 1fr; }
          .stat-card { padding: 12px 14px; }
          .stat-number { font-size: 18px; }
          .page-header-left h1 { font-size: 20px; }
        }

        @media (max-width: 360px) {
          .ssl-transactions-page { padding: 12px; }
        }
      `}</style>

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1>SSL Transactions</h1>
          <p>Monitor all SSL Commerz payment transactions</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchTransactions}>
          🔄 Refresh
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">Total Transactions</div>
            <div className="stat-amount">{formatCurrency(stats.total_amount)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.valid}</div>
            <div className="stat-label">✅ Valid</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.invalid}</div>
            <div className="stat-label">❌ Invalid</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.status_stats?.length || 0}</div>
            <div className="stat-label">📊 Status Types</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters-bar">
        <div className="filters-row">
          <div className="filter-group">
            <span className="search-icon">{Icons.search}</span>
            <input
              type="text"
              name="search"
              placeholder="Search by bank tran ID..."
              value={filters.search}
              onChange={handleFilterChange}
            />
          </div>
          <div className="filter-group">
            <select name="status" value={filters.status} onChange={handleFilterChange}>
              <option value="">All Status</option>
              {filterOptions.statuses.map(s => {
                const badge = getStatusBadge(s)
                return (
                  <option key={s} value={s}>{badge.label}</option>
                )
              })}
            </select>
          </div>
          <div className="filter-group">
            <select name="payment_status" value={filters.payment_status} onChange={handleFilterChange}>
              <option value="">Payment Status</option>
              <option value="0">⏳ Pending</option>
              <option value="1">🔄 Processing</option>
              <option value="2">✅ Completed</option>
              <option value="3">❌ Failed</option>
              <option value="4">🚫 Cancelled</option>
            </select>
          </div>
          <div className="filter-group">
            <select name="risk_level" value={filters.risk_level} onChange={handleFilterChange}>
              <option value="">Risk Level</option>
              <option value="0">🟢 Safe</option>
              <option value="1">🔵 Low</option>
              <option value="2">🟡 Medium</option>
              <option value="3">🔴 High</option>
            </select>
          </div>
          <div className="filter-group">
            <input
              type="date"
              name="date_from"
              value={filters.date_from}
              onChange={handleFilterChange}
              placeholder="From"
            />
          </div>
          <div className="filter-group">
            <input
              type="date"
              name="date_to"
              value={filters.date_to}
              onChange={handleFilterChange}
              placeholder="To"
            />
          </div>
          <div className="filter-actions">
            {hasActiveFilters && (
              <button className="btn-clear" onClick={handleClearFilters}>
                {Icons.close} Clear
              </button>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <div className="active-filters">
            {filters.status && (
              <span className="filter-tag">
                SSL Status: {getStatusBadge(filters.status).label}
                <span className="remove" onClick={() => setFilters(prev => ({ ...prev, status: '' }))}>
                  {Icons.close}
                </span>
              </span>
            )}
            {filters.payment_status && (
              <span className="filter-tag">
                Payment: {getPaymentStatusBadge(parseInt(filters.payment_status)).label}
                <span className="remove" onClick={() => setFilters(prev => ({ ...prev, payment_status: '' }))}>
                  {Icons.close}
                </span>
              </span>
            )}
            {filters.risk_level && (
              <span className="filter-tag">
                Risk: {getRiskBadge(parseInt(filters.risk_level)).label}
                <span className="remove" onClick={() => setFilters(prev => ({ ...prev, risk_level: '' }))}>
                  {Icons.close}
                </span>
              </span>
            )}
            {filters.date_from && (
              <span className="filter-tag">
                From: {filters.date_from}
                <span className="remove" onClick={() => setFilters(prev => ({ ...prev, date_from: '' }))}>
                  {Icons.close}
                </span>
              </span>
            )}
            {filters.date_to && (
              <span className="filter-tag">
                To: {filters.date_to}
                <span className="remove" onClick={() => setFilters(prev => ({ ...prev, date_to: '' }))}>
                  {Icons.close}
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔒</div>
              <h3>No SSL transactions found</h3>
              <p>{hasActiveFilters ? 'Try adjusting your filters' : 'No SSL transactions have been recorded yet'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Bank Transaction ID</th>
                  <th>Member</th>
                  <th>Amount</th>
                  <th>SSL Status</th>
                  <th>Risk</th>
                  <th>Payment Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => {
                  const status = getStatusBadge(transaction.status)
                  const risk = getRiskBadge(transaction.risk_level)
                  const paymentStatus = getPaymentStatusBadge(transaction.payment_status_code)
                  return (
                    <tr key={transaction.id}>
                      <td data-label="ID">#{transaction.id}</td>
                      <td data-label="Bank Transaction ID" style={{ fontSize: 12, fontFamily: 'monospace' }}>
                        {transaction.bank_tran_id || 'N/A'}
                      </td>
                      <td data-label="Member">
                        <div>
                          <div style={{ fontWeight: 600 }}>{transaction.member_name}</div>
                          <div style={{ fontSize: 12, color: 'var(--txt-muted)' }}>{transaction.student_id}</div>
                        </div>
                      </td>
                      <td data-label="Amount" style={{ fontWeight: 700, color: '#b45f06' }}>
                        {formatCurrency(transaction.paid_amount)}
                      </td>
                      <td data-label="SSL Status">
                        <span className={`badge ${status.class}`}>
                          {status.label}
                        </span>
                      </td>
                      <td data-label="Risk">
                        <span className={`badge ${risk.class}`}>
                          {risk.label}
                        </span>
                      </td>
                      <td data-label="Payment Status">
                        <span className={`badge ${paymentStatus.class}`}>
                          {paymentStatus.label}
                        </span>
                      </td>
                      <td data-label="Date" style={{ fontSize: 12 }}>
                        {transaction.updated_at?.split(' ')[0]}
                      </td>
                      <td data-label="Actions">
                        <div className="actions-cell">
                          <button
                            className="btn-action btn-view"
                            onClick={() => navigate(`/admin/ssl/transactions/${transaction.id}`)}
                          >
                            {Icons.view} View
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && transactions.length > 0 && (
          <div className="pagination-wrap">
            <div className="pagination-info">
              Showing <strong>{(pagination.current_page - 1) * pagination.per_page + 1}</strong> to{' '}
              <strong>{Math.min(pagination.current_page * pagination.per_page, pagination.total)}</strong> of{' '}
              <strong>{pagination.total}</strong> transactions
            </div>
            <div className="pagination">
              <button
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page === 1}
              >
                {Icons.chevronLeft}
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
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </button>
                )
              })}
              {pagination.last_page > 7 && pagination.current_page < pagination.last_page - 3 && (
                <span style={{ padding: '0 4px', color: 'var(--txt-muted)' }}>…</span>
              )}
              <button
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page === pagination.last_page}
              >
                {Icons.chevronRight}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SslTransactionsPage