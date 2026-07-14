/**
 * activityApi.js  —  src/api/activityApi.js
 *
 * TWO exports:
 *
 *  1. activityApi   — admin CRUD (axios, auth:sanctum, same shape as newsApi)
 *                     Used by the admin Activities page (src/pages/activities/Activities.jsx)
 *
 *  2. getPublicActivities — public fetch (native fetch, no auth)
 *                     Used by ActivitiesPage.jsx and ActivitiesSection.jsx
 *                     Hits /api/public/activities which is in the public route group
 */

import axios from 'axios';

/* ── Shared base URL ──────────────────────────────────────────────────────── */
const API_BASE   = import.meta.env.VITE_API_URL ?? '/api';
const ADMIN_BASE = `${API_BASE}/activities`;
const PUBLIC_URL = `${API_BASE}/public/activities`;   // ← the unauthenticated route

/* ── FormData builder ─────────────────────────────────────────────────────── */
/**
 * Build a FormData payload from a plain object.
 * Files (instanceof File) are appended as-is.
 * Booleans → '1' / '0'  so PHP request->boolean() works with multipart.
 */
function toFormData(data) {
  const fd = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (value instanceof File)         fd.append(key, value);
    else if (typeof value === 'boolean') fd.append(key, value ? '1' : '0');
    else                               fd.append(key, String(value));
  });
  return fd;
}

/* ── Admin API (axios, requires auth:sanctum token) ──────────────────────── */
export const activityApi = {
  /**
   * GET /api/activities
   * params: { page, per_page, search, sort_field, sort_order, on_homepage }
   */
  getAll(params = {}) {
    return axios.get(ADMIN_BASE, { params });
  },

  /** GET /api/activities/:id */
  getOne(id) {
    return axios.get(`${ADMIN_BASE}/${id}`);
  },

  /**
   * POST /api/activities
   * Payload may include an image File → multipart/form-data.
   */
  create(data) {
    return axios.post(ADMIN_BASE, toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /**
   * POST /api/activities/:id/update
   * Uses POST (not PUT/PATCH) so PHP correctly populates $_FILES.
   * Same convention as Videos and Albums in this project.
   */
  update(id, data) {
    return axios.post(`${ADMIN_BASE}/${id}/update`, toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /** DELETE /api/activities/:id */
  delete(id) {
    return axios.delete(`${ADMIN_BASE}/${id}`);
  },
};

/* ── Public API (native fetch, no auth) ──────────────────────────────────── */
/**
 * Fetch a paginated, filtered list of public activities.
 * Used by the front-end ActivitiesPage and ActivitiesSection.
 *
 * @param {object} params
 * @param {number}  [params.page=1]
 * @param {number}  [params.per_page=9]
 * @param {string}  [params.search]
 * @param {string}  [params.sort_field="activities_date"]
 * @param {string}  [params.sort_order="desc"]
 * @param {1|0}     [params.on_homepage]  — pass 1 to get only homepage-flagged items
 * @returns {Promise<object>}  Laravel pagination envelope: { data, current_page, last_page, total, … }
 */
export async function getPublicActivities(params = {}) {
  const qs = new URLSearchParams({
    page:       params.page       ?? 1,
    per_page:   params.per_page   ?? 9,
    sort_field: params.sort_field ?? 'activities_date',
    sort_order: params.sort_order ?? 'desc',
    ...(params.search      ? { search:      params.search }      : {}),
    ...(params.on_homepage != null ? { on_homepage: params.on_homepage } : {}),
  });

  const res = await fetch(`${PUBLIC_URL}?${qs}`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}