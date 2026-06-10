// ============================================
// seedService.js - API calls cho Seed dữ liệu
// Gọi backend endpoints nạp và xóa dữ liệu mẫu
// ============================================

import api from './api'

const seedService = {
  // Nạp dữ liệu mẫu vào Neo4j
  seedData: () => api.post('/seed'),

  // Xóa toàn bộ dữ liệu
  clearData: () => api.delete('/seed'),
}

export default seedService
