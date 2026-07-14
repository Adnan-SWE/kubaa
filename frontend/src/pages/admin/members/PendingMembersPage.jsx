// src/pages/admin/members/PendingMembersPage.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import { adminApi } from '../../../api/adminApi'
import './MembersPage.css'

const Icons = {
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  close: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  chevronLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  view: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  approve: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  block: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
    </svg>
  ),
  arrowLeft: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
    </svg>
  ),
  more: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
    </svg>
  ),
}

// ─── Helpers ─────────────────────────────────────────────────
const getInitials = (name) =>
  name ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : '?'

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

// ─── Skeleton ────────────────────────────────────────────────
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />

const TableSkeleton = ({ rows = 8 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head" style={{ gridTemplateColumns: '2fr 100px 110px 110px 100px 64px' }}>
      {['member', 'id', 'batch', 'degree', 'date', 'actions'].map(col => (
        <Shimmer key={col} className="skel-th" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row" style={{ gridTemplateColumns: '2fr 100px 110px 110px 100px 64px' }}>
        <div className="skel-td-member">
          <Shimmer className="skel-avatar" />
          <div className="skel-member-info">
            <Shimmer className="skel-td-title" />
            <Shimmer className="skel-td-sub" />
          </div>
        </div>
        <Shimmer className="skel-td-title" style={{ width: '60%' }} />
        <Shimmer className="skel-td-title" style={{ width: '70%' }} />
        <Shimmer className="skel-td-title" style={{ width: '80%' }} />
        <Shimmer className="skel-td-sub" style={{ width: '75%' }} />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
)

// ─── Main Component ───────────────────────────────────────────
const PendingMembersPage = () => {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [pagination, setPagination] = useState({
    current_page: 1, last_page: 1, total: 0, per_page: 20,
  })
  const [actionMenuId, setActionMenuId] = useState(null)
  const [actionMenuPos, setActionMenuPos] = useState({ top: 0, left: 0 })
  const actionMenuRef = useRef(null)
  const actionMenuBtnRefs = useRef({})

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.current_page,
        per_page: pagination.per_page,
        approved: 0,
      })
      if (search) params.append('search', search)
      const response = await adminApi.getMembers(params)
      if (response.data?.success) {
        setMembers(response.data?.data?.data || [])
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page:    response.data?.data?.last_page    || 1,
          total:        response.data?.data?.total        || 0,
          per_page:     response.data?.data?.per_page     || 20,
        })
      }
    } catch {
      toast.error('Failed to load pending members')
    } finally {
      setLoading(false)
    }
  }, [pagination.current_page, pagination.per_page, search])

  useEffect(() => { fetchMembers() }, [fetchMembers])

  // ─── Row-action ("kebab") menu ──────────────────────────────
  const closeActionMenu = useCallback(() => setActionMenuId(null), [])

  const openActionMenu = (e, memberId) => {
    e.stopPropagation()
    if (actionMenuId === memberId) { setActionMenuId(null); return }
    const btn = e.currentTarget
    const rect = btn.getBoundingClientRect()
    const menuWidth = 180
    const spaceBelow = window.innerHeight - rect.bottom
    const openUpward = spaceBelow < 220
    setActionMenuPos({
      top: openUpward ? rect.top - 8 : rect.bottom + 8,
      left: Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
      openUpward,
    })
    setActionMenuId(memberId)
  }

  useEffect(() => {
    if (!actionMenuId) return
    const handleClickOutside = (e) => {
      const triggerBtn = actionMenuBtnRefs.current[actionMenuId]
      if (
        actionMenuRef.current && !actionMenuRef.current.contains(e.target) &&
        (!triggerBtn || !triggerBtn.contains(e.target))
      ) {
        closeActionMenu()
      }
    }
    const handleScrollOrResize = () => closeActionMenu()
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [actionMenuId, closeActionMenu])

  // ─── Handlers ─────────────────────────────────────────────
  const handleSearch = (e) => {
    setSearch(e.target.value)
    setPagination(prev => ({ ...prev, current_page: 1 }))
  }

  const handleClearSearch = () => {
    setSearch('')
    setPagination(prev => ({ ...prev, current_page: 1 }))
  }

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.last_page) return
    setPagination(prev => ({ ...prev, current_page: page }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleApprove = async (id, name) => {
    const result = await Swal.fire({
      title: 'Approve Member',
      html: `Approve <strong>${name}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0e9f6e',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, Approve',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })
    if (result.isConfirmed) {
      try {
        await adminApi.approveMember(id)
        Swal.fire({ title: 'Approved!', text: `${name} approved.`, icon: 'success', timer: 2000, showConfirmButton: false })
        fetchMembers()
      } catch {
        Swal.fire({ title: 'Error!', text: 'Failed to approve member.', icon: 'error', confirmButtonColor: '#e02424' })
      }
    }
  }

  const handleBlock = async (id, name) => {
    const result = await Swal.fire({
      title: 'Block Member',
      html: `Block <strong>${name}</strong>?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e02424',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, Block',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    })
    if (result.isConfirmed) {
      try {
        await adminApi.blockMember(id)
        Swal.fire({ title: 'Blocked!', text: `${name} blocked.`, icon: 'success', timer: 2000, showConfirmButton: false })
        fetchMembers()
      } catch {
        Swal.fire({ title: 'Error!', text: 'Failed to block member.', icon: 'error', confirmButtonColor: '#e02424' })
      }
    }
  }

  // ─── Pagination builder ────────────────────────────────────
  const { current_page, last_page, total, per_page } = pagination
  const pages = []
  for (let i = 0; i < Math.min(last_page, 7); i++) {
    let p
    if (last_page <= 7)            p = i + 1
    else if (current_page <= 4)    p = i + 1
    else if (current_page >= last_page - 3) p = last_page - 6 + i
    else                           p = current_page - 3 + i
    pages.push(p)
  }

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className="members-page">

      {/* ─── Page Header ──────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>
            Pending Approval
            {total > 0 && (
              <span className="pending-count-badge">{total}</span>
            )}
          </h2>
          <p className="text-muted">Review and approve new member registrations</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-outline" onClick={() => navigate('/admin/members')}>
            {Icons.arrowLeft} All Members
          </button>
        </div>
      </div>

      {/* ─── Search Bar ───────────────────────────────────── */}
      <div className="search-bar">
        <div className="search-wrapper">
          <span className="search-icon">{Icons.search}</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search pending members…"
            value={search}
            onChange={handleSearch}
          />
          {search && (
            <button
              onClick={handleClearSearch}
              className="search-clear-btn"
            >
              {Icons.close}
            </button>
          )}
        </div>
      </div>

      {/* ─── Table ────────────────────────────────────────── */}
      {loading ? (
        <TableSkeleton rows={8} />
      ) : members.length === 0 ? (
        <div className="empty-state">
          {search
            ? `👥 No pending members match "${search}".`
            : '🎉 No pending members — all registrations have been reviewed!'}
          {search && (
            <div style={{ marginTop: '1rem' }}>
              <button className="btn-outline" onClick={handleClearSearch}>Clear Search</button>
            </div>
          )}
        </div>
      ) : (
        <div className="members-table-wrap">
          <table className="members-table">
            <thead>
              <tr>
                <th className="col-member">Member</th>
                <th className="col-sid">Student ID</th>
                <th className="col-batch">Batch</th>
                <th className="col-degree">Degree</th>
                <th className="col-date">Registered</th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map(member => {
                const initials     = getInitials(member.name)
                const avatarColor  = `hsl(${(member.id * 37) % 360}, 65%, 48%)`
                return (
                  <tr key={member.id}>
                    {/* Member */}
                    <td className="col-member">
                      <div className="member-cell">
                        <div
                          className="member-avatar"
                          style={{ background: member.profile_pic ? 'transparent' : avatarColor }}
                        >
                          {member.profile_pic
                            ? <img
                                src={member.profile_pic}
                                alt={member.name}
                                onError={e => {
                                  e.target.style.display = 'none'
                                  e.target.parentElement.style.background = avatarColor
                                  e.target.parentElement.textContent = initials
                                }}
                              />
                            : initials}
                        </div>
                        <div className="member-info">
                          <span className="table-title">{member.name}</span>
                          <span className="table-meta-sub">{member.email}</span>
                        </div>
                      </div>
                    </td>

                    {/* Student ID */}
                    <td className="col-sid" data-label="Student ID">{member.student_id || '—'}</td>

                    {/* Batch */}
                    <td className="col-batch" data-label="Batch">{member.batch || '—'}</td>

                    {/* Degree */}
                    <td className="col-degree" data-label="Degree">{member.degree || '—'}</td>

                    {/* Registered */}
                    <td className="col-date" data-label="Registered">{formatDate(member.registration_date)}</td>

                    {/* Actions */}
                    <td className="col-actions">
                      <div className="actions-inline">
                        <button
                          className="icon-btn"
                          onClick={() => navigate(`/admin/members/${member.id}`)}
                          title="View profile"
                        >
                          {Icons.view}
                        </button>
                        <button
                          className="icon-btn approve-btn"
                          onClick={() => handleApprove(member.id, member.name)}
                          title="Approve"
                        >
                          {Icons.approve}
                        </button>
                        <button
                          className="icon-btn block-btn"
                          onClick={() => handleBlock(member.id, member.name)}
                          title="Block"
                        >
                          {Icons.block}
                        </button>
                      </div>
                      <button
                        type="button"
                        className="icon-btn actions-kebab"
                        ref={(el) => { actionMenuBtnRefs.current[member.id] = el }}
                        onClick={(e) => openActionMenu(e, member.id)}
                        title="Actions"
                        aria-haspopup="true"
                        aria-expanded={actionMenuId === member.id}
                      >
                        {Icons.more}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── Row-Action Menu (portal — escapes table's scroll container) ───── */}
      {actionMenuId && (() => {
        const m = members.find((mm) => mm.id === actionMenuId)
        if (!m) return null
        return createPortal(
          <div
            className={`action-menu-portal${actionMenuPos.openUpward ? ' open-upward' : ''}`}
            style={{ top: actionMenuPos.top, left: Math.max(8, actionMenuPos.left) }}
            ref={actionMenuRef}
          >
            <button className="action-menu-item" onClick={() => { closeActionMenu(); navigate(`/admin/members/${m.id}`) }}>
              {Icons.view} View
            </button>
            <button className="action-menu-item" onClick={() => { closeActionMenu(); handleApprove(m.id, m.name) }}>
              {Icons.approve} Approve
            </button>
            <button
              className="action-menu-item action-menu-item-danger"
              onClick={() => { closeActionMenu(); handleBlock(m.id, m.name) }}
            >
              {Icons.block} Block
            </button>
          </div>,
          document.body
        )
      })()}


      {/* ─── Pagination ───────────────────────────────────── */}
      {!loading && total > 0 && (
        <div className="pagination-wrap">
          <div className="pagination-info">
            Showing <strong>{(current_page - 1) * per_page + 1}</strong> to{' '}
            <strong>{Math.min(current_page * per_page, total)}</strong> of{' '}
            <strong>{total}</strong> pending members
          </div>
          <div className="pagination">
            <button onClick={() => handlePageChange(current_page - 1)} disabled={current_page === 1}>
              {Icons.chevronLeft}
            </button>
            {pages.map(p => (
              <button
                key={p}
                className={current_page === p ? 'active' : ''}
                onClick={() => handlePageChange(p)}
              >
                {p}
              </button>
            ))}
            {last_page > 7 && current_page < last_page - 3 && (
              <span className="pagination-ellipsis">…</span>
            )}
            <button onClick={() => handlePageChange(current_page + 1)} disabled={current_page === last_page}>
              {Icons.chevronRight}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default PendingMembersPage