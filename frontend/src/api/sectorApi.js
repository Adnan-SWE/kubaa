import api from './axios';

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

export const sectorApi = {
  getAll: (params) => api.get('/sectors', { params }),
  getOne: (id) => api.get(`/sectors/${id}`),
  create: (data) =>
    api.post('/sectors', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, data) =>
    api.post(`/sectors/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  delete: (id) => api.delete(`/sectors/${id}`),
};