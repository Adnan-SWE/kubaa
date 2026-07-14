// ============================================================
// MainLayout.jsx – unified navigation + all admin features
// ============================================================

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePermission } from '../hooks/usePermission'
import { useTheme } from '../context/ThemeContext'
import logo from "../assets/images/logo.png"
import { toast } from 'react-toastify'
import './MainLayout.css'

// ─── Import NotificationBell ────────────────────────────────────────────────
import NotificationBell from '../components/NotificationBell'

// ─── SVG Icon helpers ─────────────────────────────────────────────────────────
const Icon = ({ d, children, viewBox = '0 0 24 24' }) => (
  <svg
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ width: 16, height: 16, flexShrink: 0 }}
  >
    {d ? <path d={d} /> : children}
  </svg>
)

// ─── All icons (merged from both files) ──────────────────────────────────────
const Icons = {
  // Dashboard & System (from original)
  dashboard: <Icon><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></Icon>,
  users: <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>,
  roles: <Icon><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></Icon>,
  permissions: <Icon><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Icon>,
  
  // Members, Payments, Donations, SSL, Reports (from original)
  members: <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>,
  member_detail: <Icon><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /><path d="M12 11v4" /><path d="M12 15v4" /></Icon>,
  publications: <Icon><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8" /><path d="M15 18h-5" /><path d="M10 6h8v4h-8V6Z" /></Icon>,
  payments: <Icon><rect x="1" y="4" width="22" height="16" rx="2" /><line x1="1" y1="10" x2="23" y2="10" /><circle cx="12" cy="15" r="2" /><path d="M17 15h4" /><path d="M3 15h4" /></Icon>,
  payment_history: <Icon><path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="10" /></Icon>,
  membership_status: <Icon><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></Icon>,
  donation: <Icon><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></Icon>,
  donation_history: <Icon><path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="10" /></Icon>,
  ssl: <Icon><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></Icon>,
  transactions: <Icon><rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></Icon>,
  reports: <Icon><path d="M21 12v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2" /><circle cx="12" cy="16" r="5" /><path d="M12 11v5" /><path d="M10 14h4" /></Icon>,
  export: <Icon><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Icon>,
  settings: <Icon><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.78.33 1.29.6 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></Icon>,
  chevron: <Icon><polyline points="6 9 12 15 18 9" /></Icon>,
  editUser: <Icon><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>,
  key: <Icon><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></Icon>,
  logout: <Icon><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></Icon>,
  eye: <Icon><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></Icon>,
  eyeOff: <Icon><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></Icon>,
  close: <Icon><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Icon>,

  // ─── New icons from the first file ──────────────────────────────────────
  resources: <Icon d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />,
  galleries: <Icon><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></Icon>,
  video: <Icon><rect x="2" y="5" width="20" height="14" rx="2" /><polygon points="10 8 16 12 10 16 10 8" /></Icon>,
  fire: <Icon d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3z" />,
  slider: <Icon><rect x="2" y="7" width="20" height="10" rx="1" /><line x1="7" y1="12" x2="17" y2="12" /></Icon>,
  client: <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>,
  sectors: <Icon><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /></Icon>,
  services: <Icon d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  bell: <Icon><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></Icon>,
  news: <Icon><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8" /><path d="M15 18h-5" /><path d="M10 6h8v4h-8V6Z" /></Icon>,
  messages: <Icon><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><line x1="7" y1="8" x2="17" y2="8" /><line x1="7" y1="12" x2="13" y2="12" /></Icon>,
  events: <Icon><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><circle cx="12" cy="15" r="2.2" /></Icon>,
  activities: <Icon><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></Icon>,
  category: <Icon><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></Icon>,
  project: <Icon><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></Icon>,
  years: <Icon><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></Icon>,
  status: <Icon><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></Icon>,
  training: <Icon><path d="M22 10v6M2 10l10-5 10-5 10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></Icon>,
  upcomings: <Icon><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></Icon>,
  trainers: <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="23" y1="11" x2="17" y2="11" /><line x1="20" y1="8" x2="20" y2="14" /></Icon>,
  courses: <Icon><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></Icon>,
  participants: <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>,
  jobs: <Icon><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></Icon>,
  circulars: <Icon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />,
  requisition: <Icon><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></Icon>,
  registration: <Icon><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></Icon>,
  message: <Icon><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Icon>,
  product: <Icon><line x1="16.5" y1="9.4" x2="7.5" y2="4.21" /><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></Icon>,
  contact: <Icon><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></Icon>,
}

// ─── Navigation Config (merged from both files) ──────────────────────────────
const NAV_CONFIG = [
  // ── Dashboard ──────────────────────────────────────────────────────────────
  { type: 'link', to: '/admin/dashboard', label: 'Dashboard', icon: Icons.dashboard, permission: 'dashboard.view' },

  // ── Events, Activities, News, Messages (top-level) ──────────────────────
  { type: 'link', to: '/admin/events',      label: 'Events',     icon: Icons.events,     permission: 'events.view'     },
  { type: 'link', to: '/admin/activities',  label: 'Activities', icon: Icons.activities, permission: 'activities.view' },
  { type: 'link', to: '/admin/news',        label: 'News',       icon: Icons.news,       permission: 'news.view'       },
  { type: 'link', to: '/admin/newsletters', label: 'Newsletters',icon: Icons.news,       permission: 'news.view'       },
  { type: 'link', to: '/admin/messages',    label: 'Messages',   icon: Icons.messages,   permission: 'messages.view'   },

  // ── Galleries group ───────────────────────────────────────────────────────
  {
    type: 'group', key: 'galleries', label: 'Galleries', icon: Icons.galleries,
    items: [
      { to: '/admin/galleries',        label: 'Gallery', icon: Icons.galleries, permission: 'galleries.view' },
      { to: '/admin/galleries/videos', label: 'Videos',  icon: Icons.video,     permission: 'galleries.view' },
    ],
  },

  // ── Working Area ──────────────────────────────────────────────────────────
  { type: 'header', label: 'Working Area', section: 'expertise' },
  {
    type: 'group', key: 'expertise', label: 'Expertise', icon: Icons.sectors,
    items: [
      { to: '/admin/sectors',  label: 'Sectors',  icon: Icons.sectors,  permission: 'sectors.view'  },
      { to: '/admin/services', label: 'Services', icon: Icons.services, permission: 'services.view' },
    ],
  },

  // ── Project Details ───────────────────────────────────────────────────────
  { type: 'header', label: 'Project Details', section: 'project' },
  {
    type: 'group', key: 'project', label: 'Project', icon: Icons.project,
    items: [
      { to: '/admin/years',            label: 'Years',            icon: Icons.years,   permission: 'years.view'            },
      { to: '/admin/project-sectors',  label: 'Project Sectors',  icon: Icons.sectors, permission: 'project_sectors.view'  },
      { to: '/admin/project-statuses', label: 'Project Statuses', icon: Icons.status,  permission: 'project_statuses.view' },
      { to: '/admin/project',          label: 'Projects',         icon: Icons.project, permission: 'project.view'          },
    ],
  },

  // ── Training Details ──────────────────────────────────────────────────────
  { type: 'header', label: 'Training Details', section: 'training' },
  {
    type: 'group', key: 'training', label: 'Training', icon: Icons.training,
    items: [
      { to: '/admin/upcomings',    label: 'Upcoming Training', icon: Icons.upcomings,    permission: 'upcomings.view'    },
      { to: '/admin/trainings',    label: 'Trainings',         icon: Icons.training,     permission: 'trainings.view'    },
      { to: '/admin/trainers',     label: 'Trainers',          icon: Icons.trainers,     permission: 'trainers.view'     },
      { to: '/admin/courses',      label: 'Courses',           icon: Icons.courses,      permission: 'courses.view'      },
      { to: '/admin/participants', label: 'Participants',      icon: Icons.participants, permission: 'participants.view' },
    ],
  },

  // ── Careers ───────────────────────────────────────────────────────────────
  { type: 'header', label: 'Careers', section: 'careers' },
  {
    type: 'group', key: 'careers', label: 'Careers', icon: Icons.jobs,
    items: [
      { to: '/admin/jobs',      label: 'Jobs',      icon: Icons.jobs,      permission: 'jobs.view'      },
      { to: '/admin/circulars', label: 'Circulars', icon: Icons.circulars, permission: 'circulars.view' },
    ],
  },

  // ── General ───────────────────────────────────────────────────────────────
  { type: 'header', label: 'General', section: 'general' },
  { type: 'link', to: '/admin/requisition',       label: 'Requisition',  icon: Icons.requisition, permission: 'requisition.view'  },
  { type: 'link', to: '/admin/registration',      label: 'Registration', icon: Icons.registration, permission: 'registration.view' },
  { type: 'link', to: '/admin/product',           label: 'Products',     icon: Icons.product,     permission: 'product.view'      },
  { type: 'link', to: '/admin/resources',         label: 'Resources',    icon: Icons.resources,   permission: 'resources.view'    },
  { type: 'link', to: '/admin/committee-sessions',  label: 'Committe Sessions', icon: Icons.users,  permission: 'team.view'         },
  { type: 'link', to: '/admin/slider',            label: 'Sliders',      icon: Icons.slider,      permission: 'slider.view'       },
  { type: 'link', to: '/admin/contact-messages',  label: 'Contact Messages', icon: Icons.message, permission: 'contact.view' },

  // ── Members ───────────────────────────────────────────────────────────────
  { type: 'header', label: 'Members', section: 'members' },
  { type: 'link', to: '/admin/members',          label: 'All Members',       icon: Icons.members,     permission: 'members.view' },
  { type: 'link', to: '/admin/members/pending',  label: 'Pending Approval',  icon: Icons.members,     permission: 'members.view' },
  { type: 'link', to: '/admin/members/blocked',  label: 'Blocked Members',   icon: Icons.members,     permission: 'members.view' },
  { type: 'link', to: '/admin/members/publications', label: 'Publications', icon: Icons.publications, permission: 'members.view' },

  // ── Payments ──────────────────────────────────────────────────────────────
  { type: 'header', label: 'Payments', section: 'payments' },
  { type: 'link', to: '/admin/payments', label: 'All Payments', icon: Icons.payments, permission: 'payments.view' },

  // ── Offline Payments ──────────────────────────────────────────────────────
  { type: 'header', label: 'Offline Payments', section: 'offline_payments' },
  { type: 'link', to: '/admin/offline-payments', label: 'All Offline Payments', icon: Icons.payments, permission: 'payments.view' },

  // ── SSL Transactions ──────────────────────────────────────────────────────
  { type: 'header', label: 'Transactions', section: 'transactions' },
  { type: 'link', to: '/admin/ssl/transactions', label: 'SSL Transactions', icon: Icons.transactions, permission: 'ssl_transactions.view' },

  // ── Donations ─────────────────────────────────────────────────────────────
  { type: 'header', label: 'Donations', section: 'donations' },
  { type: 'link', to: '/admin/donations', label: 'All Donations', icon: Icons.donation, permission: 'donations.view' },

  // ── System ────────────────────────────────────────────────────────────────
  { type: 'header', label: 'System', section: 'system' },
  { type: 'link', to: '/admin/users',       label: 'Users',       icon: Icons.users,       permission: 'users.view'       },
  { type: 'link', to: '/admin/roles',       label: 'Roles',       icon: Icons.roles,       permission: 'roles.view'       },
  { type: 'link', to: '/admin/permissions', label: 'Permissions', icon: Icons.permissions, permission: 'permissions.view' },

  // ── Settings ──────────────────────────────────────────────────────────────
  { type: 'header', label: 'Settings', section: 'settings' },
  { type: 'link', to: '/admin/settings', label: 'System Settings', icon: Icons.settings, permission: 'settings.view' },
]

// ─── Page Title Map (all admin paths) ────────────────────────────────────────
const TITLE_MAP = {
  '/admin/dashboard':        'Dashboard',
  '/admin/events':           'Events',
  '/admin/activities':       'Activities',
  '/admin/news':             'News',
  '/admin/newsletters':      'Newsletters',
  '/admin/messages':         'Messages',
  '/admin/galleries':        'Gallery',
  '/admin/galleries/videos': 'Videos',
  '/admin/sectors':          'Sectors',
  '/admin/services':         'Services',
  '/admin/years':            'Years',
  '/admin/project-sectors':  'Project Sectors',
  '/admin/project-statuses': 'Project Statuses',
  '/admin/project':          'Projects',
  '/admin/upcomings':        'Upcoming Training',
  '/admin/trainings':        'Trainings',
  '/admin/trainers':         'Trainers',
  '/admin/courses':          'Courses',
  '/admin/participants':     'Participants',
  '/admin/jobs':             'Jobs',
  '/admin/circulars':        'Circulars',
  '/admin/requisition':      'Requisition',
  '/admin/registration':     'Registration',
  '/admin/product':          'Products',
  '/admin/resources':        'Resources',
  '/admin/committee-sessions': 'Committee Sessions',
  '/admin/slider':           'Sliders',
  '/admin/contact-messages': 'Contact Messages',
  '/admin/members':          'Member Management',
  '/admin/members/pending':  'Pending Members',
  '/admin/members/blocked':  'Blocked Members',
  '/admin/members/publications': 'Member Publications',
  '/admin/payments':         'Payment Management',
  '/admin/offline-payments': 'Offline Payment Management',
  '/admin/ssl/transactions': 'SSL Transactions',
  '/admin/donations':        'Donation Management',
  '/admin/users':            'User Management',
  '/admin/roles':            'Role Management',
  '/admin/permissions':      'Permission Management',
  '/admin/settings':         'System Settings',
}

// ─── Build section permission lookup ─────────────────────────────────────────
function buildSectionPermissions() {
  const map = {}
  let currentSection = null
  for (const entry of NAV_CONFIG) {
    if (entry.type === 'header') {
      currentSection = entry.section ?? null
      if (currentSection) map[currentSection] = []
    } else if (currentSection) {
      if (entry.type === 'link' && entry.permission) {
        map[currentSection].push(entry.permission)
      } else if (entry.type === 'group') {
        entry.items.forEach(item => {
          if (item.permission) map[currentSection].push(item.permission)
        })
      }
    }
  }
  return map
}
const SECTION_PERMISSIONS = buildSectionPermissions()

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function getAuthToken() {
  const KEYS = ['auth_token', 'token', 'sanctum_token', 'access_token', 'bearerToken', 'authToken']
  for (const k of KEYS) {
    const v = localStorage.getItem(k)
    if (v) return v
  }
  try {
    const raw = localStorage.getItem('user') ?? localStorage.getItem('auth_user')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.token) return parsed.token
      if (parsed?.access_token) return parsed.access_token
    }
  } catch { /* ignore */ }
  return ''
}

async function apiRequest(method, path, body) {
  const token = getAuthToken()
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  let data
  try {
    data = await res.json()
  } catch {
    data = { message: `Server error (${res.status})` }
  }

  return { ok: res.ok, status: res.status, data }
}
const apiPut = (path, body) => apiRequest('PUT', path, body)

// ─── Modal Components ────────────────────────────────────────────────────────
function ModalOverlay({ onClose, children }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', handler)
    }
  }, [onClose])

  return (
    <div className="pm-overlay" role="dialog" aria-modal="true">
      {children}
    </div>
  )
}

function PasswordInput({ value, onChange, placeholder, className, ...props }) {
  const [show, setShow] = useState(false)
  return (
    <div className="pm-password-wrap">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`pm-input pm-password-input${className ? ` ${className}` : ''}`}
        {...props}
      />
      <button
        type="button"
        className="pm-password-eye"
        onClick={() => setShow(s => !s)}
        tabIndex={-1}
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? Icons.eyeOff : Icons.eye}
      </button>
    </div>
  )
}

function EditProfileModal({ user, onClose, onUpdated }) {
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)

    try {
      const { ok, status, data } = await apiPut('/profile', { name, email })

      if (!ok) {
        if (status === 401) {
          setErrors({ general: 'Session expired. Please log in again.' })
        } else {
          setErrors(data.errors ?? { general: data.message ?? 'Update failed.' })
        }
        return
      }

      const updated = data.data ?? data.user ?? data
      onUpdated(updated)
      toast.success('Profile updated successfully')
      onClose()
    } catch {
      setErrors({ general: 'Network error. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalOverlay onClose={onClose}>
      <div className="pm-modal" role="document">
        <div className="pm-header">
          <div className="pm-header-icon pm-header-icon--blue">{Icons.editUser}</div>
          <div>
            <h2 className="pm-title">Edit Profile</h2>
            <p className="pm-subtitle">Update your name and email address</p>
          </div>
          <button className="pm-close" onClick={onClose} aria-label="Close modal">{Icons.close}</button>
        </div>

        <div className="pm-avatar-row">
          <div className="pm-avatar-lg">{getInitials(name || user?.name)}</div>
          <div className="pm-avatar-meta">
            <div className="pm-avatar-name">{name || user?.name || '—'}</div>
            {user?.roles?.[0]?.name && (
              <div className="pm-avatar-role">{user.roles[0].name}</div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pm-form" noValidate>
          {errors.general && <div className="pm-error-banner" role="alert">{errors.general}</div>}

          <div className="pm-field">
            <label className="pm-label" htmlFor="ep-name">Full Name</label>
            <input
              id="ep-name"
              className={`pm-input${errors.name ? ' pm-input--error' : ''}`}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              required
            />
            {errors.name && <p className="pm-field-error" role="alert">{Array.isArray(errors.name) ? errors.name[0] : errors.name}</p>}
          </div>

          <div className="pm-field">
            <label className="pm-label" htmlFor="ep-email">Email Address</label>
            <input
              id="ep-email"
              type="email"
              className={`pm-input${errors.email ? ' pm-input--error' : ''}`}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              autoComplete="email"
              required
            />
            {errors.email && <p className="pm-field-error" role="alert">{Array.isArray(errors.email) ? errors.email[0] : errors.email}</p>}
          </div>

          <div className="pm-footer">
            <button type="button" className="pm-btn pm-btn--ghost" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="pm-btn pm-btn--primary" disabled={loading}>
              {loading ? <><span className="pm-spinner" /> Saving…</> : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  )
}

function ChangePasswordModal({ onClose }) {
  const [form, setForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [strength, setStrength] = useState(0)

  const calcStrength = (pw) => {
    let s = 0
    if (pw.length >= 8) s++
    if (/[A-Z]/.test(pw)) s++
    if (/[a-z]/.test(pw)) s++
    if (/[0-9]/.test(pw)) s++
    if (/[^A-Za-z0-9]/.test(pw)) s++
    setStrength(Math.min(4, s))
  }

  const set = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    if (key === 'password') calcStrength(val)
  }

  const strengthMeta = [
    null,
    { label: 'Weak', color: '#ef4444' },
    { label: 'Fair', color: '#f59e0b' },
    { label: 'Good', color: '#3b82f6' },
    { label: 'Strong', color: '#22c55e' },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})

    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: ['Passwords do not match.'] })
      return
    }
    if (strength < 2) {
      setErrors({ password: ['Password is too weak. Use uppercase, lowercase and numbers.'] })
      return
    }

    setLoading(true)

    try {
      const { ok, status, data } = await apiPut('/profile/password', {
        current_password: form.current_password,
        password: form.password,
        password_confirmation: form.password_confirmation,
      })

      if (!ok) {
        if (status === 401) {
          setErrors({ general: 'Session expired. Please log in again.' })
        } else {
          setErrors(data.errors ?? { general: data.message ?? 'Update failed.' })
        }
        return
      }

      toast.success('Password changed successfully')
      onClose()
    } catch {
      setErrors({ general: 'Network error. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalOverlay onClose={onClose}>
      <div className="pm-modal" role="document">
        <div className="pm-header">
          <div className="pm-header-icon pm-header-icon--amber">{Icons.key}</div>
          <div>
            <h2 className="pm-title">Change Password</h2>
            <p className="pm-subtitle">Keep your account secure with a strong password</p>
          </div>
          <button className="pm-close" onClick={onClose} aria-label="Close modal">{Icons.close}</button>
        </div>

        <form onSubmit={handleSubmit} className="pm-form" noValidate>
          {errors.general && <div className="pm-error-banner" role="alert">{errors.general}</div>}

          <div className="pm-field">
            <label className="pm-label" htmlFor="cp-current">Current Password</label>
            <PasswordInput
              id="cp-current"
              value={form.current_password}
              onChange={e => set('current_password', e.target.value)}
              placeholder="Enter your current password"
              className={errors.current_password ? 'pm-input--error' : ''}
              autoComplete="current-password"
              required
            />
            {errors.current_password && <p className="pm-field-error" role="alert">{Array.isArray(errors.current_password) ? errors.current_password[0] : errors.current_password}</p>}
          </div>

          <div className="pm-field">
            <label className="pm-label" htmlFor="cp-new">New Password</label>
            <PasswordInput
              id="cp-new"
              value={form.password}
              onChange={e => set('password', e.target.value)}
              placeholder="Min 8 chars, uppercase + lowercase + number"
              className={errors.password ? 'pm-input--error' : ''}
              autoComplete="new-password"
              required
            />

            {form.password.length > 0 && (
              <div className="pm-strength">
                <div className="pm-strength-bars">
                  {[1, 2, 3, 4].map(n => (
                    <div
                      key={n}
                      className="pm-strength-bar"
                      style={{ background: n <= strength ? (strengthMeta[strength]?.color ?? 'var(--border)') : undefined }}
                    />
                  ))}
                </div>
                {strength > 0 && (
                  <span className="pm-strength-label" style={{ color: strengthMeta[strength]?.color }}>
                    {strengthMeta[strength]?.label}
                  </span>
                )}
              </div>
            )}

            {errors.password && <p className="pm-field-error" role="alert">{Array.isArray(errors.password) ? errors.password[0] : errors.password}</p>}
          </div>

          <div className="pm-field">
            <label className="pm-label" htmlFor="cp-confirm">Confirm New Password</label>
            <PasswordInput
              id="cp-confirm"
              value={form.password_confirmation}
              onChange={e => set('password_confirmation', e.target.value)}
              placeholder="Repeat your new password"
              className={errors.password_confirmation ? 'pm-input--error' : ''}
              autoComplete="new-password"
              required
            />
            {form.password_confirmation.length > 0 && (
              <p
                className="pm-match-hint"
                style={{ color: form.password === form.password_confirmation ? '#22c55e' : '#ef4444' }}
              >
                {form.password === form.password_confirmation ? '✓ Passwords match' : '✗ Passwords do not match'}
              </p>
            )}
            {errors.password_confirmation && <p className="pm-field-error" role="alert">{Array.isArray(errors.password_confirmation) ? errors.password_confirmation[0] : errors.password_confirmation}</p>}
          </div>

          <div className="pm-footer">
            <button type="button" className="pm-btn pm-btn--ghost" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="pm-btn pm-btn--primary" disabled={loading}>
              {loading ? <><span className="pm-spinner" /> Updating…</> : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  )
}

// ─── ProfileDropdown ──────────────────────────────────────────────────────────
function ProfileDropdown({ user, onEditProfile, onChangePassword, onLogout }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const initials = getInitials(user?.name)
  const role = user?.roles?.[0]?.name ?? null

  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape' && open) setOpen(false) }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open])

  const action = useCallback((fn) => () => { setOpen(false); fn() }, [])

  return (
    <div className="pdd-wrap" ref={wrapRef}>
      <button
        className={`pdd-trigger${open ? ' pdd-trigger--open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <div className="pdd-avatar">{initials}</div>
        <div className="pdd-trigger-info">
          <span className="pdd-trigger-name">{user?.name ?? 'User'}</span>
          {role && <span className="pdd-trigger-role">{role}</span>}
        </div>
        <span className={`pdd-caret${open ? ' pdd-caret--up' : ''}`}>{Icons.chevron}</span>
      </button>

      {open && (
        <div className="pdd-panel" role="menu" aria-label="Account options">
          <div className="pdd-identity">
            <div className="pdd-id-avatar">{initials}</div>
            <div className="pdd-id-info">
              <div className="pdd-id-name">{user?.name}</div>
              <div className="pdd-id-email">{user?.email}</div>
              {role && <div className="pdd-id-badge">{role}</div>}
            </div>
          </div>

          <div className="pdd-sep" />

          <button className="pdd-item" onClick={action(onEditProfile)} role="menuitem">
            <span className="pdd-item-icon">{Icons.editUser}</span>
            <span className="pdd-item-label">Edit Profile</span>
            <span className="pdd-item-arrow">›</span>
          </button>

          <button className="pdd-item" onClick={action(onChangePassword)} role="menuitem">
            <span className="pdd-item-icon">{Icons.key}</span>
            <span className="pdd-item-label">Change Password</span>
            <span className="pdd-item-arrow">›</span>
          </button>

          <div className="pdd-sep" />

          <button className="pdd-item pdd-item--danger" onClick={action(onLogout)} role="menuitem">
            <span className="pdd-item-icon">{Icons.logout}</span>
            <span className="pdd-item-label">Sign Out</span>
          </button>
        </div>
      )}
    </div>
  )
}

// ─── NavGroup – collapsible dropdown (with flyout for collapsed) ────────────
function NavGroup({ entry, collapsed, can }) {
  const { pathname } = useLocation()

  const visibleItems = useMemo(
    () => entry.items.filter(({ permission }) => !permission || can(permission)),
    [entry.items, can]
  )

  if (visibleItems.length === 0) return null

  const isAnyChildActive = visibleItems.some(item => pathname.startsWith(item.to))
  const [open, setOpen] = useState(() => isAnyChildActive)

  useEffect(() => {
    if (isAnyChildActive) setOpen(true)
  }, [pathname, isAnyChildActive])

  const handleToggle = () => { if (!collapsed) setOpen(o => !o) }

  return (
    <div className={`adm-nav-group${isAnyChildActive ? ' group-active' : ''}`}>
      <button
        className={`adm-nav-item adm-nav-group-trigger${isAnyChildActive ? ' active' : ''}`}
        onClick={handleToggle}
        title={collapsed ? entry.label : undefined}
        data-label={entry.label}
        aria-expanded={!collapsed && open}
      >
        <span className="adm-nav-icon">{entry.icon}</span>
        <span className="adm-nav-label">{entry.label}</span>
        {!collapsed && (
          <span className={`adm-nav-chevron${open ? ' open' : ''}`}>
            {Icons.chevron}
          </span>
        )}
      </button>

      {!collapsed && (
        <div
          className="adm-nav-dropdown"
          style={{ maxHeight: open ? `${visibleItems.length * 40}px` : '0' }}
        >
          {visibleItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              data-label={label}
              className={({ isActive }) =>
                `adm-nav-item adm-nav-child${isActive ? ' active' : ''}`
              }
            >
              <span className="adm-nav-icon adm-nav-child-icon">{icon}</span>
              <span className="adm-nav-label">{label}</span>
            </NavLink>
          ))}
        </div>
      )}

      {collapsed && (
        <div className="adm-nav-flyout">
          <div className="adm-nav-flyout-title">{entry.label}</div>
          {visibleItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `adm-nav-flyout-item${isActive ? ' active' : ''}`
              }
            >
              <span style={{ display: 'flex', alignItems: 'center', marginRight: 8 }}>{icon}</span>
              {label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── NavSection – renders a section header and its children ────────────────
function NavSection({ header, entries, collapsed, can }) {
  const sectionPerms = SECTION_PERMISSIONS[header.section] ?? []
  const hasAccess = sectionPerms.length === 0 || sectionPerms.some(p => can(p))
  if (!hasAccess) return null

  return (
    <>
      <div className="adm-nav-section-label">{header.label}</div>
      {entries.map((entry) => {
        if (entry.type === 'link') {
          if (entry.permission && !can(entry.permission)) return null
          return (
            <NavLink
              key={entry.to}
              to={entry.to}
              data-label={entry.label}
              className={({ isActive }) => `adm-nav-item${isActive ? ' active' : ''}`}
              title={collapsed ? entry.label : undefined}
            >
              <span className="adm-nav-icon">{entry.icon}</span>
              <span className="adm-nav-label">{entry.label}</span>
            </NavLink>
          )
        }
        if (entry.type === 'group') {
          return <NavGroup key={entry.key} entry={entry} collapsed={collapsed} can={can} />
        }
        return null
      })}
    </>
  )
}

// ─── Parse NAV_CONFIG into top‑level items and sections ──────────────────────
function parseNavConfig(config) {
  const topLinks = []
  const sections = []
  let current = null

  for (const entry of config) {
    if (entry.type === 'header') {
      current = { header: entry, entries: [] }
      sections.push(current)
    } else if (current) {
      current.entries.push(entry)
    } else {
      topLinks.push(entry)
    }
  }

  return { topLinks, sections }
}

const { topLinks: NAV_TOP, sections: NAV_SECTIONS } = parseNavConfig(NAV_CONFIG)

// ─── MainLayout ──────────────────────────────────────────────────────────────
export default function MainLayout() {
  const { user, logout, setUser } = useAuth()
  const { can } = usePermission()
  const { toggleTheme, isDark } = useTheme()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('adm-sidebar') === 'true')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOverride, setProfileOverride] = useState(null)
  const displayUser = profileOverride ?? user

  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem('adm-sidebar', String(collapsed))
  }, [collapsed])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const handleLogout = async () => {
    await logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  const handleProfileUpdated = useCallback((updatedUser) => {
    setProfileOverride(prev => ({ ...(prev ?? user ?? {}), ...updatedUser }))
    if (typeof setUser === 'function') {
      setUser(prev => ({ ...(prev ?? {}), ...updatedUser }))
    }
  }, [user, setUser])

  // ─── resolveLink for NotificationBell ─────────────────────────────────────
  const resolveAdminLink = useCallback((reference, notification) => {
    if (!reference) return null

    // reference can be an object { type, id } or a simple string
    const refType = reference.type || reference.reference_type || null
    const refId = reference.id || reference.reference_id || null

    if (!refType) return null

    // Map known reference types to admin routes
    switch (refType) {
      case 'member':
      case 'member_registration':
        return refId ? `/admin/members/${refId}` : '/admin/members'
      case 'payment':
        return refId ? `/admin/payments/${refId}` : '/admin/payments'
      case 'donation':
        return refId ? `/admin/donations/${refId}` : '/admin/donations'
      case 'ssl_transaction':
        return refId ? `/admin/ssl/transactions/${refId}` : '/admin/ssl/transactions'
      case 'user':
        return refId ? `/admin/users/${refId}` : '/admin/users'
      default:
        return null // fallback – no navigation
    }
  }, [])

  const pageTitle = TITLE_MAP[pathname] ?? 'Admin Panel'
  const initials = getInitials(displayUser?.name)

  return (
    <>
      <style>{`:root { --sw: ${collapsed ? '70px' : '260px'}; }`}</style>

      {mobileOpen && <div className="adm-overlay" onClick={() => setMobileOpen(false)} />}

      <div style={{ display: 'flex' }}>
        <aside
          className={[
            'adm-sidebar',
            collapsed ? 'collapsed' : '',
            mobileOpen ? 'mobile-open' : '',
          ].filter(Boolean).join(' ')}
        >
          <div className="adm-logo">
            <span className="adm-logo-text">
              <img src={logo} alt="GPAD Admin" style={{ height: '50px' }} />
            </span>
          </div>

          <nav className="adm-nav" aria-label="Main navigation">
            {/* ── Render top‑level items (links and groups) ──────────────── */}
            {NAV_TOP.map((entry) => {
              if (entry.type === 'link') {
                if (entry.permission && !can(entry.permission)) return null
                return (
                  <NavLink
                    key={entry.to}
                    to={entry.to}
                    data-label={entry.label}
                    className={({ isActive }) => `adm-nav-item${isActive ? ' active' : ''}`}
                    title={collapsed ? entry.label : undefined}
                  >
                    <span className="adm-nav-icon">{entry.icon}</span>
                    <span className="adm-nav-label">{entry.label}</span>
                  </NavLink>
                )
              }
              if (entry.type === 'group') {
                return <NavGroup key={entry.key} entry={entry} collapsed={collapsed} can={can} />
              }
              return null
            })}

            {/* ── Render sections (with headers) ─────────────────────────── */}
            {NAV_SECTIONS.map(({ header, entries }) => (
              <NavSection
                key={header.section ?? header.label}
                header={header}
                entries={entries}
                collapsed={collapsed}
                can={can}
              />
            ))}
          </nav>

          {collapsed && (
            <div className="adm-sidebar-foot">
              <div className="adm-avatar adm-avatar--sm" title={displayUser?.name}>{initials}</div>
            </div>
          )}
        </aside>

        <div className="adm-main">
          <header className="adm-header">
            <button
              className="adm-toggle-btn desktop-only"
              onClick={() => setCollapsed(c => !c)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? '→' : '←'}
            </button>

            <button
              className="adm-toggle-btn mobile-only"
              onClick={() => setMobileOpen(o => !o)}
              aria-label="Open navigation"
            >
              ☰
            </button>

            <span className="adm-header-title">{pageTitle}</span>

            <div className="adm-header-right">
              <div className="adm-theme-toggle">
                <button
                  className="adm-theme-switch"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  <div className="adm-theme-knob">{isDark ? '🌙' : '☀️'}</div>
                </button>
              </div>

              {/* ─── Notification Bell ────────────────────────────────────── */}
              <NotificationBell
                scope="admin"
                resolveLink={resolveAdminLink}
              />

              <ProfileDropdown
                user={displayUser}
                onEditProfile={() => setEditProfileOpen(true)}
                onChangePassword={() => setChangePasswordOpen(true)}
                onLogout={handleLogout}
              />
            </div>
          </header>

          <main className="adm-content">
            <Outlet />
          </main>
        </div>
      </div>

      {editProfileOpen && (
        <EditProfileModal
          user={displayUser}
          onClose={() => setEditProfileOpen(false)}
          onUpdated={handleProfileUpdated}
        />
      )}

      {changePasswordOpen && (
        <ChangePasswordModal onClose={() => setChangePasswordOpen(false)} />
      )}
    </>
  )
}