import api from './axios';

export const yearApi = {
  getAll: (params) => api.get('/years', { params }),
  getOne: (id)     => api.get(`/years/${id}`),
  create: (data)   => api.post('/years', data),
  update: (id, data) => api.put(`/years/${id}`, data),
  delete: (id)     => api.delete(`/years/${id}`),
};