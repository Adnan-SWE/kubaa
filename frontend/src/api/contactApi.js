import api from './axios';

// ── Public submission ──────────────────────────────
export const submitContact = (data) =>
  api.post('/contact', data);

// ── Admin API  ──────────
export const contactApi = {
  getAll: (params) => api.get('/contact', { params }),
  getOne: (id)     => api.get(`/contact/${id}`),
  update: (id, data) => api.put(`/contact/${id}`, data),
  delete: (id)     => api.delete(`/contact/${id}`),
};