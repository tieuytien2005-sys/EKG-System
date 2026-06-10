// ============================================
// prerequisiteService.js - API calls cho Quan hệ tiên quyết
// Gọi backend endpoints CRUD quan hệ tiên quyết
// ============================================

import api from './api'

const prerequisiteService = {
  // Lấy danh sách tất cả quan hệ tiên quyết
  getAll: () => api.get('/courses/prerequisites'),

  // Thêm quan hệ tiên quyết mới
  add: (data) => api.post('/courses/prerequisite', data),

  // Xóa quan hệ tiên quyết
  remove: (data) => api.delete('/courses/prerequisite', { data }),
}

export default prerequisiteService
