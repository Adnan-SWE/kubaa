/**
 * sliderApi.js  —  src/api/sliderApi.js
 */

import api from './axios';

/* ── Shared base URL for the public (no-auth) fetch calls ────────────────── */
const API_BASE   = import.meta.env.VITE_API_URL ?? '/api';
const PUBLIC_URL = `${API_BASE}/public/slider`;   // ← the unauthenticated route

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
export const sliderApi = {
  /** GET /api/slider (protected — admin only) */
  getAll: (params) => api.get('/slider', { params }),

  /** GET /api/slider/:id (protected — admin only) */
  getOne: (id) => api.get(`/slider/${id}`),

  /** POST /api/slider (protected — admin only) */
  create: (data) =>
    api.post('/slider', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** POST /api/slider/:id (protected — admin only, PUT-spoofed for file upload) */
  update: (id, data) =>
    api.post(`/slider/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** DELETE /api/slider/:id (protected — admin only) */
  delete: (id) => api.delete(`/slider/${id}`),
};

/* ── Public API (native fetch, no auth) ───────────────────────────────────── */
/**
 * Fetch the public slider list for the front-end Home page.
 * Does NOT go through the shared axios instance, so a missing/expired
 * token can never trigger the global 401 → /login redirect.
 *
 * @param {object} params  Optional query params, e.g. { page, per_page }
 * @returns {Promise<object>}  Response payload from /api/public/slider
 */
export async function getPublicSlider(params = {}) {
  const qs = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
  ).toString();

  const res = await fetch(`${PUBLIC_URL}${qs ? `?${qs}` : ''}`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}