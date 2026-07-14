import api from './axios'

export const rolesApi = {
  getAll:            ()           => api.get('/roles'),
  getOne:            (id)         => api.get(`/roles/${id}`),
  create:            (data)       => api.post('/roles', data),
  update:            (id, data)   => api.put(`/roles/${id}`, data),
  delete:            (id)         => api.delete(`/roles/${id}`),
  assignPermissions: (id, perms)  => api.post(`/roles/${id}/assign-permissions`, { permissions: perms }),
}
