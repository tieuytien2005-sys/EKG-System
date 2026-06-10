// ============================================
// MyCoursesPage.jsx - Trang quản lý môn học đã hoàn thành
// Dành cho user (sinh viên) tự nhập/xóa môn học
// Xem và cập nhật dựa trên msv của chính mình
// ============================================

import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import studentService from '../services/studentService'
import courseService from '../services/courseService'
import { toast } from 'react-toastify'

function MyCoursesPage() {
  const { user } = useAuth()
  const msv = user?.msv

  const [completedCourses, setCompletedCourses] = useState([])
  const [allCourses, setAllCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    ma_mon: '',
    diem: '',
    hoc_ky: '',
  })

  // Autocomplete states
  const [courseSearchText, setCourseSearchText] = useState('')
  const [showCourseDropdown, setShowCourseDropdown] = useState(false)
  const dropdownRef = useRef(null)

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowCourseDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (msv) {
      fetchData()
    }
  }, [msv])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [completedRes, coursesRes] = await Promise.all([
        studentService.getCompletedCourses(msv),
        courseService.getAll(),
      ])
      setCompletedCourses(completedRes.data)
      setAllCourses(coursesRes.data)
    } catch (err) {
      toast.error('Lỗi tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  // Lọc danh sách môn chưa hoàn thành để hiển thị trong dropdown
  const completedCodes = new Set(completedCourses.map((c) => c.ma_mon))
  const availableCourses = allCourses.filter((c) => !completedCodes.has(c.ma_mon))

  // Lọc danh sách theo search text
  const filteredCourses = availableCourses.filter((c) => {
    const text = courseSearchText.toLowerCase()
    return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
  })

  const handleOpenForm = () => {
    setFormData({ ma_mon: '', diem: '', hoc_ky: '' })
    setCourseSearchText('')
    setShowCourseDropdown(false)
    setShowForm(true)
  }

  // Chọn môn từ dropdown
  const handleSelectCourse = (course) => {
    setFormData({ ...formData, ma_mon: course.ma_mon })
    setCourseSearchText(`${course.ma_mon} - ${course.ten_mon}`)
    setShowCourseDropdown(false)
  }

  // Xử lý khi user gõ vào ô tìm kiếm
  const handleCourseSearchChange = (e) => {
    const val = e.target.value
    setCourseSearchText(val)
    setShowCourseDropdown(true)
    // Nếu user xóa hết thì clear ma_mon
    if (!val) {
      setFormData({ ...formData, ma_mon: '' })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.ma_mon) {
      toast.warn('Vui lòng chọn hoặc nhập mã môn học')
      return
    }
    if (!formData.diem && formData.diem !== 0) {
      toast.warn('Vui lòng nhập điểm số')
      return
    }
    const diem = parseFloat(formData.diem)
    if (isNaN(diem) || diem < 0 || diem > 10) {
      toast.warn('Điểm phải từ 0 đến 10')
      return
    }
    setSubmitting(true)
    try {
      await studentService.addCompletedCourse(msv, {
        ma_mon: formData.ma_mon,
        diem: diem,
        hoc_ky: formData.hoc_ky || null,
      })
      toast.success('Đã thêm môn học thành công!')
      setShowForm(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi thêm môn học')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (ma_mon, ten_mon) => {
    if (!window.confirm(`Xóa môn "${ten_mon}" khỏi danh sách đã hoàn thành?`)) return
    try {
      await studentService.deleteCompletedCourse(msv, ma_mon)
      toast.success('Đã xóa môn học')
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi xóa môn học')
    }
  }

  const getDiemClass = (diem) => {
    if (diem >= 8.5) return 'badge-success'
    if (diem >= 7) return 'badge-info'
    if (diem >= 5) return 'badge-warning'
    return 'badge-danger'
  }

  const getDiemLabel = (diem) => {
    if (diem >= 8.5) return 'Xuất sắc'
    if (diem >= 7) return 'Giỏi'
    if (diem >= 5.5) return 'Khá'
    if (diem >= 5) return 'Trung bình'
    return 'Yếu'
  }

  if (!msv) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <p style={{ color: '#64748b' }}>Tài khoản chưa được liên kết với sinh viên.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1>📚 Môn Học Đã Hoàn Thành</h1>
        <button className="btn btn-primary" onClick={handleOpenForm}>
          + Thêm môn học
        </button>
      </div>

      {/* Thông tin sinh viên */}
      <div className="card" style={{ marginBottom: 24, padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, flexShrink: 0,
          }}>
            👤
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{user?.ho_ten || user?.username}</div>
            <div style={{ color: '#64748b', fontSize: 13 }}>Mã sinh viên: <strong>{msv}</strong></div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#6366f1' }}>{completedCourses.length}</div>
            <div style={{ color: '#64748b', fontSize: 13 }}>môn đã hoàn thành</div>
          </div>
        </div>
      </div>

      {/* Danh sách môn đã hoàn thành */}
      {loading ? (
        <div className="loading">Đang tải...</div>
      ) : completedCourses.length === 0 ? (
        <div className="card empty-state">
          <p>Bạn chưa có môn nào được ghi nhận.<br />
            Hãy nhấn <strong>+ Thêm môn học</strong> để bắt đầu.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn</th>
                <th>Điểm</th>
                <th>Xếp loại</th>
                <th>Học kỳ</th>
                <th style={{ width: 80 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {completedCourses.map((m) => (
                <tr key={m.ma_mon}>
                  <td><strong>{m.ma_mon}</strong></td>
                  <td>{m.ten_mon}</td>
                  <td>
                    <span className={`badge ${getDiemClass(m.diem)}`} style={{ fontSize: 14, fontWeight: 700 }}>
                      {m.diem}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getDiemClass(m.diem)}`} style={{ fontSize: 13 }}>{getDiemLabel(m.diem)}</span>
                  </td>
                  <td>{m.hoc_ky || '—'}</td>
                  <td>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '3px 10px', fontSize: 12 }}
                      onClick={() => handleDelete(m.ma_mon, m.ten_mon)}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal thêm môn học */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>📝 Thêm môn học đã hoàn thành</h2>
            <p style={{ color: '#64748b', fontSize: 13, marginBottom: 20 }}>
              Sinh viên: <strong>{msv}</strong>
            </p>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Môn học <span style={{ color: '#ef4444' }}>*</span></label>
                {availableCourses.length === 0 ? (
                  <p style={{ color: '#64748b', fontStyle: 'italic' }}>
                    Bạn đã hoàn thành tất cả các môn có trong hệ thống.
                  </p>
                ) : (
                  <div ref={dropdownRef} style={{ position: 'relative' }}>
                    <input
                      type="text"
                      placeholder="Gõ để tìm môn học hoặc chọn từ danh sách..."
                      value={courseSearchText}
                      onChange={handleCourseSearchChange}
                      onFocus={() => setShowCourseDropdown(true)}
                      autoComplete="off"
                    />
                    {showCourseDropdown && (
                      <div style={{
                        position: 'absolute', top: '100%', left: 0, right: 0,
                        background: '#ffffff', border: '1px solid #e2e8f0',
                        borderRadius: 8, maxHeight: 200, overflowY: 'auto',
                        zIndex: 1000, marginTop: 4,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                      }}>
                        {filteredCourses.length === 0 ? (
                          <div style={{ padding: '10px 14px', color: '#64748b', fontSize: 13 }}>
                            Không tìm thấy môn học phù hợp
                          </div>
                        ) : (
                          filteredCourses.map((c) => (
                            <div
                              key={c.ma_mon}
                              onClick={() => handleSelectCourse(c)}
                              style={{
                                padding: '10px 14px', cursor: 'pointer',
                                borderBottom: '1px solid #e2e8f0',
                                fontSize: 14, transition: 'background 0.15s',
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                            >
                              <strong style={{ color: '#4f46e5' }}>{c.ma_mon}</strong>
                              <span style={{ color: '#64748b', marginLeft: 8 }}>— {c.ten_mon}</span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Điểm (0 – 10) <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="VD: 8.5"
                  value={formData.diem}
                  onChange={(e) => setFormData({ ...formData, diem: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Học kỳ (tuỳ chọn)</label>
                <input
                  type="text"
                  placeholder="VD: HK1-2024"
                  value={formData.hoc_ky}
                  onChange={(e) => setFormData({ ...formData, hoc_ky: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || availableCourses.length === 0}
                >
                  {submitting ? 'Đang lưu...' : '✅ Xác nhận'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyCoursesPage
