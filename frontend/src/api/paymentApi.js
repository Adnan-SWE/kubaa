// src/api/paymentApi.js

import api from './axios';

export const paymentApi = {
  /**
   * Initiate Payment
   * POST /api/member/payment/initiate
   */
  initiatePayment: async (data) => {
    const response = await api.post('/member/payment/initiate', data);
    return response.data;
  },

  /**
   * Get Payment History
   * GET /api/member/payment/history
   */
  getPaymentHistory: async (params = {}) => {
    const response = await api.get('/member/payment/history', { params });
    return response.data;
  },

  /**
   * Get Payment Status
   * GET /api/member/payment/status/{paymentId}
   */
  getPaymentStatus: async (paymentId) => {
    const response = await api.get(`/member/payment/status/${paymentId}`);
    return response.data;
  },

  /**
   * Verify Payment
   * GET /api/member/payment/verify/{paymentId}
   */
  verifyPayment: async (paymentId) => {
    const response = await api.get(`/member/payment/verify/${paymentId}`);
    return response.data;
  },
};

export const initiatePayment = paymentApi.initiatePayment;
export const getPaymentHistory = paymentApi.getPaymentHistory;
export const getPaymentStatus = paymentApi.getPaymentStatus;
export const verifyPayment = paymentApi.verifyPayment;

export default paymentApi;