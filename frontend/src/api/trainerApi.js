// src/api/trainerApi.js
import api from './axios';

export const trainerApi = {
  getAll: (params) => api.get('/trainers', { params }),
  getOne: (id) => api.get(`/trainers/${id}`),
  create: (data) => api.post('/trainers', data),
  update: (id, data) => api.put(`/trainers/${id}`, data),
  delete: (id) => api.delete(`/trainers/${id}`),
};