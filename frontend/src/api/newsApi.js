/**
 * newsApi.js  —  src/api/newsApi.js
 */

import api from './axios';

/* ── Shared base URL for the public (no-auth) fetch calls ────────────────── */
const API_BASE   = import.meta.env.VITE_API_URL ?? '/api';
const PUBLIC_URL = `${API_BASE}/public/news`;   // ← the unauthenticated route

/* ── FormData builder (admin create/update) ───────────────────────────────── */
const toFormData = (data, method = 'POST') => {
  const fd = new FormData();
  if (method === 'PUT') fd.append('_method', 'PUT');

  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'boolean') {
      fd.append(key, value ? '1' : '0');
    } else {
      fd.append(key, value);
    }
  });

  return fd;
};

/* ── Admin API (axios, requires auth:sanctum token) ───────────────────────── */
export const newsApi = {
  /** GET /api/news (protected — admin only) */
  getAll: (params) => api.get('/news', { params }),

  /** GET /api/news/:id (protected — admin only) */
  getOne: (id) => api.get(`/news/${id}`),

  /** POST /api/news (protected — admin only) */
  create: (data) =>
    api.post('/news', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** POST /api/news/:id (protected — admin only, PUT-spoofed for file upload) */
  update: (id, data) =>
    api.post(`/news/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** DELETE /api/news/:id (protected — admin only) */
  delete: (id) => api.delete(`/news/${id}`),
};

/* ── Public API (native fetch, no auth) ───────────────────────────────────── */
/**
 * Fetch a paginated list of public news for the front-end.
 * Does NOT go through the shared axios instance, so a missing/expired
 * token can never trigger the global 401 → /login redirect.
 *
 * @param {object} params  Optional query params, e.g. { page, per_page, search }
 * @returns {Promise<object>}  Response payload from /api/public/news
 */
export async function getPublicNews(params = {}) {
  const qs = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
  ).toString();

  const res = await fetch(`${PUBLIC_URL}${qs ? `?${qs}` : ''}`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Fetch a single public news item by id or slug for NewsDetails.jsx.
 *
 * @param {string|number} idOrSlug
 * @returns {Promise<object>}  Response payload from /api/public/news/{idOrSlug}
 */
export async function getPublicNewsOne(idOrSlug) {
  const res = await fetch(`${PUBLIC_URL}/${idOrSlug}`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}