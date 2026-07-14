// src/api/notificationApi.js

import api from './axios';

/**
 * Reusable notification API.
 *
 * The backend exposes mirrored endpoints for admin (/admin/notifications)
 * and member (/member/notifications) contexts, sharing the same generic
 * notification table/model. `scope` picks which base path to hit; every
 * other method (markAsRead, markAllRead, getUnreadCount) is shared because
 * the backend scopes those to whichever guard (admin/member) is currently
 * authenticated based on the request's bearer token.
 */
const basePathFor = (scope) => (scope === 'member' ? '/member/notifications' : '/admin/notifications');

export const notificationApi = {
  /**
   * Get a page of notifications for the current admin or member.
   * @param {'admin'|'member'} scope
   * @param {object} params e.g. { per_page: 20, page: 1 }
   */
  getNotifications: (scope = 'admin', params = {}) => api.get(basePathFor(scope), { params }),

  /**
   * Mark a single notification as read.
   */
  markAsRead: (scope = 'admin', id) => api.post(`${basePathFor(scope)}/${id}/read`),

  /**
   * Mark every notification for the current user as read.
   */
  markAllRead: (scope = 'admin') => api.post(`${basePathFor(scope)}/read-all`),

  /**
   * Get the current unread notification count (for the bell badge).
   */
  getUnreadCount: (scope = 'admin') => api.get(`${basePathFor(scope)}/unread-count`),
};