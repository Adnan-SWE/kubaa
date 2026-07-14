import api from './axios';

/**
 * Serialise a plain-object payload into FormData.
 *
 * Identical convention to newsApi.js — FormData is required because the
 * message form includes an image file, and the Laravel method-spoof field
 * _method=PUT is appended on updates so the file survives the request.
 */
const toFormData = (data, method = 'POST') => {
  const fd = new FormData();

  if (method === 'PUT') {
    fd.append('_method', 'PUT');
  }

  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;

    if (typeof value === 'boolean') {
      fd.append(key, value ? '1' : '0');
    } else {
      fd.append(key, value);
    }
  });

  return fd;
};

export const messageApi = {
  /**
   * List all messages with server-side pagination, search, and sorting.
   * Used by the admin Messages.jsx page via useCrud.
   */
  getAll: (params) => api.get('/messages', { params }),

  /**
   * Fetch a single message by its numeric ID.
   */
  getOne: (id) => api.get(`/messages/${id}`),

  /**
   * Public, unauthenticated list of messages for the front-end
   * Messages page (src/front/Messages.jsx).
   */
  getPublic: (params) => api.get('/public/messages', { params }),

  /**
   * Create a new message.
   * Accepts name, faculty, institute, message, and an optional File for 'image'.
   */
  create: (data) =>
    api.post('/messages', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /**
   * Update an existing message.
   * Sends POST with _method=PUT so the file can be included in the body.
   */
  update: (id, data) =>
    api.post(`/messages/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /**
   * Delete a message. The controller also cleans up the stored image file.
   */
  delete: (id) => api.delete(`/messages/${id}`),
};