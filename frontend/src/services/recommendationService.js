// ============================================
// recommendationService.js - API calls cho Gợi ý
// Gọi backend endpoints gợi ý môn học,
// learning path, và kiểm tra tiên quyết
// ============================================

import api from './api'

const recommendationService = {
  // Gợi ý môn tiếp theo
  getNextCourses: (msv) => api.get(`/recommend/${msv}/next-courses`),

  // Lộ trình đến môn mục tiêu (chia theo học kỳ)
  getLearningPath: (msv, targetCode, maxTinChi = 18) =>
    api.get(`/recommend/${msv}/learning-path`, {
      params: { target: targetCode, max_tin_chi: maxTinChi },
    }),

  // Kiểm tra tiên quyết còn thiếu
  getMissingPrerequisites: (msv, maMon) =>
    api.get(`/recommend/${msv}/missing-prerequisites/${maMon}`),
}

export default recommendationService

