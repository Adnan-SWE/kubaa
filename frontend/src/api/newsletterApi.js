/**
 * newsletterApi.js — Newsletter API service for the KUBAA frontend.
 *
 * Follows the same pattern as eventsApi.js, sliderApi.js, etc.
 * All public reads go to /api/public/newsletters.
 * Admin writes go to the protected /api/newsletters/* endpoints.
 */

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

// ─── Shared fetch helper (mirrors eventsApi / newsApi pattern) ────────────────

async function apiFetch(url, options = {}) {
  // Fix: this previously read localStorage.getItem('token'), which the app
  // never sets (see src/api/axios.js — admin token is stored as 'auth_token').
  // Newsletter admin requests were silently going out with no Authorization
  // header at all.
  const token = localStorage.getItem('auth_token');
  const headers = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    try { err.response = { data: await res.json(), status: res.status }; } catch { /* noop */ }
    throw err;
  }

  // 204 No Content → return null
  if (res.status === 204) return null;
  return res.json();
}

// ─── Build FormData from a plain object (handles File uploads) ────────────────

function buildFormData(data) {
  const fd = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      fd.append(key, value);
    }
  });
  return fd;
}

// ─── Public API (no auth) ─────────────────────────────────────────────────────

export const newsletterPublicApi = {
  /**
   * List newsletters.
   * @param {Object} params  Optional query params: per_page, sort_field, sort_order, search, page
   */
  getAll(params = {}) {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    ).toString();
    return apiFetch(`${API_BASE}/public/newsletters${qs ? `?${qs}` : ''}`);
  },

  /**
   * Single newsletter by id.
   */
  getById(id) {
    return apiFetch(`${API_BASE}/public/newsletters/${id}`);
  },
};

// ─── Admin API (requires auth:sanctum token) ─────────────────────────────────

export const newsletterApi = {
  getAll(params = {}) {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    ).toString();
    return apiFetch(`${API_BASE}/newsletters${qs ? `?${qs}` : ''}`);
  },

  getById(id) {
    return apiFetch(`${API_BASE}/newsletters/${id}`);
  },

  /**
   * Create — requires FormData because of the PDF file upload.
   * @param {Object} data   { name: string, file: File }
   */
  create(data) {
    return apiFetch(`${API_BASE}/newsletters`, {
      method: 'POST',
      body: buildFormData(data),
      // Do NOT set Content-Type — let the browser set multipart/form-data boundary.
    });
  },

  /**
   * Update — uses POST /newsletters/{id}/update so PHP populates $_FILES
   * correctly (same convention as Videos and Albums in this project).
   * @param {number|string} id
   * @param {Object}        data  { name?: string, file?: File }
   */
  update(id, data) {
    return apiFetch(`${API_BASE}/newsletters/${id}/update`, {
      method: 'POST',
      body: buildFormData(data),
    });
  },

  delete(id) {
    return apiFetch(`${API_BASE}/newsletters/${id}`, { method: 'DELETE' });
  },

  // ─── Email distribution ─────────────────────────────────────────────────

  /**
   * @param {number|string} id
   * @param {Object} payload  { recipient_type: 'all'|'selected'|'single', member_ids?, member_id?, subject, message? }
   */
  send(id, payload) {
    return apiFetch(`${API_BASE}/newsletters/${id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  /**
   * @param {Object} params  { search?, batch?, page?, per_page? }
   */
  getMembersForSelection(params = {}) {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    ).toString();
    return apiFetch(`${API_BASE}/newsletters/members-for-selection${qs ? `?${qs}` : ''}`);
  },

  getSendHistory(id) {
    return apiFetch(`${API_BASE}/newsletters/${id}/send-history`);
  },

  retryFailedLog(logId) {
    return apiFetch(`${API_BASE}/newsletter-email-logs/${logId}/retry`, { method: 'POST' });
  },
};