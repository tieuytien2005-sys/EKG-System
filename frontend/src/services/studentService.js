// ============================================
// studentService.js - API calls cho Sinh viên
// Gọi backend endpoints CRUD sinh viên
// và quản lý môn đã hoàn thành
// ============================================

import api from './api'

const studentService = {
  // Lấy danh sách tất cả sinh viên
  getAll: () => api.get('/students'),

  // Lấy chi tiết 1 sinh viên
  getByMsv: (msv) => api.get(`/students/${msv}`),

  // Tạo sinh viên mới
  create: (data) => api.post('/students', data),

  // Cập nhật sinh viên
  update: (msv, data) => api.put(`/students/${msv}`, data),

  // Xóa sinh viên
  delete: (msv) => api.delete(`/students/${msv}`),

  // Ghi nhận môn đã hoàn thành
  addCompletedCourse: (msv, data) => api.post(`/students/${msv}/completed`, data),

  // Lấy danh sách môn đã hoàn thành
  getCompletedCourses: (msv) => api.get(`/students/${msv}/completed`),

  // Xóa môn đã hoàn thành
  deleteCompletedCourse: (msv, maMon) => api.delete(`/students/${msv}/completed/${maMon}`),
}

export default studentService
