// src/api/memberAuthApi.js

import api from './axios';

export const memberAuthApi = {
  /**
   * Member Login
   * POST /api/member/auth/login
   */
  login: async (credentials) => {
    try {
      const response = await api.post('/member/auth/login', {
        login: credentials.student_id,
        password: credentials.password,
        remember: credentials.remember || false,
      });
      
      // ✅ Log the response to see what we're getting
      console.log('Login Response:', response.data);
      
      return response.data;
    } catch (error) {
      console.error('Login API Error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Member Registration (Supports FormData with files)
   * POST /api/member/auth/register
   */
  register: async (userData) => {
    let formData = userData;
    
    if (!(userData instanceof FormData)) {
      formData = new FormData();
      Object.entries(userData).forEach(([key, value]) => {
        // ✅ Skip undefined or null values
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });
    }

    const response = await api.post('/member/auth/register', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Member Logout
   * POST /api/member/auth/logout
   */
  logout: async () => {
    const response = await api.post('/member/auth/logout');
    return response.data;
  },

  /**
   * Verify Login OTP
   * POST /api/member/auth/verify-otp
   */
  verifyOtp: async (payload) => {
    try {
      const response = await api.post('/member/auth/verify-otp', payload);
      return response.data;
    } catch (error) {
      console.error('Verify OTP API Error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Resend Login OTP
   * POST /api/member/auth/resend-otp
   */
  resendOtp: async (payload) => {
    try {
      const response = await api.post('/member/auth/resend-otp', payload);
      return response.data;
    } catch (error) {
      console.error('Resend OTP API Error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Get Current Member
   * GET /api/member/auth/me
   */
  getCurrentUser: async () => {
    const response = await api.get('/member/auth/me');
    return response.data;
  },

  /**
   * Forgot Password
   * POST /api/member/auth/forgot-password
   */
  forgotPassword: async (payload) => {
    const response = await api.post('/member/auth/forgot-password', payload);
    return response.data;
  },

  /**
   * Verify Reset Token
   * POST /api/member/auth/verify-reset-token
   */
  verifyResetToken: async (payload) => {
    const response = await api.post('/member/auth/verify-reset-token', payload);
    return response.data;
  },

  /**
   * Reset Password
   * POST /api/member/auth/reset-password
   */
  resetPassword: async (data) => {
    const response = await api.post('/member/auth/reset-password', data);
    return response.data;
  },

  /**
   * Update Profile
   * PUT /api/member/auth/profile
   */
  updateProfile: async (data) => {
    const response = await api.put('/member/auth/profile', data);
    return response.data;
  },

  /**
   * Upload Profile Photo
   * POST /api/member/auth/upload-photo
   */
  uploadPhoto: async (formData) => {
    const response = await api.post('/member/auth/upload-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};