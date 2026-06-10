// ============================================
// LoginPage.jsx - Trang đăng nhập
// Form login với UI premium
// ============================================

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../contexts/AuthContext'
import './LoginPage.css'

function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      toast.warning('Vui lòng nhập đầy đủ thông tin')
      return
    }

    setLoading(true)
    try {
      const data = await login(username, password)
      toast.success(`Đăng nhập thành công! Xin chào ${data.username}`)
      if (data.role === 'admin') {
        navigate('/')
      } else {
        navigate('/my-courses')
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Đăng nhập thất bại'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {/* Background decoration */}
      <div className="auth-bg">
        <div className="auth-bg-circle auth-bg-circle-1"></div>
        <div className="auth-bg-circle auth-bg-circle-2"></div>
        <div className="auth-bg-circle auth-bg-circle-3"></div>
      </div>

      <div className="auth-container">
        {/* Left - Branding */}
        <div className="auth-branding">
          <div className="auth-branding-content">
            <div className="auth-logo">📚</div>
            <h1>EKG System</h1>
            <p className="auth-tagline">Hệ thống khuyến nghị lộ trình học tập thông minh</p>
            <div className="auth-features">
              <div className="auth-feature">
                <span className="auth-feature-icon">🎯</span>
                <span>Gợi ý môn học phù hợp</span>
              </div>
              <div className="auth-feature">
                <span className="auth-feature-icon">🗺️</span>
                <span>Lộ trình học tập cá nhân hóa</span>
              </div>
              <div className="auth-feature">
                <span className="auth-feature-icon">🕸️</span>
                <span>Knowledge Graph trực quan</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right - Login Form */}
        <div className="auth-form-section">
          <div className="auth-form-card">
            <div className="auth-form-header">
              <h2>Đăng nhập</h2>
              <p>Chào mừng bạn quay lại!</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-field">
                <label htmlFor="login-username">
                  <span className="auth-field-icon">👤</span>
                  Tên đăng nhập
                </label>
                <input
                  id="login-username"
                  type="text"
                  placeholder="Nhập tên đăng nhập..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                />
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">
                  <span className="auth-field-icon">🔒</span>
                  Mật khẩu
                </label>
                <div className="auth-password-wrapper">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Nhập mật khẩu..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="auth-toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="auth-spinner"></span>
                    Đang đăng nhập...
                  </>
                ) : (
                  <>Đăng nhập</>
                )}
              </button>
            </form>

            <div className="auth-switch">
              <p>
                Chưa có tài khoản?{' '}
                <Link to="/register" className="auth-switch-link">
                  Đăng ký ngay
                </Link>
              </p>
            </div>

            <div className="auth-demo-info">
              <p><strong>Admin:</strong> admin / admin123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
