import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: false,
});

// ✅ Request interceptor - Check for both admin and member tokens
api.interceptors.request.use((config) => {
  // Try member token first, then admin token
  const memberToken = localStorage.getItem('member_token');
  const adminToken = localStorage.getItem('auth_token');
  const token = memberToken || adminToken;
  
  console.log('🔑 Token being sent:', token ? 'Yes (first 10 chars: ' + token.substring(0, 10) + '...)' : 'No token');
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ✅ Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log('📡 API Response:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', error.response?.status, error.response?.data?.message || error.message);
    console.log(error.response)
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('member_token');
      localStorage.removeItem('user');
      localStorage.removeItem('member_user');
      localStorage.removeItem('roles');
      localStorage.removeItem('member_roles');
      localStorage.removeItem('permissions');
      localStorage.removeItem('member_permissions');
      
      // Only redirect if not on login/register page
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && 
          !currentPath.includes('/register') &&
          !currentPath.includes('/registration-success')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;