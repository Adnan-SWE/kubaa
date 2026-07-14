import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)

// ─── CSS variable maps ───────────────────────────────────────────────────────
const LIGHT = {
  '--bg-page':        '#f1f5f9',
  '--bg-header':      '#ffffff',
  '--bg-sidebar':     '#1e293b',
  '--bg-card':        '#ffffff',
  '--bg-input':       '#ffffff',
  '--bg-table-head':  '#f8fafc',
  '--bg-hover':       '#f1f5f9',

  '--txt-primary':    '#0f172a',
  '--txt-secondary':  '#475569',
  '--txt-muted':      '#94a3b8',
  '--txt-sidebar':    '#94a3b8',
  '--txt-sidebar-active': '#ffffff',

  '--border':         '#e2e8f0',
  '--border-input':   '#cbd5e1',

  '--accent':         '#2563eb',
  '--accent-hover':   '#1d4ed8',
  '--accent-dim':     '#dbeafe',
  '--danger':         '#dc2626',
  '--danger-hover':   '#b91c1c',
  '--success':        '#16a34a',
  '--warning':        '#d97706',

  '--logo-bg':        'linear-gradient(135deg,#2563eb,#7c3aed)',
  '--shadow':         '0 1px 4px rgba(0,0,0,.08)',
  '--shadow-card':    '0 1px 6px rgba(0,0,0,.08)',
  '--shadow-sidebar': '2px 0 16px rgba(0,0,0,.12)',
  '--shadow-header':  '0 1px 6px rgba(0,0,0,.06)',

  '--sidebar-item-h': '44px',
  '--sidebar-active-bg': '#2563eb',
  '--sidebar-hover-bg':  'rgba(255,255,255,.06)',

  '--toggle-bg':      '#e2e8f0',
  '--toggle-knob':    '#ffffff',

  '--btn-logout-bg':  'transparent',
  '--btn-logout-c':   '#94a3b8',
  '--btn-logout-b':   'rgba(148,163,184,.25)',

  '--badge-blue-bg':  '#dbeafe',
  '--badge-blue-c':   '#1d4ed8',
  '--badge-green-bg': '#dcfce7',
  '--badge-green-c':  '#15803d',
  '--badge-gray-bg':  '#f1f5f9',
  '--badge-gray-c':   '#475569',
  '--badge-orange-bg':'#ffedd5',
  '--badge-orange-c': '#c2410c',

  '--breadcrumb-c':   '#94a3b8',
  '--breadcrumb-sep': '#cbd5e1',

  '--stat-up':        '#16a34a',
  '--stat-down':      '#dc2626',
}

const DARK = {
  '--bg-page':        '#0f172a',
  '--bg-header':      '#1e293b',
  '--bg-sidebar':     '#0f172a',
  '--bg-card':        '#1e293b',
  '--bg-input':       '#0f172a',
  '--bg-table-head':  '#162032',
  '--bg-hover':       '#162032',

  '--txt-primary':    '#f1f5f9',
  '--txt-secondary':  '#94a3b8',
  '--txt-muted':      '#475569',
  '--txt-sidebar':    '#64748b',
  '--txt-sidebar-active': '#ffffff',

  '--border':         '#1e293b',
  '--border-input':   '#334155',

  '--accent':         '#3b82f6',
  '--accent-hover':   '#2563eb',
  '--accent-dim':     'rgba(59,130,246,.12)',
  '--danger':         '#ef4444',
  '--danger-hover':   '#dc2626',
  '--success':        '#22c55e',
  '--warning':        '#f59e0b',

  '--logo-bg':        'linear-gradient(135deg,#3b82f6,#8b5cf6)',
  '--shadow':         '0 1px 4px rgba(0,0,0,.3)',
  '--shadow-card':    '0 1px 6px rgba(0,0,0,.3)',
  '--shadow-sidebar': '2px 0 16px rgba(0,0,0,.4)',
  '--shadow-header':  '0 1px 8px rgba(0,0,0,.3)',

  '--sidebar-item-h': '44px',
  '--sidebar-active-bg': '#2563eb',
  '--sidebar-hover-bg':  'rgba(255,255,255,.05)',

  '--toggle-bg':      '#334155',
  '--toggle-knob':    '#1e293b',

  '--btn-logout-bg':  'transparent',
  '--btn-logout-c':   '#475569',
  '--btn-logout-b':   'rgba(71,85,105,.4)',

  '--badge-blue-bg':  'rgba(59,130,246,.15)',
  '--badge-blue-c':   '#93c5fd',
  '--badge-green-bg': 'rgba(34,197,94,.12)',
  '--badge-green-c':  '#86efac',
  '--badge-gray-bg':  'rgba(71,85,105,.25)',
  '--badge-gray-c':   '#94a3b8',
  '--badge-orange-bg':'rgba(249,115,22,.12)',
  '--badge-orange-c': '#fb923c',

  '--breadcrumb-c':   '#475569',
  '--breadcrumb-sep': '#334155',

  '--stat-up':        '#22c55e',
  '--stat-down':      '#ef4444',
}

function applyTheme(vars) {
  const root = document.documentElement
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v))
}

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('adm-theme')
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    applyTheme(isDark ? DARK : LIGHT)
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    localStorage.setItem('adm-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  const toggleTheme = () => setIsDark(d => !d)

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}