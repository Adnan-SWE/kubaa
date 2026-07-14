import api from './axios';

/**
 * Build a FormData object from a plain data object.
 * Appends a _method override for PUT (Laravel requires this for multipart).
 */
const toFormData = (data, method = 'POST') => {
  const fd = new FormData();
  if (method === 'PUT') fd.append('_method', 'PUT');

  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;
    // Boolean needs to become '1'/'0' so PHP picks it up
    if (typeof value === 'boolean') {
      fd.append(key, value ? '1' : '0');
    } else {
      fd.append(key, value);
    }
  });

  return fd;
};

export const galleryApi = {
  /** Fetch paginated gallery list (search, sort, page, per_page) */
  getAll: (params) => api.get('/galleries', { params }),

  /** Fetch single gallery item */
  getOne: (id) => api.get(`/galleries/${id}`),

  /**
   * Create a new gallery item.
   * `data` should include: title, description, image (File object)
   */
  create: (data) =>
    api.post('/galleries', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /**
   * Update an existing gallery item.
   * `data` may include: title, description, image (File|null), remove_image (bool)
   * Uses POST + _method:PUT for multipart support in Laravel.
   */
  update: (id, data) =>
    api.post(`/galleries/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** Delete a gallery item (and its image on the server) */
  delete: (id) => api.delete(`/galleries/${id}`),
};

// ── Album API ─────────────────────────────────────────────────────────────────
// Used by Gallery.jsx for all album CRUD operations.
export const albumApi = {
  /** Paginated album list (search, sort, page, per_page, type_id) */
  getAll:   (params) => api.get('/albums', { params }),

  /** Single album with its gallery images */
  getOne:   (id) => api.get(`/albums/${id}`),

  /** Create album — cover image + optional gallery images in one request */
  create:   (formData) => api.post('/albums', formData),

  /**
   * Update album metadata / cover.
   * Uses POST /albums/{id}/update because PHP only populates $_FILES on POST.
   */
  update:   (id, formData) => api.post(`/albums/${id}/update`, formData),

  /** Delete album and all its images */
  delete:   (id) => api.delete(`/albums/${id}`),

  /** Upload additional gallery images to an existing album */
  addImages:    (albumId, formData) => api.post(`/albums/${albumId}/images`, formData),

  /** Remove a single gallery image */
  deleteImage:  (imageId) => api.delete(`/album-images/${imageId}`),
};

// ── Album Type API ────────────────────────────────────────────────────────────
export const albumTypeApi = {
  /** All album types (for dropdowns and the Album Types manager) */
  getAll:  (params) => api.get('/album-types', { params }),

  /** Single album type */
  getOne:  (id) => api.get(`/album-types/${id}`),

  /** Create a new album type */
  create:  (data) => api.post('/album-types', data),

  /** Update an existing album type */
  update:  (id, data) => api.put(`/album-types/${id}`, data),

  /** Delete an album type (server rejects if albums still reference it) */
  delete:  (id) => api.delete(`/album-types/${id}`),
};