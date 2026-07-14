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

export const productApi = {
  getAll: (params) => api.get('/product', { params }),
  getOne: (id) => api.get(`/product/${id}`),
  create: (data) =>
    api.post('/product', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, data) =>
    api.post(`/product/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  delete: (id) => api.delete(`/product/${id}`),
};