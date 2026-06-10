// ============================================
// Sidebar.jsx - Thanh điều hướng bên trái
// Hiển thị menu khác nhau theo role
// Admin: thấy tất cả menus
// User: chỉ thấy Graph, Gợi ý, Lộ trình
// Có thông tin user + nút đăng xuất
// ============================================

import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

function Sidebar() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="sidebar">
      {/* Logo & Tiêu đề */}
      <div className="sidebar-header">
        <h2>📚 EKG System</h2>
        <p>Khuyến nghị lộ trình học tập</p>
      </div>

      {/* Menu Navigation */}
      <nav className="sidebar-nav">
        {/* Admin sections */}
        {isAdmin && (
          <>
            <div className="nav-section">Tổng quan</div>
            <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''} end>
              Trang chủ
            </NavLink>

            <div className="nav-section">Quản lý</div>
            <NavLink to="/students" className={({ isActive }) => isActive ? 'active' : ''}>
              Sinh viên
            </NavLink>
            <NavLink to="/courses" className={({ isActive }) => isActive ? 'active' : ''}>
              Môn học
            </NavLink>
            <NavLink to="/majors" className={({ isActive }) => isActive ? 'active' : ''}>
              Ngành học
            </NavLink>
          </>
        )}

        {/* User sections */}
        {!isAdmin && (
          <>
            <div className="nav-section">Học tập của tôi</div>
            <NavLink to="/my-courses" className={({ isActive }) => isActive ? 'active' : ''}>
              Môn đã hoàn thành
            </NavLink>
          </>
        )}

        <div className="nav-section">Knowledge Graph</div>
        <NavLink to="/graph" className={({ isActive }) => isActive ? 'active' : ''}>
          Tổng quan Graph
        </NavLink>
        {isAdmin && (
          <NavLink to="/prerequisites" className={({ isActive }) => isActive ? 'active' : ''}>
            Quan hệ tiên quyết
          </NavLink>
        )}

        <div className="nav-section">Gợi ý</div>
        <NavLink to="/recommendation" className={({ isActive }) => isActive ? 'active' : ''}>
          Gợi ý môn tiếp theo
        </NavLink>
        <NavLink to="/learning-path" className={({ isActive }) => isActive ? 'active' : ''}>
          Lộ trình học tập
        </NavLink>
      </nav>

      {/* User Info & Logout */}
      <div className="sidebar-footer">
        <div className="sidebar-user-info">
          <div className="sidebar-user-avatar">
            {isAdmin ? '👑' : '👤'}
          </div>
          <div className="sidebar-user-details">
            <span className="sidebar-username">{user?.username}</span>
            <span className="sidebar-role">
              {isAdmin ? 'Admin' : `SV: ${user?.msv || ''}`}
            </span>
          </div>
        </div>
        <button className="sidebar-logout-btn" onClick={handleLogout} title="Đăng xuất">
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
