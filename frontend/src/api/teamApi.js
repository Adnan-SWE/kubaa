import api from './axios';

// Used only for CREATE (image + text together, no rich HTML on create)
const toFormData = (data) => {
  const fd = new FormData();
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

export const teamApi = {
  getAll: (params) => api.get('/team', { params }),
  getOne: (id) => api.get(`/team/${id}`),

  create: (data) =>
    api.post('/team', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  // UPDATE: JSON body only — no HTML in multipart, bypasses WAF
  update: (id, data) =>
    api.put(`/team/${id}`, data),

  // UPLOAD IMAGE: multipart with no HTML fields — safe from WAF
  uploadImage: (id, imageFile) => {
    const fd = new FormData();
    fd.append('image', imageFile);
    return api.post(`/team/${id}/image`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  delete: (id) => api.delete(`/team/${id}`),
};