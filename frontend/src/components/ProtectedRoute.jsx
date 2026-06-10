// ============================================
// ProtectedRoute.jsx - Route bảo vệ
// Kiểm tra đăng nhập và quyền trước khi render
// Redirect về /login nếu chưa đăng nhập
// Hiển thị thông báo nếu không đủ quyền
// ============================================

import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

/**
 * ProtectedRoute - Wrap component cần bảo vệ
 * 
 * @param {string} role - 'admin' yêu cầu admin, 'user' cho tất cả đã đăng nhập
 * @param {React.ReactNode} children - Component con
 */
function ProtectedRoute({ role, children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth()

  if (loading) {
    return <div className="loading">Đang tải...</div>
  }

  // Chưa đăng nhập → redirect về login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Yêu cầu admin nhưng không phải admin
  if (role === 'admin' && !isAdmin) {
    return (
      <div className="access-denied">
        <div className="access-denied-card">
          <span className="access-denied-icon">🚫</span>
          <h2>Không có quyền truy cập</h2>
          <p>Trang này chỉ dành cho Admin. Vui lòng liên hệ quản trị viên.</p>
        </div>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
