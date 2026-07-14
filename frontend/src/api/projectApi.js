import api from './axios';

const toFormData = (data, method = 'POST') => {
  const fd = new FormData();
  if (method === 'PUT') fd.append('_method', 'PUT');

  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'boolean') {
      fd.append(key, value ? '1' : '0');
    } else if (Array.isArray(value)) {
      // Handle arrays (projectsector_id) – send as JSON string
      fd.append(key, JSON.stringify(value));
    } else {
      fd.append(key, value);
    }
  });

  return fd;
};

export const projectApi = {
  getAll: (params) => api.get('/project', { params }),
  getOne: (id) => api.get(`/project/${id}`),
  create: (data) =>
    api.post('/project', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, data) =>
    api.post(`/project/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  delete: (id) => api.delete(`/project/${id}`),
};