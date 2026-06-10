// ============================================
// HomePage.jsx - Trang chủ / Dashboard
// Hiển thị thống kê tổng quan và hướng dẫn sử dụng
// ============================================

import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import graphService from '../services/graphService'
import seedService from '../services/seedService'
import { toast } from 'react-toastify'

function HomePage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  // Lấy thống kê khi trang load
  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await graphService.getStats()
      setStats(res.data)
    } catch (err) {
      console.error('Lỗi lấy thống kê:', err)
    } finally {
      setLoading(false)
    }
  }

  // Seed dữ liệu mẫu
  const handleSeed = async () => {
    if (!window.confirm('Seed sẽ xóa dữ liệu cũ và nạp dữ liệu mẫu. Tiếp tục?')) return
    try {
      const res = await seedService.seedData()
      toast.success(res.data.message)
      fetchStats()
    } catch (err) {
      toast.error('Lỗi seed dữ liệu')
    }
  }

  // Xóa toàn bộ dữ liệu
  const handleClear = async () => {
    if (!window.confirm('Xóa TOÀN BỘ dữ liệu? Không thể hoàn tác!')) return
    try {
      const res = await seedService.clearData()
      toast.success(res.data.message)
      fetchStats()
    } catch (err) {
      toast.error('Lỗi xóa dữ liệu')
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1>📊 Tổng Quan Hệ Thống</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-success" onClick={handleSeed}>🌱 Seed dữ liệu mẫu</button>
          <button className="btn btn-danger" onClick={handleClear}>🗑️ Xóa toàn bộ</button>
        </div>
      </div>

      {/* Thống kê */}
      {loading ? (
        <div className="loading">Đang tải...</div>
      ) : stats ? (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">📖</div>
            <div className="stat-info">
              <h3>{stats.so_mon_hoc}</h3>
              <p>Môn học</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">👨‍🎓</div>
            <div className="stat-info">
              <h3>{stats.so_sinh_vien}</h3>
              <p>Sinh viên</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple">🔗</div>
            <div className="stat-info">
              <h3>{stats.so_quan_he_tien_quyet}</h3>
              <p>Quan hệ tiên quyết</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange">✅</div>
            <div className="stat-info">
              <h3>{stats.so_quan_he_hoan_thanh}</h3>
              <p>Môn đã hoàn thành</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card empty-state">
          <p>Chưa có dữ liệu. Hãy nhấn <strong>Seed dữ liệu mẫu</strong> để bắt đầu!</p>
        </div>
      )}

      {/* Hướng dẫn nhanh */}
      <div className="card" style={{ marginTop: 24 }}>
        <h2 style={{ marginBottom: 16 }}>🚀 Hướng dẫn sử dụng</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>1. Seed dữ liệu</h3>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Nhấn nút <strong>"Seed dữ liệu mẫu"</strong> ở trên để nạp danh sách môn học, sinh viên và quan hệ tiên quyết.
            </p>
          </div>
          <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>2. Xem Knowledge Graph</h3>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Vào <Link to="/graph" style={{ color: '#4f46e5' }}><strong>Tổng quan Graph</strong></Link> để xem đồ thị quan hệ giữa các môn học.
            </p>
          </div>
          <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>3. Gợi ý lộ trình</h3>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Vào <Link to="/recommendation" style={{ color: '#4f46e5' }}><strong>Gợi ý môn tiếp theo</strong></Link> hoặc <Link to="/learning-path" style={{ color: '#4f46e5' }}><strong>Lộ trình học tập</strong></Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HomePage
