import api from './axios';

export const registrationApi = {
  getAll: (params)   => api.get('/registration', { params }),
  getOne: (id)       => api.get(`/registration/${id}`),
  create: (data)     => api.post('/registration', data),
  update: (id, data) => api.put(`/registration/${id}`, data),
  delete: (id)       => api.delete(`/registration/${id}`),
};