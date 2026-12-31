import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { getApiBaseUrl } from '@/config';

export const apiClient: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request interceptor: inject JWT Bearer token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const isProfileRoute = typeof window !== 'undefined' && window.location.pathname.startsWith('/profile');
    const memberToken = localStorage.getItem('nasrplus_member_token');
    const adminToken = localStorage.getItem('nasrplus_token');

    const token = isProfileRoute
      ? (memberToken || adminToken)
      : (adminToken || memberToken);

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: handle token expiration and standard errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = String(error.config?.url || '');
      const isPasswordChange = requestUrl.includes('change-password');
      // Avoid looping if we are already attempting to login or on public landing/register pages
      const currentPath = window.location.pathname;
      const isPublicRoute =
        currentPath === '/' ||
        currentPath === '/login' ||
        currentPath === '/admin/login' ||
        currentPath.startsWith('/profile') ||
        currentPath.startsWith('/register') ||
        currentPath.startsWith('/landing') ||
        currentPath.startsWith('/portal') ||
        currentPath.startsWith('/join') ||
        currentPath.startsWith('/inquiry') ||
        currentPath.startsWith('/member-inquiry') ||
        currentPath.startsWith('/estelam') ||
        currentPath.startsWith('/p/') ||
        currentPath.startsWith('/cv/');

      if (!isPublicRoute && !isPasswordChange) {
        localStorage.removeItem('nasrplus_token');
        localStorage.removeItem('nasrplus_user');
        window.location.href = `/admin/login?redirect=${encodeURIComponent(currentPath)}`;
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
