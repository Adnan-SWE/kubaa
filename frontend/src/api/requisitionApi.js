import api from './axios';

export const requisitionApi = {
  getAll: (params) => api.get('/requisition', { params }),
  getOne: (id)     => api.get(`/requisition/${id}`),
  create: (data)   => api.post('/requisition', data),
  update: (id, data) => api.put(`/requisition/${id}`, data),
  delete: (id)     => api.delete(`/requisition/${id}`),
};