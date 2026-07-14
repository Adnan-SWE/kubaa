import api from './axios';

export const trainingApi = {
  getAll: (params) => api.get('/trainings', { params }),
  getOne: (id) => api.get(`/trainings/${id}`),
  create: (data) => api.post('/trainings', data),
  update: (id, data) => api.put(`/trainings/${id}`, data),
  delete: (id) => api.delete(`/trainings/${id}`),
};