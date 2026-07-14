// src/api/memberApi.js

import api from './axios';

export const getDashboardData = async () => {
  const response = await api.get('/member/dashboard');
  return response.data;
};

export const getMembershipStatus = async () => {
  const response = await api.get('/member/membership/status');
  return response.data;
};

export const getPaymentHistory = async (params = {}) => {
  const response = await api.get('/member/payment/history', { params });
  return response.data;
};

export const updateProfile = async (data) => {
  const response = await api.put('/member/auth/profile', data);
  return response.data;
};

export const uploadPhoto = async (formData) => {
  const response = await api.post('/member/auth/upload-photo', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const changePassword = async (data) => {
  const response = await api.post('/member/auth/change-password', data);
  return response.data;
};

/**
 * Get Member Publications
 * GET /api/member/publications
 */
export const getPublications = async () => {
  const response = await api.get('/member/publications');
  return response.data;
};

/**
 * Upload Publication
 * POST /api/member/publications
 */
export const uploadPublication = async (formData) => {
  const response = await api.post('/member/publications', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Delete Publication
 * DELETE /api/member/publications/{id}
 */
export const deletePublication = async (id) => {
  const response = await api.delete(`/member/publications/${id}`);
  return response.data;
};

export const checkUpgradeEligibility = async () => {
  const response = await api.get('/member/membership/upgrade-check');
  return response.data;
};

export const initiateUpgrade = async () => {
  const response = await api.post('/member/membership/upgrade');
  return response.data;
};

export const cancelPendingUpgrade = async () => {
    const response = await api.post('/member/membership/upgrade-cancel');
    return response.data;
};