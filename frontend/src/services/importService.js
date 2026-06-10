// ============================================
// importService.js - API calls cho Import dữ liệu
// Upload file Excel (.xlsx) để import môn học
// và quan hệ tiên quyết vào hệ thống
// ============================================

import api from './api'

const importService = {
  // Upload file Excel để import
  importExcel: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/import/excel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export default importService
