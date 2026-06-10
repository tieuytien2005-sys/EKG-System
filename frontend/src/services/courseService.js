// ============================================
// courseService.js - API calls cho Môn học
// Gọi backend endpoints CRUD môn học
// ============================================

import api from './api'

const courseService = {
  // Lấy danh sách tất cả môn học
  getAll: () => api.get('/courses'),

  // Lấy chi tiết 1 môn học
  getByCode: (maMon) => api.get(`/courses/${maMon}`),

  // Tạo môn học mới
  create: (data) => api.post('/courses', data),

  // Cập nhật môn học
  update: (maMon, data) => api.put(`/courses/${maMon}`, data),

  // Xóa môn học
  delete: (maMon) => api.delete(`/courses/${maMon}`),

  // Thêm quan hệ tiên quyết
  addPrerequisite: (data) => api.post('/courses/prerequisite', data),
}

export default courseService
