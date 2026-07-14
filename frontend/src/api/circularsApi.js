import api from './axios';

export const circularsApi = {
  getAll: (params)     => api.get('/circulars', { params }),
  getOne: (id)         => api.get(`/circulars/${id}`),
  create: (data)       => api.post('/circulars', data),
  update: (id, data)   => api.put(`/circulars/${id}`, data),
  delete: (id)         => api.delete(`/circulars/${id}`),
};