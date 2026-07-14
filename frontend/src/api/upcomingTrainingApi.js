import api from './axios';

export const upcomingTrainingApi = {
  getAll: (params) => api.get('/upcoming-trainings', { params }),
  getOne: (id) => api.get(`/upcoming-trainings/${id}`),
  create: (data) => api.post('/upcoming-trainings', data),
  update: (id, data) => api.put(`/upcoming-trainings/${id}`, data),
  delete: (id) => api.delete(`/upcoming-trainings/${id}`),
};