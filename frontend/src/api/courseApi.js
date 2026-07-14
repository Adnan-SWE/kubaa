import api from './axios';

export const courseApi = {
  getAll: (params) => api.get('/courses', { params }),
  getOne: (id)     => api.get(`/courses/${id}`),
  create: (data)   => api.post('/courses', data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  delete: (id)     => api.delete(`/courses/${id}`),
};