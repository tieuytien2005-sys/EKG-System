// ============================================
// RegisterPage.jsx - Trang đăng ký
// Form đăng ký tài khoản mới với msv Student
// ============================================

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../contexts/AuthContext'
import './LoginPage.css'

function RegisterPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [msv, setMsv] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validate
    if (!username.trim() || !password.trim() || !msv.trim()) {
      toast.warning('Vui lòng nhập đầy đủ thông tin')
      return
    }
    if (username.trim().length < 3) {
      toast.warning('Tên đăng nhập phải có ít nhất 3 ký tự')
      return
    }
    if (password.length < 6) {
      toast.warning('Mật khẩu phải có ít nhất 6 ký tự')
      return
    }
    if (password !== confirmPassword) {
      toast.warning('Mật khẩu xác nhận không khớp')
      return
    }

    setLoading(true)
    try {
      await register(username, password, msv)
      toast.success('Đăng ký thành công!')
      navigate('/recommendation')
    } catch (error) {
      const msg = error.response?.data?.detail || 'Đăng ký thất bại'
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
                <span className="auth-feature-icon">✅</span>
                <span>Đăng ký miễn phí</span>
              </div>
              <div className="auth-feature">
                <span className="auth-feature-icon">🔗</span>
                <span>Liên kết với mã sinh viên</span>
              </div>
              <div className="auth-feature">
                <span className="auth-feature-icon">🚀</span>
                <span>Truy cập gợi ý ngay lập tức</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right - Register Form */}
        <div className="auth-form-section">
          <div className="auth-form-card">
            <div className="auth-form-header">
              <h2>Đăng ký tài khoản</h2>
              <p>Tạo tài khoản để sử dụng hệ thống</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-field">
                <label htmlFor="register-msv">
                  <span className="auth-field-icon">🎓</span>
                  Mã sinh viên
                </label>
                <input
                  id="register-msv"
                  type="text"
                  placeholder="Nhập mã sinh viên (VD: SV001)..."
                  value={msv}
                  onChange={(e) => setMsv(e.target.value)}
                  autoFocus
                />
                <span className="auth-field-hint">
                  Mã sinh viên phải đã tồn tại trong hệ thống (do Admin tạo)
                </span>
              </div>

              <div className="auth-field">
                <label htmlFor="register-username">
                  <span className="auth-field-icon">👤</span>
                  Tên đăng nhập
                </label>
                <input
                  id="register-username"
                  type="text"
                  placeholder="Tối thiểu 3 ký tự..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="register-password">
                  <span className="auth-field-icon">🔒</span>
                  Mật khẩu
                </label>
                <div className="auth-password-wrapper">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Tối thiểu 6 ký tự..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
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

              <div className="auth-field">
                <label htmlFor="register-confirm-password">
                  <span className="auth-field-icon">🔒</span>
                  Xác nhận mật khẩu
                </label>
                <input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập lại mật khẩu..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="auth-spinner"></span>
                    Đang đăng ký...
                  </>
                ) : (
                  <>Đăng ký</>
                )}
              </button>
            </form>

            <div className="auth-switch">
              <p>
                Đã có tài khoản?{' '}
                <Link to="/login" className="auth-switch-link">
                  Đăng nhập
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
