// src/pages/admin/payments/PaymentsPage.jsx

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'
import './PaymentsPage.css'

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  close: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  edit: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  export: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  invoice: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  refresh: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
}

// ─── Status helpers (unchanged) ───────────────────────────────────────────────
const STATUS_MAP = {
  0: { label: 'Pending',    cls: 'pay-badge--warning'   },
  1: { label: 'Processing', cls: 'pay-badge--info'      },
  2: { label: 'Completed',  cls: 'pay-badge--success'   },
  3: { label: 'Failed',     cls: 'pay-badge--danger'    },
  4: { label: 'Cancelled',  cls: 'pay-badge--secondary' },
}
const STATUS_ICON = { 0: '⏳', 1: '🔄', 2: '✅', 3: '❌', 4: '🚫' }

const getStatusBadge = (code) => STATUS_MAP[code] ?? { label: 'Unknown', cls: 'pay-badge--secondary' }
const getStatusIcon  = (code) => STATUS_ICON[code] ?? '❓'

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'BDT', minimumFractionDigits: 2,
  }).format(amount || 0)

// ─── Skeleton helpers ─────────────────────────────────────────────────────────
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />

const TableSkeleton = ({ rows = 6 }) => (
  <div className="pay-skel-wrap">
    <div className="pay-skel-head">
      {['id', 'member', 'amount', 'type', 'method', 'status', 'date', 'actions'].map(col => (
        <Shimmer key={col} className="pay-skel-th" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="pay-skel-row">
        <Shimmer className="pay-skel-td pay-skel-td--sm"  />
        <Shimmer className="pay-skel-td pay-skel-td--lg"  />
        <Shimmer className="pay-skel-td pay-skel-td--md"  />
        <Shimmer className="pay-skel-td pay-skel-td--md"  />
        <Shimmer className="pay-skel-td pay-skel-td--md"  />
        <Shimmer className="pay-skel-td pay-skel-td--md"  />
        <Shimmer className="pay-skel-td pay-skel-td--sm"  />
        <Shimmer className="pay-skel-td pay-skel-td--actions" />
      </div>
    ))}
  </div>
)

const StatsSkeleton = () => (
  <div className="pay-stats-grid">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="pay-stat-card">
        <Shimmer className="pay-skel-stat-num" />
        <Shimmer className="pay-skel-stat-lbl" />
      </div>
    ))}
  </div>
)

// ─── Main component ───────────────────────────────────────────────────────────
const PaymentsPage = () => {
  const navigate = useNavigate()
  const [payments, setPayments]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [stats, setStats]         = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)

  const [showStatusModal, setShowStatusModal]   = useState(false)
  const [selectedPayment, setSelectedPayment]   = useState(null)
  const [statusNote, setStatusNote]             = useState('')
  const [updatingStatus, setUpdatingStatus]     = useState(false)
  const [newStatus, setNewStatus]               = useState('')
  const [exportingPdf, setExportingPdf]         = useState(false)
  const [downloadingInvoices, setDownloadingInvoices] = useState(new Set())

  const [filters, setFilters] = useState({
    search: '', status: '', type: '', method: '',
    membership_type: '', year: '', date_from: '', date_to: '',
  })

  const [pagination, setPagination] = useState({
    current_page: 1, last_page: 1, total: 0, per_page: 20,
  })

  const [filterOptions, setFilterOptions] = useState({
    years: [], types: [], methods: [], statuses: [], membership_types: [],
  })

  // ─── Data Fetching (unchanged logic) ─────────────────────────────────────
  const fetchStats = useCallback(async (filterParams = {}) => {
    try {
      const params = new URLSearchParams()
      Object.keys(filterParams).forEach(key => {
        if (filterParams[key] && filterParams[key] !== '') params.append(key, filterParams[key])
      })
      const response = await adminApi.getPaymentStats(params)
      if (response.data?.success) setStats(response.data.data)
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('page', pagination.current_page)
      params.append('per_page', pagination.per_page)
      Object.keys(filters).forEach(key => {
        if (filters[key] && filters[key] !== '') params.append(key, filters[key])
      })

      const response = await adminApi.getPayments(params)
      if (response.data?.success) {
        const paymentsData = response.data?.data?.data || []
        setPayments(paymentsData)
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page:    response.data?.data?.last_page    || 1,
          total:        response.data?.data?.total        || 0,
          per_page:     response.data?.data?.per_page     || 20,
        })
        const filtersData = response.data?.data?.filters || response.data?.filters || {}
        setFilterOptions({
          years:            filtersData.years            || [],
          types:            filtersData.types            || [],
          methods:          filtersData.methods          || [],
          statuses:         filtersData.statuses         || [],
          membership_types: filtersData.membership_types || [],
        })
        const statsParams = {}
        Object.keys(filters).forEach(key => {
          if (filters[key] && filters[key] !== '') statsParams[key] = filters[key]
        })
        await fetchStats(statsParams)
      }
    } catch (error) {
      console.error('Failed to fetch payments:', error)
      toast.error('Failed to fetch payments')
    } finally {
      setLoading(false)
    }
  }, [pagination.current_page, pagination.per_page, filters, fetchStats])

  useEffect(() => { fetchStats({}) }, [fetchStats])
  useEffect(() => { fetchPayments() }, [fetchPayments])

  // ─── Handlers (unchanged logic) ───────────────────────────────────────────
  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters(prev => ({ ...prev, [name]: value }))
    setPagination(prev => ({ ...prev, current_page: 1 }))
  }

  const handleClearFilters = () => {
    setFilters({ search: '', status: '', type: '', method: '', membership_type: '', year: '', date_from: '', date_to: '' })
    setPagination(prev => ({ ...prev, current_page: 1 }))
  }

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.last_page) return
    setPagination(prev => ({ ...prev, current_page: page }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleUpdateStatus = async () => {
    if (!selectedPayment) return
    setUpdatingStatus(true)
    try {
      await adminApi.updatePaymentStatus(selectedPayment.id, { status: newStatus, note: statusNote })
      await Swal.fire({ title: 'Success!', text: 'Payment status updated successfully.', icon: 'success', timer: 2000, showConfirmButton: false })
      setShowStatusModal(false)
      setSelectedPayment(null)
      setStatusNote('')
      setNewStatus('')
      fetchPayments()
    } catch (error) {
      console.error('Status update error:', error)
      toast.error(error.response?.data?.message || 'Failed to update payment status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleExport = async () => {
    try {
      const params = new URLSearchParams()
      Object.keys(filters).forEach(key => { if (filters[key] && filters[key] !== '') params.append(key, filters[key]) })
      const response = await adminApi.exportPayments(params)
      const blob = new Blob([response.data], { type: 'text/csv' })
      const url  = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `payments_export_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success('CSV exported successfully')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export payments')
    }
  }

  const handleExportPdf = async () => {
    if (exportingPdf) return
    setExportingPdf(true)
    try {
      const params = new URLSearchParams()
      Object.keys(filters).forEach(key => { if (filters[key] && filters[key] !== '') params.append(key, filters[key]) })
      const response = await adminApi.exportPaymentsPdf(params)
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url  = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href     = url
      link.download = `kubaa-payments-${Date.now()}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success('Payment report exported successfully')
    } catch (error) {
      console.error('PDF export failed:', error)
      let message = 'Failed to export PDF. Please try again.'
      if (error.response?.data instanceof Blob) {
        try {
          const text   = await error.response.data.text()
          const parsed = JSON.parse(text)
          if (parsed?.message) message = parsed.message
        } catch (_) { /* fall back to generic */ }
      }
      toast.error(message)
    } finally {
      setExportingPdf(false)
    }
  }

  const handleDownloadInvoice = async (payment) => {
    if (downloadingInvoices.has(payment.id)) return
    setDownloadingInvoices(prev => new Set([...prev, payment.id]))
    try {
      const response = await adminApi.downloadPaymentInvoice(payment.id)
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url  = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href     = url
      link.download = `kubaa-invoice-${payment.id}-${new Date().toISOString().split('T')[0]}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success(`Invoice downloaded for ${payment.member_name}`)
    } catch (error) {
      console.error('Invoice download failed:', error)
      let message = 'Failed to download invoice. Please try again.'
      if (error.response?.data instanceof Blob) {
        try {
          const text   = await error.response.data.text()
          const parsed = JSON.parse(text)
          if (parsed?.message) message = parsed.message
        } catch (_) { /* fall back to generic */ }
      }
      toast.error(message)
    } finally {
      setDownloadingInvoices(prev => {
        const next = new Set(prev)
        next.delete(payment.id)
        return next
      })
    }
  }

  const handleStatusClick = (payment) => {
    setSelectedPayment(payment)
    setNewStatus(String(payment.status_code))
    setStatusNote('')
    setShowStatusModal(true)
  }

  const hasActiveFilters = Object.values(filters).some(v => v && v !== '')

  // ─── Pagination page numbers ──────────────────────────────────────────────
  const pageNums = (() => {
    const total = pagination.last_page
    const cur   = pagination.current_page
    const max   = 7
    if (total <= max) return Array.from({ length: total }, (_, i) => i + 1)
    if (cur <= 4) return Array.from({ length: max }, (_, i) => i + 1)
    if (cur >= total - 3) return Array.from({ length: max }, (_, i) => total - 6 + i)
    return Array.from({ length: max }, (_, i) => cur - 3 + i)
  })()

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="pay-page">

      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>Payment Management</h2>
          <p className="text-muted">Track, update and export all membership payments.</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-outline pay-btn-icon" onClick={handleExport} title="Export CSV">
            {Icons.export} Export CSV
          </button>
          <button
            className="btn-outline pay-btn-icon"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            title="Export PDF"
          >
            {exportingPdf ? '⏳' : Icons.export}
            {exportingPdf ? 'Exporting…' : 'Export PDF'}
          </button>
          <button className="btn-secondary pay-btn-icon" onClick={fetchPayments} title="Refresh">
            {Icons.refresh} Refresh
          </button>
        </div>
      </div>

      {/* ── Stats ──────────────────────────────────────────────────────────── */}
      {statsLoading ? (
        <StatsSkeleton />
      ) : stats && (
        <div className="pay-stats-grid">
          <div className="pay-stat-card pay-stat-card--primary">
            <div className="pay-stat-number">{stats.total}</div>
            <div className="pay-stat-label">Total Payments</div>
            <div className="pay-stat-amount">{formatCurrency(stats.total_amount)}</div>
          </div>
          <div className="pay-stat-card">
            <div className="pay-stat-number">{stats.pending}</div>
            <div className="pay-stat-label">⏳ Pending</div>
          </div>
          <div className="pay-stat-card">
            <div className="pay-stat-number">{stats.processing}</div>
            <div className="pay-stat-label">🔄 Processing</div>
          </div>
          <div className="pay-stat-card pay-stat-card--success">
            <div className="pay-stat-number">{stats.completed}</div>
            <div className="pay-stat-label">✅ Completed</div>
          </div>
          <div className="pay-stat-card pay-stat-card--danger">
            <div className="pay-stat-number">{stats.failed}</div>
            <div className="pay-stat-label">❌ Failed</div>
          </div>
          <div className="pay-stat-card">
            <div className="pay-stat-number">{stats.cancelled}</div>
            <div className="pay-stat-label">🚫 Cancelled</div>
          </div>
        </div>
      )}

      {/* ── Filters ────────────────────────────────────────────────────────── */}
      <div className="pay-filters-bar">
        <div className="pay-filters-row">

          {/* Search */}
          <div className="search-wrapper pay-filter-search">
            <span className="search-icon">{Icons.search}</span>
            <input
              type="text"
              name="search"
              className="search-input"
              placeholder="Search by member name…"
              value={filters.search}
              onChange={handleFilterChange}
            />
          </div>

          {/* Dropdowns */}
          <select className="pay-select" name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">All Status</option>
            {filterOptions.statuses.map(s => (
              <option key={s} value={s}>{getStatusBadge(s).label}</option>
            ))}
          </select>

          <select className="pay-select" name="type" value={filters.type} onChange={handleFilterChange}>
            <option value="">All Types</option>
            <option value="1">Upgrade</option>
            <option value="2">Renew</option>
          </select>

          <select className="pay-select" name="method" value={filters.method} onChange={handleFilterChange}>
            <option value="">All Methods</option>
            <option value="1">Online</option>
            <option value="2">Offline</option>
          </select>

          <select className="pay-select" name="membership_type" value={filters.membership_type} onChange={handleFilterChange}>
            <option value="">Membership Type</option>
            <option value="99">Yearly</option>
            <option value="100">Lifetime</option>
          </select>

          <select className="pay-select" name="year" value={filters.year} onChange={handleFilterChange}>
            <option value="">All Years</option>
            {filterOptions.years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>

          <input
            type="date"
            className="pay-date-input"
            name="date_from"
            value={filters.date_from}
            onChange={handleFilterChange}
          />
          <input
            type="date"
            className="pay-date-input"
            name="date_to"
            value={filters.date_to}
            onChange={handleFilterChange}
          />

          {hasActiveFilters && (
            <button className="btn-outline pay-btn-clear" onClick={handleClearFilters}>
              {Icons.close} Clear
            </button>
          )}
        </div>

        {/* Active filter tags */}
        {hasActiveFilters && (
          <div className="pay-active-filters">
            {filters.status && (
              <span className="pay-filter-tag">
                Status: {getStatusBadge(parseInt(filters.status)).label}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, status: '' }))} aria-label="Remove status filter">{Icons.close}</button>
              </span>
            )}
            {filters.type && (
              <span className="pay-filter-tag">
                Type: {filters.type === '1' ? 'Upgrade' : 'Renew'}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, type: '' }))} aria-label="Remove type filter">{Icons.close}</button>
              </span>
            )}
            {filters.method && (
              <span className="pay-filter-tag">
                Method: {filters.method === '1' ? 'Online' : 'Offline'}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, method: '' }))} aria-label="Remove method filter">{Icons.close}</button>
              </span>
            )}
            {filters.membership_type && (
              <span className="pay-filter-tag">
                Membership: {filters.membership_type === '99' ? 'Yearly' : 'Lifetime'}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, membership_type: '' }))} aria-label="Remove membership filter">{Icons.close}</button>
              </span>
            )}
            {filters.year && (
              <span className="pay-filter-tag">
                Year: {filters.year}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, year: '' }))} aria-label="Remove year filter">{Icons.close}</button>
              </span>
            )}
            {filters.date_from && (
              <span className="pay-filter-tag">
                From: {filters.date_from}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, date_from: '' }))} aria-label="Remove date-from filter">{Icons.close}</button>
              </span>
            )}
            {filters.date_to && (
              <span className="pay-filter-tag">
                To: {filters.date_to}
                <button className="pay-filter-tag__remove" onClick={() => setFilters(p => ({ ...p, date_to: '' }))} aria-label="Remove date-to filter">{Icons.close}</button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Table card ─────────────────────────────────────────────────────── */}
      <div className="pay-table-card">

        {loading ? (
          <TableSkeleton rows={6} />
        ) : payments.length === 0 ? (
          <div className="empty-state">
            <div className="pay-empty-icon">💳</div>
            <h3>No payments found</h3>
            <p>{hasActiveFilters ? 'Try adjusting your filters.' : 'No payments have been recorded yet.'}</p>
          </div>
        ) : (
          <>
            {/* ── Desktop / tablet table — ONLY the table scrolls horizontally ── */}
            <div className="pay-table-scroll pay-view--table">
              <table className="pay-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Member</th>
                    <th>Amount</th>
                    <th>Type</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => {
                    const status         = getStatusBadge(payment.status_code)
                    const invoiceLoading = downloadingInvoices.has(payment.id)
                    return (
                      <tr key={payment.id}>
                        <td className="pay-td--id">#{payment.id}</td>
                        <td>
                          <span className="pay-member-name">{payment.member_name}</span>
                          <span className="pay-member-id">{payment.student_id}</span>
                        </td>
                        <td>
                          <span className="pay-amount">{formatCurrency(payment.paid_amount)}</span>
                        </td>
                        <td>{payment.type}</td>
                        <td>{payment.method}</td>
                        <td>
                          <span className={`pay-badge ${status.cls}`}>
                            {getStatusIcon(payment.status_code)} {status.label}
                          </span>
                        </td>
                        <td className="pay-td--date">{payment.date}</td>
                        <td>
                          <div className="pay-actions-cell">
                            <button
                              className="pay-btn-action pay-btn-action--view"
                              onClick={() => navigate(`/admin/payments/${payment.id}`)}
                              title="View payment details"
                            >
                              {Icons.view} View
                            </button>
                            <button
                              className="pay-btn-action pay-btn-action--invoice"
                              onClick={() => handleDownloadInvoice(payment)}
                              disabled={invoiceLoading}
                              title="Download invoice PDF"
                            >
                              {invoiceLoading ? '⏳' : Icons.invoice}
                              {invoiceLoading ? 'Generating…' : 'Invoice'}
                            </button>
                            <button
                              className="pay-btn-action pay-btn-action--status"
                              onClick={() => handleStatusClick(payment)}
                              title="Update payment status"
                            >
                              {Icons.edit} Status
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Mobile card list — same data, touch-friendly stacked layout ── */}
            <div className="pay-view--cards pay-cards-list">
              {payments.map((payment) => {
                const status         = getStatusBadge(payment.status_code)
                const invoiceLoading = downloadingInvoices.has(payment.id)
                return (
                  <div key={payment.id} className="pay-card">
                    <div className="pay-card-top">
                      <span className="pay-td--id">#{payment.id}</span>
                      <span className={`pay-badge ${status.cls}`}>
                        {getStatusIcon(payment.status_code)} {status.label}
                      </span>
                    </div>

                    <div className="pay-card-member">
                      <span className="pay-member-name">{payment.member_name}</span>
                      <span className="pay-member-id">{payment.student_id}</span>
                    </div>

                    <div className="pay-card-body">
                      <div className="pay-card-row">
                        <span className="pay-card-label">Amount</span>
                        <span className="pay-amount">{formatCurrency(payment.paid_amount)}</span>
                      </div>
                      <div className="pay-card-row">
                        <span className="pay-card-label">Type</span>
                        <span className="pay-card-value">{payment.type}</span>
                      </div>
                      <div className="pay-card-row">
                        <span className="pay-card-label">Method</span>
                        <span className="pay-card-value">{payment.method}</span>
                      </div>
                      <div className="pay-card-row">
                        <span className="pay-card-label">Date</span>
                        <span className="pay-card-value">{payment.date}</span>
                      </div>
                    </div>

                    <div className="pay-actions-cell pay-actions-cell--card">
                      <button
                        className="pay-btn-action pay-btn-action--view"
                        onClick={() => navigate(`/admin/payments/${payment.id}`)}
                        title="View payment details"
                      >
                        {Icons.view} View
                      </button>
                      <button
                        className="pay-btn-action pay-btn-action--invoice"
                        onClick={() => handleDownloadInvoice(payment)}
                        disabled={invoiceLoading}
                        title="Download invoice PDF"
                      >
                        {invoiceLoading ? '⏳' : Icons.invoice}
                        {invoiceLoading ? 'Generating…' : 'Invoice'}
                      </button>
                      <button
                        className="pay-btn-action pay-btn-action--status"
                        onClick={() => handleStatusClick(payment)}
                        title="Update payment status"
                      >
                        {Icons.edit} Status
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* ── Pagination (outside scroll, always full-width) ── */}
        {!loading && payments.length > 0 && (
          <div className="pay-pagination-wrap">
            <div className="pay-pagination-info">
              Showing{' '}
              <strong>{(pagination.current_page - 1) * pagination.per_page + 1}</strong>
              {' '}–{' '}
              <strong>{Math.min(pagination.current_page * pagination.per_page, pagination.total)}</strong>
              {' '}of{' '}
              <strong>{pagination.total}</strong> payments
            </div>
            <div className="pay-pagination">
              <button
                className="pay-page-btn"
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page === 1}
                aria-label="Previous page"
              >
                {Icons.chevronLeft}
              </button>

              {pageNums.map(pageNum => (
                <button
                  key={pageNum}
                  className={`pay-page-btn${pagination.current_page === pageNum ? ' pay-page-btn--active' : ''}`}
                  onClick={() => handlePageChange(pageNum)}
                  aria-current={pagination.current_page === pageNum ? 'page' : undefined}
                >
                  {pageNum}
                </button>
              ))}

              {pagination.last_page > 7 && pagination.current_page < pagination.last_page - 3 && (
                <span className="pay-pagination-ellipsis">…</span>
              )}

              <button
                className="pay-page-btn"
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page === pagination.last_page}
                aria-label="Next page"
              >
                {Icons.chevronRight}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Status Update Modal ─────────────────────────────────────────────── */}
      {showStatusModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="pay-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Update Payment Status</h3>
              <button className="modal-close" onClick={() => setShowStatusModal(false)} aria-label="Close">×</button>
            </div>

            <div className="modal-form">
              <p className="pay-modal-desc">
                Updating status for payment <strong>#{selectedPayment.id}</strong> —{' '}
                <strong>{selectedPayment.member_name}</strong>
              </p>

              <div className="form-group">
                <label>Status</label>
                <select value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                  <option value="0">⏳ Pending</option>
                  <option value="1">🔄 Processing</option>
                  <option value="2">✅ Completed</option>
                  <option value="3">❌ Failed</option>
                  <option value="4">🚫 Cancelled</option>
                </select>
              </div>

              <div className="form-group">
                <label>Note <span className="pay-optional">(optional)</span></label>
                <textarea
                  rows={3}
                  value={statusNote}
                  onChange={e => setStatusNote(e.target.value)}
                  placeholder="Add a note about this status change…"
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setShowStatusModal(false)}
                  disabled={updatingStatus}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleUpdateStatus}
                  disabled={updatingStatus}
                >
                  {updatingStatus ? <><span className="btn-spinner" /> Updating…</> : 'Update Status'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PaymentsPage