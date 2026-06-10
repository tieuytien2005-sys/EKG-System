// ============================================
// api.js - Axios instance & cấu hình base
// Tạo instance Axios với base URL từ env
// Tự động gắn JWT token vào header
// Interceptors xử lý lỗi và 401
// ============================================

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
})

// Request interceptor - tự động gắn JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ekg_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - xử lý lỗi chung + 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || 'Đã xảy ra lỗi'
    console.error('API Error:', message)

    // Token hết hạn hoặc không hợp lệ → redirect về login
    if (error.response?.status === 401) {
      // Không redirect nếu đang ở trang login/register
      const path = window.location.pathname
      if (path !== '/login' && path !== '/register') {
        localStorage.removeItem('ekg_token')
        localStorage.removeItem('ekg_user')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

export default api
