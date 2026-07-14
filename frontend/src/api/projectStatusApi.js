import api from './axios';

export const projectStatusApi = {
  getAll: (params) => api.get('/project-statuses', { params }),
  getOne: (id)     => api.get(`/project-statuses/${id}`),
  create: (data)   => api.post('/project-statuses', data),
  update: (id, data) => api.put(`/project-statuses/${id}`, data),
  delete: (id)     => api.delete(`/project-statuses/${id}`),
};