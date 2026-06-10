// ============================================
// graphService.js - API calls cho Knowledge Graph
// Gọi backend endpoints lấy dữ liệu graph
// Admin: overview + stats (toàn bộ) + student/{msv} (cá nhân)
// Student: my-overview + my-stats (riêng mình)
// ============================================

import api from './api'

const graphService = {
  // Admin: Lấy toàn bộ nodes + edges để visualize
  getOverview: () => api.get('/graph/overview'),

  // Admin: Lấy thống kê tổng quan
  getStats: () => api.get('/graph/stats'),

  // Admin: Lấy graph cá nhân hóa cho sinh viên theo MSV
  getStudentOverview: (msv) => api.get(`/graph/student/${msv}/overview`),

  // Admin: Lấy thống kê cá nhân cho sinh viên theo MSV
  getStudentStats: (msv) => api.get(`/graph/student/${msv}/stats`),

  // Student: Lấy graph riêng dựa trên MSV từ token
  getMyOverview: () => api.get('/graph/my-overview'),

  // Student: Lấy thống kê riêng
  getMyStats: () => api.get('/graph/my-stats'),

  // Lấy quan hệ tiên quyết trước/sau của 1 môn học
  getCourseRelations: (maMon, msv) => {
    const params = msv ? { msv } : {}
    return api.get(`/graph/course/${maMon}/relations`, { params })
  },
}

export default graphService
