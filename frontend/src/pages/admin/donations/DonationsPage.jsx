// src/pages/admin/donations/DonationsPage.jsx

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
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  export: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
}

const DonationsPage = () => {
  const navigate = useNavigate()
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [selectedDonation, setSelectedDonation] = useState(null)
  const [newStatus, setNewStatus] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const [filters, setFilters] = useState({
    search: '',
    status: '',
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
  })

  // ─── Status Badge Helper ────────────────────────────────────────────────────

  const getStatusBadge = (statusCode) => {
    const statuses = {
      0: { label: 'Processing', class: 'badge-warning' },
      1: { label: 'Completed', class: 'badge-success' },
      2: { label: 'Failed', class: 'badge-danger' },
      3: { label: 'Cancelled', class: 'badge-secondary' },
    }
    return statuses[statusCode] || { label: 'Unknown', class: 'badge-secondary' }
  }

  const getStatusIcon = (statusCode) => {
    const icons = {
      0: '⏳',
      1: '✅',
      2: '❌',
      3: '🚫',
    }
    return icons[statusCode] || '❓'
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
      const response = await adminApi.getDonationStats()
      if (response.data?.success) {
        setStats(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }, [])

  const fetchDonations = useCallback(async () => {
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

      const response = await adminApi.getDonations(params)

      if (response.data?.success) {
        const donationsData = response.data?.data?.data || []
        setDonations(donationsData)
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page: response.data?.data?.last_page || 1,
          total: response.data?.data?.total || 0,
          per_page: response.data?.data?.per_page || 20,
        })

        const filtersData = response.data?.data?.filters || response.data?.filters || {}
        setFilterOptions({
          statuses: filtersData.statuses || [],
        })
        
        fetchStats()
      }
    } catch (error) {
      console.error('Failed to fetch donations:', error)
      toast.error('Failed to fetch donations')
    } finally {
      setLoading(false)
    }
  }, [pagination.current_page, pagination.per_page, filters, fetchStats])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  useEffect(() => {
    fetchDonations()
  }, [fetchDonations])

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

  const handleUpdateStatus = async () => {
    if (!selectedDonation) return

    setUpdatingStatus(true)
    try {
      await adminApi.updateDonationStatus(selectedDonation.id, {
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
      setSelectedDonation(null)
      setNewStatus('')
      fetchDonations()
      fetchStats()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update donation status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleDelete = async (donation) => {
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
        fetchDonations()
        fetchStats()
      } catch (error) {
        toast.error('Failed to delete donation')
      }
    }
  }

  const handleExport = async () => {
    try {
      const params = new URLSearchParams()
      
      Object.keys(filters).forEach(key => {
        if (filters[key] && filters[key] !== '') {
          params.append(key, filters[key])
        }
      })

      const response = await adminApi.exportDonations(params)
      
      const blob = new Blob([response.data], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `donations_export_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success('Export started successfully')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export donations')
    }
  }

  const handleStatusClick = (donation) => {
    setSelectedDonation(donation)
    setNewStatus(String(donation.status_code))
    setShowStatusModal(true)
  }

  const hasActiveFilters = Object.values(filters).some(v => v && v !== '')

  return (
    <div className="donations-page">
      <style>{`
        .donations-page {
          padding: 24px;
          max-width: 1400px;
          margin: 0 auto;
          font-family: 'Ubuntu Sans', sans-serif;
          box-sizing: border-box;
          overflow-x: hidden;
          width: 100%;
        }

        .donations-page *,
        .donations-page *::before,
        .donations-page *::after {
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

        .btn:hover {
          transform: translateY(-1px);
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

        .btn-outline {
          background: transparent;
          color: #b45f06;
          border: 1.5px solid #b45f06;
        }
        .btn-outline:hover {
          background: var(--accent-dim);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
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
          flex: 1 1 180px;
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
          min-width: 900px;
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

        .btn-status { background: color-mix(in srgb, #b45f06 8%, transparent); color: #b45f06; }
        .btn-status:hover { background: color-mix(in srgb, #b45f06 16%, transparent); }

        .btn-delete { background: color-mix(in srgb, var(--danger) 8%, transparent); color: var(--danger); }
        .btn-delete:hover { background: color-mix(in srgb, var(--danger) 16%, transparent); }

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

        /* ─── Responsive Breakpoints ─────────────────────────────────────── */

        @media (max-width: 1024px) {
          .stats-grid { grid-template-columns: repeat(3, 1fr); }
        }

        @media (max-width: 768px) {
          .donations-page { padding: 16px; }
          .page-header { flex-direction: column; align-items: stretch; }
          .page-header-left h1 { font-size: 22px; }
          .page-header-actions { flex-direction: column; width: 100%; }
          .page-header-actions .btn { width: 100%; justify-content: center; }
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .filters-row { flex-direction: column; align-items: stretch; }
          .filter-group { width: 100%; flex: none; }
          .filter-actions { width: 100%; margin-left: 0; }
          .filter-actions .btn-clear { width: 100%; justify-content: center; }
          .pagination-wrap { flex-direction: column; text-align: center; }
          .pagination { flex-wrap: wrap; justify-content: center; }
          .actions-cell { flex-direction: row; }
          .btn-action { justify-content: center; }
          .modal-content { padding: 20px; width: 92%; max-height: 85vh; overflow-y: auto; }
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
          .modal-content { padding: 16px; }
        }

        @media (max-width: 360px) {
          .donations-page { padding: 12px; }
        }
      `}</style>

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1>Donation Management</h1>
          <p>Track and manage all donations</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-outline" onClick={handleExport}>
            {Icons.export} Export
          </button>
          <button className="btn btn-secondary" onClick={fetchDonations}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">Total Donations</div>
            <div className="stat-amount">{formatCurrency(stats.total_amount)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.processing}</div>
            <div className="stat-label">⏳ Processing</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.completed}</div>
            <div className="stat-label">✅ Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.failed}</div>
            <div className="stat-label">❌ Failed</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.cancelled}</div>
            <div className="stat-label">🚫 Cancelled</div>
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
              placeholder="Search by name, email..."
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
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : donations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🤝</div>
              <h3>No donations found</h3>
              <p>{hasActiveFilters ? 'Try adjusting your filters' : 'No donations have been recorded yet'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Donor</th>
                  <th>Amount</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((donation) => {
                  const status = getStatusBadge(donation.status_code)
                  return (
                    <tr key={donation.id}>
                      <td data-label="ID">#{donation.id}</td>
                      <td data-label="Donor" style={{ fontWeight: 600 }}>{donation.name}</td>
                      <td data-label="Amount" style={{ fontWeight: 700, color: '#b45f06' }}>
                        {formatCurrency(donation.amount)}
                      </td>
                      <td data-label="Email">{donation.email || 'N/A'}</td>
                      <td data-label="Phone">{donation.phone || 'N/A'}</td>
                      <td data-label="Status">
                        <span className={`badge ${status.class}`}>
                          {getStatusIcon(donation.status_code)} {status.label}
                        </span>
                      </td>
                      <td data-label="Date">{donation.date}</td>
                      <td data-label="Actions">
                        <div className="actions-cell">
                          <button
                            className="btn-action btn-view"
                            onClick={() => navigate(`/admin/donations/${donation.id}`)}
                          >
                            {Icons.view} View
                          </button>
                          <button
                            className="btn-action btn-status"
                            onClick={() => handleStatusClick(donation)}
                          >
                            {Icons.edit} Status
                          </button>
                          <button
                            className="btn-action btn-delete"
                            onClick={() => handleDelete(donation)}
                          >
                            🗑️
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
        {!loading && donations.length > 0 && (
          <div className="pagination-wrap">
            <div className="pagination-info">
              Showing <strong>{(pagination.current_page - 1) * pagination.per_page + 1}</strong> to{' '}
              <strong>{Math.min(pagination.current_page * pagination.per_page, pagination.total)}</strong> of{' '}
              <strong>{pagination.total}</strong> donations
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
                <span style={{ padding: '0 4px', color: '#7a8a82' }}>…</span>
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

      {/* Status Update Modal */}
      {showStatusModal && selectedDonation && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Update Donation Status</h3>
            <p>
              Update status for donation <strong>#{selectedDonation.id}</strong> from{' '}
              <strong>{selectedDonation.name}</strong>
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

export default DonationsPage