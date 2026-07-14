import api from './axios';

/**
 * Recursively appends a value onto a FormData instance using PHP/Laravel's
 * bracket notation (key[0][field]=value), so nested arrays/objects — like
 * the `schedules` array on Event create/update — arrive on the backend as
 * a real array via $request->validated()['schedules'], with zero special
 * parsing needed server-side.
 *
 * Top-level scalar behaviour (booleans -> '1'/'0', File objects appended
 * directly) is unchanged from the original implementation.
 */
const appendFormData = (fd, value, key) => {
  if (value === null || value === undefined) return;

  if (typeof value === 'boolean') {
    fd.append(key, value ? '1' : '0');
  } else if (value instanceof File || value instanceof Blob) {
    fd.append(key, value);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => appendFormData(fd, item, `${key}[${index}]`));
  } else if (typeof value === 'object') {
    Object.entries(value).forEach(([childKey, childValue]) =>
      appendFormData(fd, childValue, `${key}[${childKey}]`)
    );
  } else {
    fd.append(key, value);
  }
};

const toFormData = (data, method = 'POST') => {
  const fd = new FormData();
  if (method === 'PUT') fd.append('_method', 'PUT');

  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;
    appendFormData(fd, value, key);
  });

  return fd;
};

export const eventsApi = {
  getAll: (params) => api.get('/events', { params }),
  getOne: (id) => api.get(`/events/${id}`),
  create: (data) =>
    api.post('/events', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, data) =>
    api.post(`/events/${id}`, toFormData(data, 'PUT'), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  delete: (id) => api.delete(`/events/${id}`),

  // ─── Email distribution ─────────────────────────────────────────────────

  /**
   * @param {number|string} id
   * @param {Object} payload  { recipient_type: 'all'|'selected'|'single', member_ids?, member_id?, subject, message? }
   */
  send: (id, payload) => api.post(`/events/${id}/send`, payload),

  getSendHistory: (id) => api.get(`/events/${id}/send-history`),

  /**
   * @param {Object} params  { search?, batch?, page?, per_page? }
   */
  getMembersForSelection: (params) => api.get('/events/members-for-selection', { params }),

  retryFailedLog: (logId) => api.post(`/event-email-logs/${logId}/retry`),
};