import api from './axios';

/**
 * Serialise a plain-object payload into FormData so the optional thumbnail
 * file can be sent as multipart/form-data. Mirrors the pattern used in
 * newsApi.js.
 */
const toFormData = (data) => {
  const fd = new FormData();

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

export const videoApi = {
  /**
   * List videos with server-side pagination, search, sort, and tag filter.
   * Used by the admin Videos.jsx page via useCrud.
   */
  getAll: (params) => api.get('/videos', { params }),

  /**
   * Fetch a single video by its numeric id.
   */
  getOne: (id) => api.get(`/videos/${id}`),

  /**
   * Create a new video. Accepts an optional File for 'thumbnail'.
   */
  create: (data) =>
    api.post('/videos', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /**
   * Update an existing video.
   * Sent as POST /videos/{id}/update (not PUT) so PHP correctly populates
   * $_FILES for the thumbnail upload — same convention used by Albums.
   */
  update: (id, data) =>
    api.post(`/videos/${id}/update`, toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /**
   * Delete a video. The controller also cleans up the stored thumbnail file.
   */
  delete: (id) => api.delete(`/videos/${id}`),
};

/**
 * Public (unauthenticated) endpoints, used by front/Videos.jsx.
 */
export const publicVideoApi = {
  getAll: (params) => api.get('/public/videos', { params }),
  getOne: (id) => api.get(`/public/videos/${id}`),
};