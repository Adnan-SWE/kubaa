import api from './axios'

export const permissionsApi = {
  getAll:  ()           => api.get('/permissions'),
  create:  (data)       => api.post('/permissions', data),
  update:  (id, data)   => api.put(`/permissions/${id}`, data),
  delete:  (id)         => api.delete(`/permissions/${id}`),
}