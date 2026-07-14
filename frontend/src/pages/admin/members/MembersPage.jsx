// src/pages/admin/members/MembersPage.jsx

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { adminApi } from "../../../api/adminApi";
import './MembersPage.css';

// ─── Icons ──────────────────────────────────────────────────
const Icons = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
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
  chevronDown: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  expand: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  pending: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  blocked: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  ),
  active: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  edit: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  view: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  approve: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  block: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  ),
  unblock: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" /><path d="M8 12h8" />
    </svg>
  ),
  delete: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  filePdf: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  ),
  more: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
    </svg>
  ),
  fileExcel: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="19" /><line x1="16" y1="13" x2="8" y2="19" />
    </svg>
  ),
};

const MembersPage = () => {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef(null);
  const [actionMenuId, setActionMenuId] = useState(null);
  const [actionMenuPos, setActionMenuPos] = useState({ top: 0, left: 0 });
  const actionMenuRef = useRef(null);
  const actionMenuBtnRefs = useRef({});

  const [filters, setFilters] = useState({
    search: "",
    batch: "",
    degree: "",
    membership_status: "",
    approved: "",
    active: "",
    blocked: "",
    registration_paid: "",
  });

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
  });

  const [filterOptions, setFilterOptions] = useState({
    batches: [],
    degrees: [],
  });

  // ─── Data Fetching ───────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    try {
      const response = await adminApi.getMemberStats();
      if (response.data?.success) setStats(response.data.data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  }, []);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("page", pagination.current_page);
      params.append("per_page", pagination.per_page);
      Object.keys(filters).forEach((key) => {
        if (filters[key] && filters[key] !== "") params.append(key, filters[key]);
      });
      const response = await adminApi.getMembers(params);
      if (response.data?.success) {
        setMembers(response.data?.data?.data || []);
        setPagination({
          current_page: response.data?.data?.current_page || 1,
          last_page: response.data?.data?.last_page || 1,
          total: response.data?.data?.total || 0,
          per_page: response.data?.data?.per_page || 20,
        });
        const filtersData = response.data?.data?.filters || response.data?.filters || {};
        if (filtersData.batches || filtersData.degrees) {
          setFilterOptions({
            batches: filtersData.batches || [],
            degrees: filtersData.degrees || [],
          });
        }
      }
    } catch (error) {
      console.error("Failed to fetch members:", error);
      toast.error("Failed to fetch members");
    } finally {
      setLoading(false);
    }
  }, [pagination.current_page, pagination.per_page, filters]);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  useEffect(() => {
    if (!showExportMenu) return;
    const handleClickOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target))
        setShowExportMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showExportMenu]);

  // ─── Mobile row-action ("kebab") menu ──────────────────────────
  const closeActionMenu = useCallback(() => setActionMenuId(null), []);

  const openActionMenu = (e, memberId) => {
    e.stopPropagation();
    if (actionMenuId === memberId) { setActionMenuId(null); return; }
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 180;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 260;
    setActionMenuPos({
      top: openUpward ? rect.top - 8 : rect.bottom + 8,
      left: Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
      openUpward,
    });
    setActionMenuId(memberId);
  };

  useEffect(() => {
    if (!actionMenuId) return;
    const handleClickOutside = (e) => {
      const triggerBtn = actionMenuBtnRefs.current[actionMenuId];
      if (
        actionMenuRef.current && !actionMenuRef.current.contains(e.target) &&
        (!triggerBtn || !triggerBtn.contains(e.target))
      ) {
        closeActionMenu();
      }
    };
    const handleScrollOrResize = () => closeActionMenu();
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [actionMenuId, closeActionMenu]);

  // ─── Handlers ────────────────────────────────────────────────
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  };

  const handleClearFilters = () => {
    setFilters({ search: "", batch: "", degree: "", membership_status: "", approved: "", active: "", blocked: "", registration_paid: "" });
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.last_page) return;
    setPagination((prev) => ({ ...prev, current_page: page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportPdf = async () => {
    if (exporting) return;
    setExporting(true); setExportFormat("pdf");
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach((key) => { if (filters[key]) params.append(key, filters[key]); });
      const response = await adminApi.exportMembersPdf(params);
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = `kubaa-members-${Date.now()}.pdf`;
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Member list exported successfully");
    } catch (error) {
      let message = "Failed to export PDF. Please try again.";
      if (error.response?.data instanceof Blob) {
        try { const text = await error.response.data.text(); const parsed = JSON.parse(text); if (parsed?.message) message = parsed.message; } catch (_) {}
      }
      toast.error(message);
    } finally { setExporting(false); setExportFormat(null); }
  };

  const handleExportExcel = async () => {
    if (exporting) return;
    setExporting(true); setExportFormat("excel");
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach((key) => { if (filters[key]) params.append(key, filters[key]); });
      const response = await adminApi.exportMembersExcel(params);
      const blob = new Blob([response.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = `kubaa-members-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Member list exported successfully");
    } catch (error) {
      let message = "Failed to export Excel file. Please try again.";
      if (error.response?.data instanceof Blob) {
        try { const text = await error.response.data.text(); const parsed = JSON.parse(text); if (parsed?.message) message = parsed.message; } catch (_) {}
      }
      toast.error(message);
    } finally { setExporting(false); setExportFormat(null); }
  };

  const handleApprove = async (id, name) => {
    const result = await Swal.fire({
      title: "Approve Member",
      html: `Are you sure you want to approve <strong>${name}</strong>?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#0e9f6e",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Approve",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (result.isConfirmed) {
      try {
        await adminApi.approveMember(id);
        Swal.fire({ title: "Approved!", text: `${name} has been approved successfully.`, icon: "success", timer: 2000, showConfirmButton: false });
        fetchMembers(); fetchStats();
      } catch {
        Swal.fire({ title: "Error!", text: "Failed to approve member. Please try again.", icon: "error", confirmButtonColor: "#e02424" });
      }
    }
  };

  const handleBlockToggle = async (id, currentStatus, name) => {
    const actionLabel = currentStatus ? "Unblock" : "Block";
    const result = await Swal.fire({
      title: `${actionLabel} Member`,
      html: `Are you sure you want to <strong>${actionLabel.toLowerCase()}</strong> <strong>${name}</strong>?`,
      icon: currentStatus ? "info" : "warning",
      showCancelButton: true,
      confirmButtonColor: currentStatus ? "#0e9f6e" : "#e02424",
      cancelButtonColor: "#6b7280",
      confirmButtonText: `Yes, ${actionLabel}`,
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (result.isConfirmed) {
      try {
        if (currentStatus) { await adminApi.unblockMember(id); } else { await adminApi.blockMember(id); }
        Swal.fire({ title: `${actionLabel}ed!`, text: `${name} has been ${actionLabel.toLowerCase()}ed successfully.`, icon: "success", timer: 2000, showConfirmButton: false });
        fetchMembers(); fetchStats();
      } catch {
        Swal.fire({ title: "Error!", text: `Failed to ${actionLabel.toLowerCase()} member.`, icon: "error", confirmButtonColor: "#e02424" });
      }
    }
  };

  const handleDelete = async () => {
    if (!selectedMember) return;
    const result = await Swal.fire({
      title: "Delete Member",
      html: `Are you sure you want to delete <strong>${selectedMember.name}</strong>?<br><br><span style="color:#e02424;font-size:13px;">⚠️ This action cannot be undone. All associated data will be removed.</span>`,
      icon: "error",
      showCancelButton: true,
      confirmButtonColor: "#e02424",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (result.isConfirmed) {
      try {
        await adminApi.deleteMember(selectedMember.id);
        Swal.fire({ title: "Deleted!", text: `${selectedMember.name} has been deleted successfully.`, icon: "success", timer: 2000, showConfirmButton: false });
        setShowDeleteModal(false); setSelectedMember(null);
        fetchMembers(); fetchStats();
      } catch {
        Swal.fire({ title: "Error!", text: "Failed to delete member. Please try again.", icon: "error", confirmButtonColor: "#e02424" });
      }
    }
  };

  const toggleRowExpand = (id) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
      return newSet;
    });
  };

  // ─── Helpers ─────────────────────────────────────────────────
  const getStatusBadge = (member) => {
    if (member.is_blocked) return { label: "Blocked", cls: "badge-danger" };
    if (!member.is_approved) return { label: "Pending", cls: "badge-warning" };
    if (!member.is_active) return { label: "Inactive", cls: "badge-secondary" };
    if (member.membership_status_code === 0) return { label: "Expired", cls: "badge-danger" };
    if (member.membership_status_code === -1) return { label: "Pending Payment", cls: "badge-warning" };
    return { label: "Active", cls: "badge-success" };
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  };

  const getRegistrationPaidBadge = (member) =>
    member.registration_paid
      ? { label: "✅ Paid", cls: "badge-success" }
      : { label: "❌ Unpaid", cls: "badge-danger" };

  const hasActiveFilters = Object.values(filters).some((v) => v && v !== "");

  // ─── Render ──────────────────────────────────────────────────
  return (
    <div className="members-page">

      {/* ─── Page Header ──────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h2>Member Management</h2>
          <p className="text-muted">Manage all alumni members of KUBAA</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-primary" onClick={() => navigate("/admin/members/create")}>
            ➕ Add Member
          </button>
          <div className="export-dropdown" ref={exportMenuRef}>
            <button
              className="btn-outline"
              onClick={() => setShowExportMenu((prev) => !prev)}
              disabled={exporting}
            >
              {exporting
                ? `⏳ Exporting${exportFormat ? ` ${exportFormat === "pdf" ? "PDF" : "Excel"}` : ""}…`
                : "⬇️ Export"}
              {!exporting && <span style={{ marginLeft: '4px', fontSize: '0.7rem', opacity: 0.6 }}>▾</span>}
            </button>
            {showExportMenu && (
              <div className="export-dropdown-menu">
                <button className="export-dropdown-item" onClick={() => { handleExportPdf(); setShowExportMenu(false); }}>
                  {Icons.filePdf} Export PDF
                </button>
                <button className="export-dropdown-item" onClick={() => { handleExportExcel(); setShowExportMenu(false); }}>
                  {Icons.fileExcel} Export Excel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Stats Grid ───────────────────────────────────────── */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">{Icons.users}</div>
          <div>
            <div className="stat-number">
              {stats ? (stats.total || 0) : <Shimmer className="skel-td-title" />}
            </div>
            <div className="stat-label">Total Members</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">{Icons.active}</div>
          <div>
            <div className="stat-number">
              {stats ? (stats.membership_status?.active || 0) : <Shimmer className="skel-td-title" />}
            </div>
            <div className="stat-label">Active Memberships</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">{Icons.pending}</div>
          <div>
            <div className="stat-number">
              {stats ? (stats.pending_approval || 0) : <Shimmer className="skel-td-title" />}
            </div>
            <div className="stat-label">Pending Approval</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon danger">{Icons.blocked}</div>
          <div>
            <div className="stat-number">
              {stats ? (stats.blocked || 0) : <Shimmer className="skel-td-title" />}
            </div>
            <div className="stat-label">Blocked</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon primary">{Icons.users}</div>
          <div>
            <div className="stat-number">
              {stats ? (stats.membership_status?.new || 0) : <Shimmer className="skel-td-title" />}
            </div>
            <div className="stat-label">New Registrations</div>
          </div>
        </div>
      </div>

      {/* ─── Filters ──────────────────────────────────────────── */}
      <div className="search-bar">
        <div className="filters-grid">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              name="search"
              placeholder="Search by name or email…"
              value={filters.search}
              onChange={handleFilterChange}
            />
          </div>
          <select name="batch" value={filters.batch} onChange={handleFilterChange} className="filter-select">
            <option value="">All Batches</option>
            {filterOptions.batches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select name="degree" value={filters.degree} onChange={handleFilterChange} className="filter-select">
            <option value="">All Degrees</option>
            {filterOptions.degrees.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select name="membership_status" value={filters.membership_status} onChange={handleFilterChange} className="filter-select">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="pending">Pending Payment</option>
          </select>
          <select name="approved" value={filters.approved} onChange={handleFilterChange} className="filter-select">
            <option value="">Approval: All</option>
            <option value="1">Approved</option>
            <option value="0">Pending</option>
          </select>
          <select name="blocked" value={filters.blocked} onChange={handleFilterChange} className="filter-select">
            <option value="">Block Status: All</option>
            <option value="1">Blocked</option>
            <option value="0">Not Blocked</option>
          </select>
          <select name="registration_paid" value={filters.registration_paid} onChange={handleFilterChange} className="filter-select">
            <option value="">Reg. Fee: All</option>
            <option value="1">Paid</option>
            <option value="0">Unpaid</option>
          </select>
          {hasActiveFilters && (
            <button className="btn-outline btn-clear-filters" onClick={handleClearFilters}>
              ✕ Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── Table ────────────────────────────────────────────── */}
      {loading ? (
        <TableSkeleton rows={8} />
      ) : members.length === 0 ? (
        <div className="empty-state">👥 No members found. Try adjusting your filters.</div>
      ) : (
        <div className="members-table-wrap">
          <table className="members-table">
            <thead>
              <tr>
                <th className="col-expand"></th>
                <th className="col-member">Member</th>
                <th className="col-batch">Batch / Degree</th>
                <th className="col-status">Status</th>
                <th className="col-reg">Reg. Fee</th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const isExpanded = expandedRows.has(member.id);
                const statusBadge = getStatusBadge(member);
                const regBadge = getRegistrationPaidBadge(member);
                const initials = getInitials(member.name);
                const avatarColor = `hsl(${(member.id * 37) % 360}, 70%, 50%)`;

                return (
                  <React.Fragment key={member.id}>
                    <tr className={isExpanded ? "row-expanded" : ""}>
                      <td className="col-expand">
                        <button
                          className={`expand-btn${isExpanded ? " expanded" : ""}`}
                          onClick={() => toggleRowExpand(member.id)}
                          title="Expand details"
                        >
                          {Icons.expand}
                        </button>
                      </td>
                      <td className="col-member">
                        <div className="member-cell">
                          <div className="member-avatar" style={{ background: member.profile_pic ? 'transparent' : avatarColor }}>
                            {member.profile_pic ? (
                              <img
                                src={member.profile_pic}
                                alt={member.name}
                                onError={(e) => {
                                  // On error, hide the image and show initials
                                  e.target.style.display = 'none';
                                  const parent = e.target.parentElement;
                                  parent.style.background = avatarColor;
                                  parent.textContent = initials;
                                }}
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          <div className="member-info">
                            <span className="table-title">{member.name}</span>
                            <span className="table-meta-sub">{member.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="col-batch" data-label="Batch / Degree">
                        <span className="table-title">{member.batch || "—"}</span>
                        <span className="table-meta-sub">{member.degree || "—"}</span>
                      </td>
                      <td className="col-status" data-label="Status">
                        <span className={`badge ${statusBadge.cls}`}>{statusBadge.label}</span>
                      </td>
                      <td className="col-reg" data-label="Reg. Fee">
                        <span className={`badge ${regBadge.cls}`}>{regBadge.label}</span>
                      </td>
                      <td className="col-actions">
                        {/* Full icon row — tablet & desktop */}
                        <div className="actions-inline">
                          <button className="icon-btn" onClick={() => navigate(`/admin/members/${member.id}`)} title="View">
                            {Icons.view}
                          </button>
                          <button className="icon-btn" onClick={() => navigate(`/admin/members/${member.id}/edit`)} title="Edit">
                            {Icons.edit}
                          </button>
                          {!member.is_approved && (
                            <button className="icon-btn approve-btn" onClick={() => handleApprove(member.id, member.name)} title="Approve">
                              {Icons.approve}
                            </button>
                          )}
                          <button
                            className={`icon-btn ${member.is_blocked ? "unblock-btn" : "block-btn"}`}
                            onClick={() => handleBlockToggle(member.id, member.is_blocked, member.name)}
                            title={member.is_blocked ? "Unblock" : "Block"}
                          >
                            {member.is_blocked ? Icons.unblock : Icons.block}
                          </button>
                          <button
                            className="icon-btn delete-btn"
                            onClick={() => { setSelectedMember(member); setShowDeleteModal(true); }}
                            title="Delete"
                          >
                            {Icons.delete}
                          </button>
                        </div>
                        {/* Kebab trigger — mobile only, opens a viewport-positioned menu so it's never clipped */}
                        <button
                          type="button"
                          className="icon-btn actions-kebab"
                          ref={(el) => { actionMenuBtnRefs.current[member.id] = el; }}
                          onClick={(e) => openActionMenu(e, member.id)}
                          title="Actions"
                          aria-haspopup="true"
                          aria-expanded={actionMenuId === member.id}
                        >
                          {Icons.more}
                        </button>
                      </td>
                    </tr>

                    {/* ─── Expanded Row ───────────────────────── */}
                    {isExpanded && (
                      <tr className="expanded-detail-row">
                        <td colSpan="6">
                          <div className="expandable-grid">
                            <div className="expandable-item"><span className="ei-label">Phone</span><span className="ei-value">{member.mobile || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Gender</span><span className="ei-value">{member.gender || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Date of Birth</span><span className="ei-value">{member.dob || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Blood Group</span><span className="ei-value">{member.blood_group || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Membership Type</span><span className="ei-value">{member.membership_type || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Expiry Date</span><span className="ei-value">{member.expiry_date || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Registration Date</span><span className="ei-value">{member.registration_date?.split(" ")[0] || "N/A"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Last Login</span><span className="ei-value">{member.last_login?.split(" ")[0] || "Never"}</span></div>
                            <div className="expandable-item"><span className="ei-label">Payment Complete</span><span className="ei-value">{member.payment_complete ? "✅ Yes" : "❌ No"}</span></div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── Mobile Row-Action Menu (portal — escapes table's scroll container) ───── */}
      {actionMenuId && (() => {
        const m = members.find((mm) => mm.id === actionMenuId);
        if (!m) return null;
        return createPortal(
          <div
            className={`action-menu-portal${actionMenuPos.openUpward ? " open-upward" : ""}`}
            style={{ top: actionMenuPos.top, left: Math.max(8, actionMenuPos.left) }}
            ref={actionMenuRef}
          >
            <button className="action-menu-item" onClick={() => { closeActionMenu(); navigate(`/admin/members/${m.id}`); }}>
              {Icons.view} View
            </button>
            <button className="action-menu-item" onClick={() => { closeActionMenu(); navigate(`/admin/members/${m.id}/edit`); }}>
              {Icons.edit} Edit
            </button>
            {!m.is_approved && (
              <button className="action-menu-item" onClick={() => { closeActionMenu(); handleApprove(m.id, m.name); }}>
                {Icons.approve} Approve
              </button>
            )}
            <button className="action-menu-item" onClick={() => { closeActionMenu(); handleBlockToggle(m.id, m.is_blocked, m.name); }}>
              {m.is_blocked ? Icons.unblock : Icons.block} {m.is_blocked ? "Unblock" : "Block"}
            </button>
            <button
              className="action-menu-item action-menu-item-danger"
              onClick={() => { closeActionMenu(); setSelectedMember(m); setShowDeleteModal(true); }}
            >
              {Icons.delete} Delete
            </button>
          </div>,
          document.body
        );
      })()}

      {/* ─── Pagination ───────────────────────────────────────── */}
      {!loading && members.length > 0 && (
        <div className="pagination-wrap">
          <div className="pagination-info">
            Showing <strong>{(pagination.current_page - 1) * pagination.per_page + 1}</strong> to{" "}
            <strong>{Math.min(pagination.current_page * pagination.per_page, pagination.total)}</strong>{" "}
            of <strong>{pagination.total}</strong> members
          </div>
          <div className="pagination">
            <button onClick={() => handlePageChange(pagination.current_page - 1)} disabled={pagination.current_page === 1}>
              {Icons.chevronLeft}
            </button>
            {[...Array(Math.min(pagination.last_page, 7))].map((_, i) => {
              let pageNum;
              if (pagination.last_page <= 7) pageNum = i + 1;
              else if (pagination.current_page <= 4) pageNum = i + 1;
              else if (pagination.current_page >= pagination.last_page - 3) pageNum = pagination.last_page - 6 + i;
              else pageNum = pagination.current_page - 3 + i;
              return (
                <button
                  key={pageNum}
                  className={pagination.current_page === pageNum ? "active" : ""}
                  onClick={() => handlePageChange(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            {pagination.last_page > 7 && pagination.current_page < pagination.last_page - 3 && (
              <span className="pagination-ellipsis">…</span>
            )}
            <button onClick={() => handlePageChange(pagination.current_page + 1)} disabled={pagination.current_page === pagination.last_page}>
              {Icons.chevronRight}
            </button>
          </div>
        </div>
      )}

      {/* ─── Delete Modal ─────────────────────────────────────── */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Delete Member</h3>
              <button className="modal-close" onClick={() => setShowDeleteModal(false)}>×</button>
            </div>
            <div className="modal-form" style={{ paddingBottom: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--txt-primary)' }}>
                Are you sure you want to delete <strong>{selectedMember?.name}</strong>?
                <br /><br />
                <span style={{ fontSize: '13px', color: '#e02424' }}>
                  ⚠️ This action cannot be undone. All associated data will be removed.
                </span>
              </p>
              <div className="modal-actions" style={{ marginTop: '1rem', paddingTop: 0, borderTop: 'none' }}>
                <button type="button" className="btn-outline" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleDelete}
                  style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                >
                  Delete Member
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MembersPage;

// ─── Skeleton Loader ─────────────────────────────────────────
const Shimmer = ({ className }) => <div className={`shimmer ${className}`} aria-hidden="true" />;

const TableSkeleton = ({ rows = 8 }) => (
  <div className="skel-table-wrap">
    <div className="skel-table-head">
      {['expand', 'member', 'batch', 'status', 'reg', 'actions'].map(col => (
        <Shimmer key={col} className="skel-th" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skel-table-row">
        <Shimmer className="skel-td-expand" />
        <div className="skel-td-member">
          <Shimmer className="skel-avatar" />
          <div className="skel-member-info">
            <Shimmer className="skel-td-title" />
            <Shimmer className="skel-td-sub" />
          </div>
        </div>
        <Shimmer className="skel-td-title" />
        <Shimmer className="skel-td-badge" />
        <Shimmer className="skel-td-badge" />
        <div className="skel-td-actions">
          <Shimmer className="skel-btn" />
        </div>
      </div>
    ))}
  </div>
);