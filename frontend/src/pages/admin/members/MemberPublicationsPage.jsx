// src/pages/admin/members/MemberPublicationsPage.jsx

import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'
export const T = {
  border: "rgba(15,42,30,0.08)",
};
// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  back: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  ),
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
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  download: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  delete: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  pdf: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  file: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <polyline points="13 2 13 9 20 9" />
    </svg>
  ),
}

// ─── Helper Components ──────────────────────────────────────────────────────
function MpPagination({ pagination, onPageChange }) {
  const { current_page, last_page, total, per_page } = pagination
  if (total === 0) return null

  const pages = []
  for (let i = 0; i < Math.min(last_page, 7); i++) {
    let p
    if (last_page <= 7) p = i + 1
    else if (current_page <= 4) p = i + 1
    else if (current_page >= last_page - 3) p = last_page - 6 + i
    else p = current_page - 3 + i
    pages.push(p)
  }

  return (
    <div className="mp-pagination-wrap">
      <div className="mp-pagination-info">
        Showing <strong>{(current_page - 1) * per_page + 1}</strong> to{' '}
        <strong>{Math.min(current_page * per_page, total)}</strong> of{' '}
        <strong>{total}</strong> publications
      </div>
      <div className="mp-pagination">
        <button onClick={() => onPageChange(current_page - 1)} disabled={current_page === 1}>
          {Icons.chevronLeft}
        </button>
        {pages.map((p) => (
          <button
            key={p}
            className={current_page === p ? 'active' : ''}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        {last_page > 7 && current_page < last_page - 3 && (
          <span className="mp-pagination-ellipsis">…</span>
        )}
        <button
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page === last_page}
        >
          {Icons.chevronRight}
        </button>
      </div>
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────
const MemberPublicationsPage = () => {
  const navigate = useNavigate()
  const [publications, setPublications] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
  })

  useEffect(() => {
    fetchPublications()
  }, [pagination.current_page, search])

  const fetchPublications = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.current_page,
        per_page: pagination.per_page,
        search,
      })
      const response = await adminApi.getMemberPublications(params)
      if (response.data?.success) {
        setPublications(response.data?.data?.data || [])
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page: response.data?.data?.last_page || 1,
          total: response.data?.data?.total || 0,
          per_page: response.data?.data?.per_page || 20,
        })
      }
    } catch {
      toast.error('Failed to load publications')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPagination((prev) => ({ ...prev, current_page: 1 }))
    fetchPublications()
  }

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.last_page) return
    setPagination((prev) => ({ ...prev, current_page: page }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (publication) => {
    const result = await Swal.fire({
      title: 'Delete Publication',
      html: `
        Delete <strong>${publication.file_name}</strong>?
        <br><span style="color: var(--txt-muted, #94a3b8); font-size: 13px;">
          By: ${publication.member_name}
        </span>
        <br><br>
        <span style="color: var(--danger, #e02424); font-size: 13px;">
          ⚠️ This cannot be undone.
        </span>
      `,
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: 'var(--danger, #e02424)',
      cancelButtonColor: 'var(--muted, #6b7280)',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      try {
        await adminApi.deleteMemberPublication(publication.id)
        await Swal.fire({
          title: 'Deleted!',
          text: 'Publication deleted.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        })
        fetchPublications()
      } catch {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete publication.',
          icon: 'error',
          confirmButtonColor: 'var(--danger, #e02424)',
        })
      }
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const getFileIcon = (filename) => {
    const ext = filename?.split('.').pop()?.toLowerCase()
    if (ext === 'pdf') return Icons.pdf
    return Icons.file
  }

  const getFileTypeLabel = (filename) => {
    const ext = filename?.split('.').pop()?.toLowerCase()
    const map = {
      pdf: 'PDF',
      doc: 'Word',
      docx: 'Word',
      ppt: 'PowerPoint',
      pptx: 'PowerPoint',
      rtf: 'Rich Text',
    }
    return map[ext] || (ext?.toUpperCase() || 'File')
  }

  const getFileBadgeClass = (filename) => {
    const ext = filename?.split('.').pop()?.toLowerCase()
    if (ext === 'pdf') return 'badge-danger'
    if (['doc', 'docx'].includes(ext)) return 'badge-success'
    if (['ppt', 'pptx'].includes(ext)) return 'badge-warning'
    return 'badge-secondary'
  }

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A'

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="mp-page">
      <style>{`
        /* ─── Page Container ─────────────────────────────────── */
        .mp-page {
          --bg-page: var(--bg-page, #f8fafc);
          --bg-card: var(--bg-card, #ffffff);
          --bg-input: var(--bg-input, #f1f5f9);
          --bg-hover: var(--bg-hover, #f1f5f9);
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
          max-width: 1400px;
          margin: 0 auto;
        }

        /* ─── Header ─────────────────────────────────────────── */
        .mp-page .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
          gap: 1rem;
        }
        .mp-page .page-header h2 {
          margin: 0 0 0.25rem;
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--txt-primary);
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .mp-page .text-muted {
          color: var(--txt-secondary);
          font-size: 0.875rem;
          margin: 0;
        }
        .mp-page .page-header-actions {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
        }

        /* ─── Buttons ────────────────────────────────────────── */
        .mp-page .btn-primary {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          color: #fff;
          padding: 0.5rem 1.1rem;
          border-radius: 0.5rem;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.875rem;
          transition: opacity 0.2s;
          white-space: nowrap;
        }
        .mp-page .btn-primary:hover { opacity: 0.88; }
        .mp-page .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }

        .mp-page .btn-outline {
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
          gap: 0.4rem;
        }
        .mp-page .btn-outline:hover {
          background: var(--bg-hover);
          border-color: var(--accent);
        }

        /* ─── Search Bar ────────────────────────────────────── */
        .mp-page .search-bar {
          margin-bottom: 1.25rem;
        }
        .mp-page .search-wrapper {
          position: relative;
          max-width: 380px;
        }
        .mp-page .search-icon {
          position: absolute;
          left: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          font-size: 0.875rem;
          pointer-events: none;
          color: var(--txt-muted);
        }
        .mp-page .search-input {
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
        .mp-page .search-input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
        }

        /* ─── Table ──────────────────────────────────────────── */
        .mp-page .table-wrap {
          border: 1.5px solid var(--border);
          border-radius: var(--radius);
          overflow: hidden;
          background: var(--bg-card);
          overflow-x: auto;
          margin-bottom: 1.25rem;
        }
        .mp-page .table-scroll {
          overflow-x: auto;
        }
        .mp-page table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
          min-width: 700px;
        }
        .mp-page thead {
          background: var(--bg-hover);
          border-bottom: 1.5px solid var(--border);
        }
        .mp-page th {
          padding: 0.75rem 1rem;
          text-align: left;
          font-weight: 600;
          font-size: 0.8rem;
          color: var(--txt-secondary);
          text-transform: uppercase;
          letter-spacing: 0.04em;
          white-space: nowrap;
        }
        .mp-page td {
          padding: 0.75rem 1rem;
          vertical-align: middle;
          border-bottom: 1px solid var(--border);
          color: var(--txt-primary);
        }
        .mp-page tbody tr:last-child td {
          border-bottom: none;
        }
        .mp-page tbody tr:hover {
          background: var(--bg-hover);
        }

        /* Badges */
        .mp-page .badge {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          padding: 0.2rem 0.625rem;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }
        .mp-page .badge-success {
          background: rgba(14, 159, 110, 0.1);
          color: #0e9f6e;
        }
        .mp-page .badge-warning {
          background: rgba(217, 119, 6, 0.1);
          color: #d97706;
        }
        .mp-page .badge-danger {
          background: rgba(224, 36, 36, 0.1);
          color: #e02424;
        }
        .mp-page .badge-secondary {
          background: rgba(148, 163, 184, 0.1);
          color: var(--txt-muted);
        }

        /* Action buttons (icon style matching News) */
        .mp-page .icon-btn {
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 0.375rem;
          width: 2rem;
          height: 2rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 0.9375rem;
          transition: all 0.15s;
          color: var(--txt-primary);
          margin-right: 3px;
        }
        .mp-page .icon-btn:hover {
          background: var(--bg-hover);
          border-color: var(--accent);
        }
        .mp-page .icon-btn.view-btn:hover {
          background: rgba(99, 102, 241, 0.08);
          border-color: var(--accent);
          color: var(--accent);
        }
        .mp-page .icon-btn.download-btn:hover {
          background: rgba(14, 159, 110, 0.08);
          border-color: #0e9f6e;
          color: #0e9f6e;
        }
        .mp-page .icon-btn.delete-btn:hover {
          background: rgba(239, 68, 68, 0.08);
          border-color: #ef4444;
          color: #ef4444;
        }

        /* ─── Pagination ────────────────────────────────────── */
        .mp-page .pagination-wrap {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 0;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .mp-page .pagination-info {
          font-size: 0.8125rem;
          color: var(--txt-secondary);
        }
        .mp-page .pagination {
          display: flex;
          gap: 0.25rem;
          align-items: center;
        }
        .mp-page .pagination button {
          padding: 0.4rem 0.75rem;
          border: 1px solid var(--border);
          border-radius: 0.375rem;
          background: var(--bg-card);
          cursor: pointer;
          font-size: 0.8125rem;
          color: var(--txt-secondary);
          transition: all 0.15s;
          min-width: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mp-page .pagination button:hover:not(:disabled):not(.active) {
          background: var(--bg-hover);
          border-color: var(--accent);
          color: var(--accent);
        }
        .mp-page .pagination button.active {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          border-color: transparent;
        }
        .mp-page .pagination button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .mp-page .pagination-ellipsis {
          padding: 0 0.25rem;
          color: var(--txt-muted);
          font-size: 0.875rem;
        }

        /* ─── Loading / Empty ───────────────────────────────── */
        .mp-page .loading-spinner {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 300px;
          width: 100%;
          color: var(--txt-muted);
        }
        .mp-page .spinner {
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
        .mp-page .empty-state {
          text-align: center;
          padding: 3rem 1.5rem;
          background: var(--bg-card);
          border-radius: var(--radius);
          border: 1px dashed var(--border);
          color: var(--txt-secondary);
          font-size: 0.9375rem;
        }
        .mp-page .empty-state .empty-icon {
          font-size: 3rem;
          display: block;
          margin-bottom: 0.5rem;
        }
        .mp-page .empty-state h3 {
          font-size: 1.125rem;
          font-weight: 700;
          color: var(--txt-primary);
          margin: 0.5rem 0 0.25rem;
        }
        .mp-page .empty-state p {
          margin: 0 0 1rem;
          color: var(--txt-muted);
        }

        /* ─── Responsive ────────────────────────────────────── */
        @media (max-width: 768px) {
          .mp-page .page-header {
            flex-direction: column;
            align-items: stretch;
          }
          .mp-page .page-header-actions {
            flex-wrap: wrap;
          }
          .mp-page .search-wrapper {
            max-width: 100%;
          }
          .mp-page table {
            min-width: 600px;
          }
          .mp-page .pagination-wrap {
            flex-direction: column;
            text-align: center;
          }
        }
        @media (max-width: 480px) {
          .mp-page .page-header h2 {
            font-size: 1.25rem;
          }
          .mp-page table {
            min-width: 500px;
          }
          .mp-page .pagination button {
            min-width: 32px;
            padding: 0.3rem 0.6rem;
            font-size: 0.75rem;
          }
        }
      `}</style>

      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>
            Member Publications
            <span style={{ fontSize: '0.875rem', fontWeight: 400, color: 'var(--txt-muted)', marginLeft: '0.5rem' }}>
              ({pagination.total} total)
            </span>
          </h2>
          <p className="text-muted">View and manage publications uploaded by members.</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-outline" onClick={() => navigate('/admin/members')}>
            {Icons.back} Back to Members
          </button>
        </div>
      </div>

      {/* ─── Search Bar ──────────────────────────────────────────────────── */}
      <div className="search-bar">
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-wrapper">
            <span className="search-icon">{Icons.search}</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search by member name, file name, or type…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary">
            Search
          </button>
          {search && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setSearch('')
                setPagination((prev) => ({ ...prev, current_page: 1 }))
              }}
            >
              {Icons.close} Clear
            </button>
          )}
        </form>
      </div>

      {/* ─── Table ──────────────────────────────────────────────────────── */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner" />
            </div>
          ) : publications.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📄</span>
              <h3>No publications found</h3>
              <p>{search ? 'No publications match your search.' : "Members haven't uploaded any publications yet."}</p>
              {search && (
                <button
                  className="btn-outline"
                  onClick={() => {
                    setSearch('')
                    setPagination((prev) => ({ ...prev, current_page: 1 }))
                  }}
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>File</th>
                  <th>Member</th>
                  <th>File Name</th>
                  <th>Type</th>
                  <th>Date Added</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {publications.map((pub) => {
                  const badgeClass = getFileBadgeClass(pub.file_name)
                  const fileIcon = getFileIcon(pub.file_name)
                  const fileType = getFileTypeLabel(pub.file_name)

                  return (
                    <tr key={pub.id}>
                      <td>
                        <span className={`badge ${badgeClass}`} style={{ padding: '0.4rem 0.6rem' }}>
                          {fileIcon}
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/admin/members/${pub.member_id}`}
                          style={{
                            color: 'var(--accent)',
                            textDecoration: 'none',
                            fontWeight: 600,
                          }}
                        >
                          {pub.member_name}
                        </Link>
                      </td>
                      <td style={{ fontWeight: 500, color: 'var(--txt-primary)' }}>
                        {pub.file_name}
                      </td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{fileType}</span>
                      </td>
                      <td style={{ color: 'var(--txt-muted)' }}>
                        {formatDate(pub.date_added)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                          <a
                            href={pub.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="icon-btn view-btn"
                            title="View"
                          >
                            {Icons.view}
                          </a>
                          <a
                            href={pub.file_url}
                            download
                            className="icon-btn download-btn"
                            title="Download"
                          >
                            {Icons.download}
                          </a>
                          <button
                            className="icon-btn delete-btn"
                            onClick={() => handleDelete(pub)}
                            title="Delete"
                          >
                            {Icons.delete}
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
        <MpPagination pagination={pagination} onPageChange={handlePageChange} />
      </div>
    </div>
  )
}

export default MemberPublicationsPage