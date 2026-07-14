// src/pages/admin/members/BlockedMembersPage.jsx

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'
export const T = {
  border: "rgba(15,42,30,0.08)",
};
// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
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
  unblock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12h8" />
    </svg>
  ),
  delete: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  expand: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
}

const BlockedMembersPage = () => {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedRows, setExpandedRows] = useState(new Set())
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
  })

  // ─── Fetch Members ──────────────────────────────────────────────────────────
  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.current_page,
        per_page: pagination.per_page,
        blocked: 1,
      })

      if (search) {
        params.append('search', search)
      }

      const response = await adminApi.getMembers(params)

      if (response.data?.success) {
        const membersData = response.data?.data?.data || []
        setMembers(membersData)
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page: response.data?.data?.last_page || 1,
          total: response.data?.data?.total || 0,
          per_page: response.data?.data?.per_page || 20,
        })
      }
    } catch (error) {
      console.error('Failed to load blocked members:', error)
      toast.error('Failed to load blocked members')
    } finally {
      setLoading(false)
    }
  }, [pagination.current_page, pagination.per_page, search])

  useEffect(() => {
    fetchMembers()
  }, [fetchMembers])

  // ─── Handlers ──────────────────────────────────────────────────────────────
  const handleSearch = (e) => {
    e.preventDefault()
    setPagination(prev => ({ ...prev, current_page: 1 }))
    fetchMembers()
  }

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.last_page) return
    setPagination(prev => ({ ...prev, current_page: page }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleRowExpand = (id) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const handleUnblock = async (id, name) => {
    const result = await Swal.fire({
      title: 'Unblock Member',
      html: `Are you sure you want to unblock <strong>${name}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0e9f6e',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, Unblock',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      try {
        await adminApi.unblockMember(id)
        await Swal.fire({
          title: 'Unblocked!',
          text: `${name} has been unblocked successfully.`,
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        fetchMembers()
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to unblock member. Please try again.',
          icon: 'error',
          confirmButtonColor: '#e02424',
        })
      }
    }
  }

  const handleDelete = async (member) => {
    const result = await Swal.fire({
      title: 'Delete Member',
      html: `
        Are you sure you want to delete <strong>${member.name}</strong>?
        <br><br>
        <span style="color: #e02424; font-size: 13px;">
          ⚠️ This action cannot be undone. All associated data will be removed.
        </span>
      `,
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: '#e02424',
      cancelButtonColor: '#6b7280',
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
        fetchMembers()
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete member. Please try again.',
          icon: 'error',
          confirmButtonColor: '#e02424',
        })
      }
    }
  }

  // ─── Helper Functions ──────────────────────────────────────────────────────
  const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  }

  const getStatusBadge = (member) => {
    if (member.is_blocked) return { label: 'Blocked', cls: 'badge-danger' }
    if (!member.is_approved) return { label: 'Pending', cls: 'badge-warning' }
    if (!member.is_active) return { label: 'Inactive', cls: 'badge-secondary' }
    if (member.membership_status_code === 0) return { label: 'Expired', cls: 'badge-danger' }
    if (member.membership_status_code === -1) return { label: 'Pending Payment', cls: 'badge-warning' }
    return { label: 'Active', cls: 'badge-success' }
  }

  const getStatusIcon = (member) => {
    if (member.is_blocked) return '🚫'
    if (!member.is_approved) return '⏳'
    if (member.membership_status_code === 1) return '✅'
    if (member.membership_status_code === 0) return '⏰'
    return '📌'
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="blocked-members-page">
      <style>{`
        /* ─── Page Container ─────────────────────────────────── */
        .blocked-members-page {
          --bg-page: var(--bg-page, #f8fafc);
          --bg-card: var(--bg-card, #ffffff);
          --bg-input: var(--bg-input, #f1f5f9);
          --border: var(${T.border}, #d1d5db);
          --txt-primary: var(--txt-primary, #0f172a);
          --txt-secondary: var(--txt-secondary, #334155);
          --txt-muted: var(--txt-muted, #94a3b8);
          --accent: var(--accent, #6366f1);
          --accent-dim: var(--accent-dim, #ede9fe);
          --success: var(--success, #0e9f6e);
          --danger: var(--danger, #ef4444);
          --warning: var(--warning, #d97706);
          --shadow-card: 0 4px 24px rgba(0,0,0,0.06);
          --radius: 0.75rem;
          font-family: 'Ubuntu Sans', system-ui, sans-serif;
          color: var(--txt-primary);
          background: var(--bg-page);
          padding: 0;
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
          box-sizing: border-box;
        }
        .blocked-members-page *,
        .blocked-members-page *::before,
        .blocked-members-page *::after {
          box-sizing: border-box;
        }

        /* ─── Header ─────────────────────────────────────────── */
        .blocked-members-page .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
          gap: 1rem;
          min-width: 0;
        }
        .blocked-members-page .page-header h2 {
          margin: 0 0 0.25rem;
          font-size: clamp(1.1rem, 1rem + 1vw, 1.5rem);
          font-weight: 700;
          color: var(--txt-primary);
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.6rem;
        }
        .blocked-members-page .badge-count {
          background: var(--danger);
          color: #fff;
          padding: 0.1rem 0.75rem;
          border-radius: 99px;
          font-size: 0.875rem;
          font-weight: 700;
          line-height: 1.6;
        }
        .blocked-members-page .text-muted {
          color: var(--txt-secondary);
          font-size: 0.875rem;
          margin: 0;
        }
        .blocked-members-page .page-header-actions {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
          flex-shrink: 0;
        }

        /* ─── Buttons ────────────────────────────────────────── */
        .blocked-members-page .btn-primary {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          color: #fff;
          padding: 0.5rem 1.1rem;
          border-radius: 0.5rem;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          font-size: 0.875rem;
          transition: opacity 0.2s;
          white-space: nowrap;
          min-height: 2.5rem;
        }
        .blocked-members-page .btn-primary:hover { opacity: 0.88; }
        .blocked-members-page .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }

        .blocked-members-page .btn-outline {
          background: transparent;
          border: 1.5px solid var(--border);
          color: var(--txt-primary);
          padding: 0.5rem 1rem;
          border-radius: 0.5rem;
          font-weight: 600;
          cursor: pointer;
          font-size: 0.875rem;
          transition: background 0.15s, border-color 0.15s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          min-height: 2.5rem;
          white-space: nowrap;
        }
        .blocked-members-page .btn-outline:hover {
          background: var(--bg-hover);
          border-color: var(--accent);
        }

        /* ─── Search Bar ────────────────────────────────────── */
        .blocked-members-page .search-bar {
          margin-bottom: 1.25rem;
        }
        .blocked-members-page .search-form {
          display: flex;
          gap: 0.75rem;
          align-items: center;
          flex-wrap: wrap;
          min-width: 0;
          width: 100%;
        }
        .blocked-members-page .search-wrapper {
          position: relative;
          width: 100%;
          max-width: 380px;
          flex: 1 1 260px;
        }
        .blocked-members-page .search-submit {
          flex: 0 0 auto;
        }
        .blocked-members-page .search-icon {
          position: absolute;
          left: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          font-size: 0.875rem;
          pointer-events: none;
          color: var(--txt-muted);
        }
        .blocked-members-page .search-input {
          width: 100%;
          padding: 0.5rem 0.75rem 0.5rem 2.25rem;
          border: 1.5px solid var(--border);
          border-radius: 0.5rem;
          background: var(--bg-input);
          color: var(--txt-primary);
          font-size: 0.875rem;
          outline: none;
          transition: border-color 0.15s;
        }
        .blocked-members-page .search-input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
        }

        /* ─── Table ──────────────────────────────────────────── */
        .blocked-members-page .table-wrap {
          border: 1.5px solid var(--border);
          border-radius: var(--radius);
          overflow: hidden;
          background: var(--bg-card);
          overflow-x: auto;
          margin-bottom: 1.25rem;
        }
        .blocked-members-page .table-scroll {
          overflow-x: auto;
        }
        .blocked-members-page table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
          min-width: 700px;
        }
        .blocked-members-page thead {
          background: var(--bg-hover);
          border-bottom: 1.5px solid var(--border);
        }
        .blocked-members-page th {
          padding: 0.75rem 1rem;
          text-align: left;
          font-weight: 600;
          font-size: 0.8rem;
          color: var(--txt-secondary);
          text-transform: uppercase;
          letter-spacing: 0.04em;
          white-space: nowrap;
        }
        .blocked-members-page td {
          padding: 0.75rem 1rem;
          vertical-align: middle;
          border-bottom: 1px solid var(--border);
          color: var(--txt-primary);
        }
        .blocked-members-page tbody tr:last-child td {
          border-bottom: none;
        }
        .blocked-members-page tbody tr:hover {
          background: var(--bg-hover);
        }

        /* Column widths */
        .blocked-members-page .col-expand { width: 36px; min-width: 36px; padding: 0.5rem 0.5rem 0.5rem 0.75rem !important; }
        .blocked-members-page .col-member { min-width: 200px; }
        .blocked-members-page .col-batch { min-width: 140px; }
        .blocked-members-page .col-status { width: 130px; min-width: 130px; white-space: nowrap; }
        .blocked-members-page .col-actions { width: 145px; min-width: 145px; }

        /* Member cell */
        .blocked-members-page .member-cell {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          min-width: 0;
        }
        .blocked-members-page .member-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.8125rem;
          color: #fff;
          flex-shrink: 0;
          overflow: hidden;
          background: var(--accent);
        }
        .blocked-members-page .member-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .blocked-members-page .member-info {
          display: flex;
          flex-direction: column;
          min-width: 0;
          flex: 1 1 auto;
        }
        .blocked-members-page .member-name {
          font-weight: 600;
          color: var(--txt-primary);
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .blocked-members-page .member-email {
          font-size: 0.75rem;
          color: var(--txt-muted);
          overflow-wrap: anywhere;
          word-break: break-word;
        }

        /* Badges */
        .blocked-members-page .badge {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.2rem 0.625rem;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }
        .blocked-members-page .badge-success {
          background: rgba(14, 159, 110, 0.1);
          color: #0e9f6e;
        }
        .blocked-members-page .badge-warning {
          background: rgba(217, 119, 6, 0.1);
          color: #d97706;
        }
        .blocked-members-page .badge-danger {
          background: rgba(224, 36, 36, 0.1);
          color: #e02424;
        }
        .blocked-members-page .badge-secondary {
          background: rgba(148, 163, 184, 0.1);
          color: var(--txt-muted);
        }

        /* Action buttons (icon style matching News) */
        .blocked-members-page .icon-btn {
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 0.375rem;
          width: 2.25rem;
          height: 2.25rem;
          min-width: 2.25rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 0.9375rem;
          transition: all 0.15s;
          color: var(--txt-primary);
          flex-shrink: 0;
        }
        .blocked-members-page .actions-cell {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          flex-wrap: nowrap;
        }
        .blocked-members-page .icon-btn:hover {
          background: var(--bg-hover);
          border-color: var(--accent);
        }
        .blocked-members-page .icon-btn.unblock-btn:hover {
          background: rgba(14, 159, 110, 0.08);
          border-color: #0e9f6e;
          color: #0e9f6e;
        }
        .blocked-members-page .icon-btn.delete-btn:hover {
          background: rgba(239, 68, 68, 0.08);
          border-color: #ef4444;
          color: #ef4444;
        }

        /* Expand button */
        .blocked-members-page .expand-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: var(--txt-muted);
          transition: transform 0.2s;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }
        .blocked-members-page .expand-btn:hover {
          background: var(--bg-hover);
          color: var(--txt-primary);
        }
        .blocked-members-page .expand-btn.expanded {
          transform: rotate(180deg);
          color: var(--accent);
        }

        /* Expandable row */
        .blocked-members-page .expanded-detail-row td {
          background: var(--bg-input);
          border-bottom: 1.5px solid var(--border);
          padding: 1rem 1.25rem !important;
        }
        .blocked-members-page .expandable-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
          gap: 0.875rem;
          min-width: 0;
        }
        .blocked-members-page .expandable-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .blocked-members-page .expandable-item .value {
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .blocked-members-page .expandable-item .label {
          font-size: 0.6875rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--txt-muted);
        }
        .blocked-members-page .expandable-item .value {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--txt-primary);
        }

        /* ─── Pagination ────────────────────────────────────── */
        .blocked-members-page .pagination-wrap {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 0;
          flex-wrap: wrap;
          gap: 0.75rem;
          min-width: 0;
          width: 100%;
        }
        .blocked-members-page .pagination-info {
          font-size: 0.8125rem;
          color: var(--txt-secondary);
          min-width: 0;
        }
        .blocked-members-page .pagination {
          display: flex;
          gap: 0.25rem;
          align-items: center;
          flex-wrap: wrap;
          min-width: 0;
          max-width: 100%;
        }
        .blocked-members-page .pagination button {
          padding: 0.4rem 0.75rem;
          border: 1px solid var(--border);
          border-radius: 0.375rem;
          background: var(--bg-card);
          cursor: pointer;
          font-size: 0.8125rem;
          color: var(--txt-secondary);
          transition: all 0.15s;
          min-width: 36px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .blocked-members-page .pagination button:hover:not(:disabled):not(.active) {
          background: var(--bg-hover);
          border-color: var(--accent);
          color: var(--accent);
        }
        .blocked-members-page .pagination button.active {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          border-color: transparent;
        }
        .blocked-members-page .pagination button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .blocked-members-page .pagination-ellipsis {
          padding: 0 0.25rem;
          color: var(--txt-muted);
          font-size: 0.875rem;
        }

        /* ─── Loading / Empty ───────────────────────────────── */
        .blocked-members-page .loading-spinner {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 300px;
          width: 100%;
          color: var(--txt-muted);
        }
        .blocked-members-page .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin-bottom: 16px;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .blocked-members-page .empty-state {
          text-align: center;
          padding: 3rem 1.5rem;
          background: var(--bg-card);
          border-radius: var(--radius);
          border: 1px dashed var(--border);
          color: var(--txt-secondary);
          font-size: 0.9375rem;
        }
        .blocked-members-page .empty-state .empty-icon {
          font-size: 3rem;
          display: block;
          margin-bottom: 0.5rem;
        }
        .blocked-members-page .empty-state h3 {
          font-size: 1.125rem;
          font-weight: 700;
          color: var(--txt-primary);
          margin: 0.5rem 0 0.25rem;
        }
        .blocked-members-page .empty-state p {
          margin: 0 0 1rem;
          color: var(--txt-muted);
        }

        /* ─── Responsive ────────────────────────────────────── */

        /* Laptop / small desktop: tighten up spacing a little, layout unchanged */
        @media (max-width: 1024px) {
          .blocked-members-page .col-batch { min-width: 120px; }
          .blocked-members-page table { min-width: 640px; }
        }

        /* Tablet and below: stack the header/search, switch table to cards */
        @media (max-width: 768px) {
          .blocked-members-page .page-header {
            flex-direction: column;
            align-items: stretch;
          }
          .blocked-members-page .page-header-actions {
            width: 100%;
          }
          .blocked-members-page .page-header-actions .btn-outline {
            width: 100%;
          }
          .blocked-members-page .search-wrapper {
            max-width: 100%;
          }
          .blocked-members-page .pagination-wrap {
            flex-direction: column;
            text-align: center;
          }
          .blocked-members-page .pagination-info {
            order: 2;
          }
          .blocked-members-page .pagination {
            order: 1;
            flex-wrap: wrap;
            justify-content: center;
          }

          /* ─ Table → stacked cards ─ */
          .blocked-members-page .table-wrap {
            overflow-x: visible;
          }
          .blocked-members-page .table-scroll {
            overflow-x: visible;
          }
          .blocked-members-page table {
            display: block;
            min-width: 0;
            width: 100%;
            border-collapse: separate;
          }
          .blocked-members-page thead {
            display: none;
          }
          .blocked-members-page tbody {
            display: block;
            width: 100%;
          }
          .blocked-members-page tr {
            display: block;
            width: 100%;
          }
          .blocked-members-page td {
            display: block;
            width: 100%;
          }
          .blocked-members-page tbody tr:not(.expanded-detail-row) {
            display: grid;
            grid-template-columns: 1fr auto;
            grid-template-areas:
              "member expand"
              "batch  batch"
              "status status"
              "actions actions";
            gap: 0.6rem;
            padding: 1rem;
            border-bottom: 1px solid var(--border);
          }
          .blocked-members-page tbody tr:hover {
            background: transparent;
          }
          .blocked-members-page tbody tr:last-child:not(.expanded-detail-row) {
            border-bottom: 1px solid var(--border);
          }
          .blocked-members-page td {
            padding: 0 !important;
            border-bottom: none;
          }
          .blocked-members-page .col-expand { grid-area: expand; align-self: start; }
          .blocked-members-page .col-member { grid-area: member; min-width: 0; }
          .blocked-members-page .col-batch {
            grid-area: batch;
            display: flex !important;
            flex-direction: column;
            padding-left: calc(36px + 0.75rem) !important;
          }
          .blocked-members-page .col-status {
            grid-area: status;
            width: auto;
            padding-left: calc(36px + 0.75rem) !important;
          }
          .blocked-members-page .col-actions {
            grid-area: actions;
            width: auto;
            padding-left: calc(36px + 0.75rem) !important;
          }
          .blocked-members-page .col-batch::before,
          .blocked-members-page .col-status::before {
            content: attr(data-label);
            display: block;
            font-size: 0.6875rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--txt-muted);
            margin-bottom: 0.2rem;
          }
          .blocked-members-page .member-cell {
            align-items: flex-start;
          }

          /* ─ Expanded detail row as a full-width card panel ─ */
          .blocked-members-page .expanded-detail-row {
            border-bottom: 1px solid var(--border);
          }
          .blocked-members-page .expanded-detail-row td {
            padding: 1rem !important;
          }
          .blocked-members-page .expandable-grid {
            grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          }
        }

        /* Small phones */
        @media (max-width: 480px) {
          .blocked-members-page .page-header h2 {
            font-size: 1.2rem;
          }
          .blocked-members-page .search-form {
            flex-direction: column;
            align-items: stretch;
          }
          .blocked-members-page .search-wrapper {
            flex: 1 1 auto;
          }
          .blocked-members-page .search-submit {
            width: 100%;
          }
          .blocked-members-page .expandable-grid {
            grid-template-columns: 1fr 1fr;
          }
          .blocked-members-page .pagination button {
            min-width: 32px;
            padding: 0.3rem 0.55rem;
            font-size: 0.75rem;
          }
          .blocked-members-page .actions-cell {
            gap: 0.5rem;
          }
        }

        /* Very small phones */
        @media (max-width: 360px) {
          .blocked-members-page .col-batch,
          .blocked-members-page .col-status,
          .blocked-members-page .col-actions {
            padding-left: 0 !important;
          }
          .blocked-members-page .expandable-grid {
            grid-template-columns: 1fr;
          }
          .blocked-members-page .empty-state {
            padding: 2rem 1rem;
          }
          .blocked-members-page .loading-spinner {
            min-height: 220px;
          }
        }
      `}</style>

      {/* ─── Page Header ────────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>
            Blocked Members
            <span className="badge-count">{pagination.total}</span>
          </h2>
          <p className="text-muted">View and manage members who are currently blocked.</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-outline" onClick={() => navigate('/admin/members')}>
            ← All Members
          </button>
        </div>
      </div>

      {/* ─── Search Bar ──────────────────────────────────────────────────────── */}
      <div className="search-bar">
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-wrapper">
            <span className="search-icon">{Icons.search}</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search blocked members by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary search-submit">Search</button>
        </form>
      </div>

      {/* ─── Table ───────────────────────────────────────────────────────────── */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : members.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🚫</span>
              <h3>No blocked members</h3>
              <p>All members are currently active and not blocked.</p>
              <button className="btn-outline" onClick={() => navigate('/admin/members')}>
                View All Members
              </button>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th className="col-expand"></th>
                  <th className="col-member">Member</th>
                  <th className="col-batch">Batch / Degree</th>
                  <th className="col-status">Status</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const status = getStatusBadge(member)
                  const initials = getInitials(member.name)
                  const isExpanded = expandedRows.has(member.id)
                  const avatarColor = `hsl(${(member.id * 37) % 360}, 70%, 50%)`

                  return (
                    <React.Fragment key={member.id}>
                      <tr>
                        <td className="col-expand">
                          <button
                            className={`expand-btn${isExpanded ? ' expanded' : ''}`}
                            onClick={() => toggleRowExpand(member.id)}
                            title="Expand details"
                          >
                            {Icons.expand}
                          </button>
                        </td>
                        <td className="col-member" data-label="Member">
                          <div className="member-cell">
                            <div
                              className="member-avatar"
                              style={{
                                background: member.profile_pic ? 'transparent' : avatarColor,
                              }}
                            >
                              {member.profile_pic ? (
                                <img
                                  src={member.profile_pic}
                                  alt={member.name}
                                  onError={(e) => {
                                    e.target.style.display = 'none'
                                    const parent = e.target.parentElement
                                    parent.style.background = avatarColor
                                    parent.textContent = initials
                                  }}
                                />
                              ) : (
                                initials
                              )}
                            </div>
                            <div className="member-info">
                              <span className="member-name">{member.name}</span>
                              <span className="member-email">{member.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="col-batch" data-label="Batch / Degree">
                          <span className="member-name">{member.batch || '—'}</span>
                          <span className="member-email">{member.degree || '—'}</span>
                        </td>
                        <td className="col-status" data-label="Status">
                          <span className={`badge ${status.cls}`}>
                            {getStatusIcon(member)} {status.label}
                          </span>
                        </td>
                        <td className="col-actions" data-label="Actions">
                          <div className="actions-cell">
                            <button
                              className="icon-btn"
                              onClick={() => navigate(`/admin/members/${member.id}`)}
                              title="View"
                            >
                              {Icons.view}
                            </button>
                            <button
                              className="icon-btn unblock-btn"
                              onClick={() => handleUnblock(member.id, member.name)}
                              title="Unblock"
                            >
                              {Icons.unblock}
                            </button>
                            <button
                              className="icon-btn delete-btn"
                              onClick={() => handleDelete(member)}
                              title="Delete"
                            >
                              {Icons.delete}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="expanded-detail-row">
                          <td colSpan="5">
                            <div className="expandable-grid">
                              <div className="expandable-item">
                                <span className="label">Phone</span>
                                <span className="value">{member.mobile || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Gender</span>
                                <span className="value">{member.gender || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Date of Birth</span>
                                <span className="value">{member.dob || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Blood Group</span>
                                <span className="value">{member.blood_group || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Membership Type</span>
                                <span className="value">{member.membership_type || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Expiry Date</span>
                                <span className="value">{member.expiry_date || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Registration Date</span>
                                <span className="value">{member.registration_date?.split(' ')[0] || 'N/A'}</span>
                              </div>
                              <div className="expandable-item">
                                <span className="label">Blocked Since</span>
                                <span className="value">{member.updated_at?.split(' ')[0] || 'N/A'}</span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* ─── Pagination ────────────────────────────────────────────────────── */}
        {!loading && members.length > 0 && (
          <div className="pagination-wrap">
            <div className="pagination-info">
              Showing <strong>{(pagination.current_page - 1) * pagination.per_page + 1}</strong> to{' '}
              <strong>{Math.min(pagination.current_page * pagination.per_page, pagination.total)}</strong> of{' '}
              <strong>{pagination.total}</strong> blocked members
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
                <span className="pagination-ellipsis">…</span>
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

export default BlockedMembersPage