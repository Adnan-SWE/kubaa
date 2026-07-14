/**
 * DashboardPage.jsx  —  KUBAA / GPAD Admin Panel  ·  Website Overview Edition
 *
 * The Project Analytics section (KPI cards, year-wise bar chart, sector
 * donut, status breakdown) that used to live here has been removed at the
 * user's request. This page is now just the shell around the Website
 * Overview dashboard — all stats/charts/widgets logic lives in
 * WebsiteOverview.jsx, fetched from GET /admin/dashboard/overview.
 */

import { useAuth } from '../../context/AuthContext';
import WebsiteOverviewSection from './WebsiteOverview';
import './DashboardPage.css';
import './WebsiteOverview.css';

export default function DashboardPage() {
  const { user } = useAuth();

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="dp-page">

      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <div className="dp-header">
        <div className="dp-header-text">
          <h2 className="dp-title">Admin Dashboard</h2>
          <p className="dp-subtitle">
            {greeting}, <strong>{user?.name ?? 'Admin'}</strong> — here's what's happening across the site.
          </p>
        </div>
        <div className="dp-header-badge">
          <span className="dp-live-dot" />
          Live data
        </div>
      </div>

      {/* ── Website Overview ─────────────────────────────────────────────────────
          Self-contained: fetches its own data from /admin/dashboard/overview
          and manages its own loading/error state. */}
      <WebsiteOverviewSection />

    </div>
  );
}