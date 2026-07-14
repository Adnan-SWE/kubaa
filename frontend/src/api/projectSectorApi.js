import api from './axios';

export const projectSectorApi = {
  getAll: (params) => api.get('/project-sectors', { params }),
  getOne: (id)     => api.get(`/project-sectors/${id}`),
  create: (data)   => api.post('/project-sectors', data),
  update: (id, data) => api.put(`/project-sectors/${id}`, data),
  delete: (id)     => api.delete(`/project-sectors/${id}`),
};