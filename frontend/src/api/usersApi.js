import api from './axios'

export const usersApi = {
  getAll:       (params)     => api.get('/users', { params }),
  getOne:       (id)         => api.get(`/users/${id}`),
  create:       (data)       => api.post('/users', data),
  update:       (id, data)   => api.put(`/users/${id}`, data),
  delete:       (id)         => api.delete(`/users/${id}`),
  assignRole:   (id, role)   => api.post(`/users/${id}/assign-role`, { role }),
  toggleStatus: (id)         => api.patch(`/users/${id}/toggle-status`),
}