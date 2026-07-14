import api from './axios';

export const categoryApi = {
  getAll: (params) => api.get('/category', { params }),
  getOne: (id)     => api.get(`/category/${id}`),
  create: (data)   => api.post('/category', data),
  update: (id, data) => api.put(`/category/${id}`, data),
  delete: (id)     => api.delete(`/category/${id}`),
};