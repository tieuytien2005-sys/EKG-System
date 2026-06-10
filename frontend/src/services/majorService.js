// ============================================
// majorService.js - API calls cho Ngành học
// Gọi backend endpoints CRUD ngành học
// ============================================

import api from './api'

const majorService = {
  // Lấy danh sách tất cả ngành học
  getAll: () => api.get('/majors'),

  // Lấy chi tiết 1 ngành
  getByCode: (maNganh) => api.get(`/majors/${maNganh}`),

  // Tạo ngành mới
  create: (data) => api.post('/majors', data),

  // Cập nhật ngành
  update: (maNganh, data) => api.put(`/majors/${maNganh}`, data),

  // Xóa ngành
  delete: (maNganh) => api.delete(`/majors/${maNganh}`),

  // Lấy môn học thuộc ngành
  getCoursesByMajor: (maNganh) => api.get(`/majors/${maNganh}/courses`),
}

export default majorService
