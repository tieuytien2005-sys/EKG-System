// ============================================
// authService.js - API calls cho Authentication
// Gọi các endpoint đăng ký, đăng nhập, thông tin user
// ============================================

import api from './api'

const authService = {
  /**
   * Đăng ký tài khoản mới
   * @param {string} username
   * @param {string} password
   * @param {string} msv - Mã sinh viên đã tồn tại
   */
  register(username, password, msv) {
    return api.post('/auth/register', { username, password, msv })
  },

  /**
   * Đăng nhập
   * @param {string} username
   * @param {string} password
   */
  login(username, password) {
    return api.post('/auth/login', { username, password })
  },

  /**
   * Lấy thông tin user hiện tại
   */
  getMe() {
    return api.get('/auth/me')
  },
}

export default authService
