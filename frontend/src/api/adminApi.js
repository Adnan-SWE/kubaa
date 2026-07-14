// src/api/adminApi.js

import api from './axios'

export const adminApi = {
  // ─── Website Overview Dashboard ────────────────────────────────────────
  getDashboardOverview: () => api.get('/admin/dashboard/overview'),

  // ─── Members ────────────────────────────────────────────────────────────
  getMembers: (params) => api.get('/admin/members', { params }),
  getMember: (id) => api.get(`/admin/members/${id}`),
  createMember: (data) => api.post('/admin/members', data),
  updateMember: (id, data) => api.put(`/admin/members/${id}`, data),
  deleteMember: (id) => api.delete(`/admin/members/${id}`),
  approveMember: (id) => api.post(`/admin/members/${id}/approve`),
  blockMember: (id) => api.post(`/admin/members/${id}/block`),
  unblockMember: (id) => api.post(`/admin/members/${id}/unblock`),
  getMemberStats: () => api.get('/admin/members/stats'),
  exportMembersPdf: (params) => api.get('/admin/members/export', {
    params,
    responseType: 'blob'
  }),
  exportMembersExcel: (params) => api.get('/admin/members/export-excel', {
    params,
    responseType: 'blob'
  }),

   // ─── Member Publications ──────────────────────────────────────────────
  getMemberPublications: (params) => api.get('/admin/members/publications', { params }),
  getMemberPublicationsById: (id, params) => api.get(`/admin/members/${id}/publications`, { params }),
  deleteMemberPublication: (id) => api.delete(`/admin/members/publications/${id}`),

   // ─── Payments ───────────────────────────────────────────────────────────
  getPayments: (params) => api.get('/admin/payments', { params }),
  getPayment: (id) => api.get(`/admin/payments/${id}`),
  updatePaymentStatus: (id, data) => api.put(`/admin/payments/${id}/status`, data),
  getPaymentStats: (params) => api.get('/admin/payments/stats', { params }), 
  
  // ✅ Fix: Export should return blob response
  exportPayments: (params) => api.get('/admin/payments/export', { 
    params, 
    responseType: 'blob' 
  }),
  exportPaymentsPdf: (params) => api.get('/admin/payments/export-pdf', {
    params,
    responseType: 'blob'
  }),
  downloadPaymentInvoice: (id) => api.get(`/admin/payments/${id}/invoice`, {
    responseType: 'blob'
  }),

   // ─── Donations ──────────────────────────────────────────────────────────
  getDonations: (params) => api.get('/admin/donations', { params }),
  getDonation: (id) => api.get(`/admin/donations/${id}`),
  updateDonationStatus: (id, data) => api.put(`/admin/donations/${id}/status`, data),
  deleteDonation: (id) => api.delete(`/admin/donations/${id}`),
  getDonationStats: () => api.get('/admin/donations/stats'),
  exportDonations: (params) => api.get('/admin/donations/export', { 
    params, 
    responseType: 'blob' 
  }),

  // ─── Offline Payments ──────────────────────────────────────────────────
  getOfflinePayments: (params) => api.get('/admin/offline-payments', { params }),
  getOfflinePaymentStats: () => api.get('/admin/offline-payments/stats'),
  getMemberForOfflinePayment: (id) => api.get(`/admin/offline-payments/member/${id}`),
  createOfflinePayment: (data) => api.post('/admin/offline-payments', data),
  updateOfflinePayment: (id, data) => api.put(`/admin/offline-payments/${id}`, data),
  deleteOfflinePayment: (id) => api.delete(`/admin/offline-payments/${id}`),

  // ─── SSL Transactions ──────────────────────────────────────────────────
  getSslTransactions: (params) => api.get('/admin/ssl/transactions', { params }),
  getSslTransaction: (id) => api.get(`/admin/ssl/transactions/${id}`),
  getSslTransactionStats: (params) => api.get('/admin/ssl/transactions/stats', { params }),

}

export default adminApi