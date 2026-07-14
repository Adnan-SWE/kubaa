import api from './axios';

export const jobsApi = {
  getAll: (params)     => api.get('/jobs', { params }),
  getOne: (id)         => api.get(`/jobs/${id}`),
  create: (data)       => api.post('/jobs', data),
  update: (id, data)   => api.put(`/jobs/${id}`, data),
  delete: (id)         => api.delete(`/jobs/${id}`),
};