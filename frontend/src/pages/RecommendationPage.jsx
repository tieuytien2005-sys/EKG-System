// ============================================
// RecommendationPage.jsx - Trang gợi ý môn tiếp theo
// Admin: Chọn sinh viên → hiển thị gợi ý
// User: Tự động dùng msv của mình
// ============================================

import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import studentService from '../services/studentService'
import courseService from '../services/courseService'
import recommendationService from '../services/recommendationService'
import { toast } from 'react-toastify'

function RecommendationPage() {
  const { user, isAdmin } = useAuth()
  const [students, setStudents] = useState([])
  const [selectedMsv, setSelectedMsv] = useState('')
  const [recommendation, setRecommendation] = useState(null)
  const [loading, setLoading] = useState(false)

  // Kiểm tra tiên quyết thiếu
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [missingResult, setMissingResult] = useState(null)

  // Autocomplete states - Sinh viên
  const [studentSearchText, setStudentSearchText] = useState('')
  const [showStudentDropdown, setShowStudentDropdown] = useState(false)
  const studentDropdownRef = useRef(null)

  // Autocomplete states - Môn kiểm tra tiên quyết
  const [courseCheckSearchText, setCourseCheckSearchText] = useState('')
  const [showCourseCheckDropdown, setShowCourseCheckDropdown] = useState(false)
  const courseCheckDropdownRef = useRef(null)

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (studentDropdownRef.current && !studentDropdownRef.current.contains(e.target)) {
        setShowStudentDropdown(false)
      }
      if (courseCheckDropdownRef.current && !courseCheckDropdownRef.current.contains(e.target)) {
        setShowCourseCheckDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (isAdmin) {
      fetchStudents()
    } else {
      // User: tự động set msv của mình
      setSelectedMsv(user?.msv || '')
    }
    fetchCourses()
  }, [isAdmin, user])

  const fetchStudents = async () => {
    try {
      const res = await studentService.getAll()
      setStudents(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchCourses = async () => {
    try {
      const res = await courseService.getAll()
      setCourses(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  // Filtered lists
  const filteredStudents = students.filter((sv) => {
    const text = studentSearchText.toLowerCase()
    return sv.msv.toLowerCase().includes(text) || sv.ho_ten.toLowerCase().includes(text)
  })

  const filteredCheckCourses = courses.filter((c) => {
    const text = courseCheckSearchText.toLowerCase()
    return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
  })

  // Handlers - Sinh viên
  const handleSelectStudent = (sv) => {
    setSelectedMsv(sv.msv)
    setStudentSearchText(`${sv.msv} - ${sv.ho_ten}`)
    setShowStudentDropdown(false)
    setRecommendation(null)
    setMissingResult(null)
  }

  const handleStudentSearchChange = (e) => {
    const val = e.target.value
    setStudentSearchText(val)
    setShowStudentDropdown(true)
    if (!val) {
      setSelectedMsv('')
      setRecommendation(null)
      setMissingResult(null)
    }
  }

  // Handlers - Môn kiểm tra tiên quyết
  const handleSelectCheckCourse = (c) => {
    setSelectedCourse(c.ma_mon)
    setCourseCheckSearchText(`${c.ma_mon} - ${c.ten_mon}`)
    setShowCourseCheckDropdown(false)
    setMissingResult(null)
  }

  const handleCourseCheckSearchChange = (e) => {
    const val = e.target.value
    setCourseCheckSearchText(val)
    setShowCourseCheckDropdown(true)
    if (!val) {
      setSelectedCourse('')
      setMissingResult(null)
    }
  }

  // Lấy gợi ý môn tiếp theo
  const handleGetRecommendation = async () => {
    if (!selectedMsv) {
      toast.warn('Vui lòng chọn sinh viên')
      return
    }
    setLoading(true)
    setRecommendation(null)
    try {
      const res = await recommendationService.getNextCourses(selectedMsv)
      setRecommendation(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi lấy gợi ý')
    } finally {
      setLoading(false)
    }
  }

  // Kiểm tra tiên quyết thiếu
  const handleCheckPrerequisites = async () => {
    if (!selectedMsv) {
      toast.warn('Vui lòng chọn sinh viên')
      return
    }
    if (!selectedCourse) {
      toast.warn('Vui lòng chọn môn học')
      return
    }
    try {
      const res = await recommendationService.getMissingPrerequisites(selectedMsv, selectedCourse)
      setMissingResult(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi kiểm tra tiên quyết')
    }
  }

  // Dropdown style chung — nền trắng
  const dropdownStyle = {
    position: 'absolute', top: '100%', left: 0, right: 0,
    background: '#ffffff', border: '1px solid #e2e8f0',
    borderRadius: 8, maxHeight: 200, overflowY: 'auto',
    zIndex: 1000, marginTop: 4,
    boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
  }

  const dropdownItemStyle = {
    padding: '10px 14px', cursor: 'pointer',
    borderBottom: '1px solid #f1f5f9',
    fontSize: 14, transition: 'background 0.15s',
    color: '#1e293b',
  }

  return (
    <div>
      <div className="page-header">
        <h1>💡 Gợi Ý Môn Học Tiếp Theo</h1>
      </div>

      {/* Chọn sinh viên */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, marginBottom: 16 }}>
          {isAdmin ? 'Chọn sinh viên' : `Sinh viên: ${user?.msv || ''}`}
        </h2>
        <div className="select-group">
          {isAdmin ? (
            <div className="form-group">
              <label>Sinh viên</label>
              <div ref={studentDropdownRef} style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Gõ để tìm sinh viên theo mã hoặc tên..."
                  value={studentSearchText}
                  onChange={handleStudentSearchChange}
                  onFocus={() => setShowStudentDropdown(true)}
                  autoComplete="off"
                />
                {showStudentDropdown && (
                  <div style={dropdownStyle}>
                    {filteredStudents.length === 0 ? (
                      <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13, background: '#fff' }}>
                        Không tìm thấy sinh viên phù hợp
                      </div>
                    ) : (
                      filteredStudents.map((sv) => (
                        <div
                          key={sv.msv}
                          onClick={() => handleSelectStudent(sv)}
                          style={dropdownItemStyle}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <strong style={{ color: '#4f46e5' }}>{sv.msv}</strong>
                          <span style={{ color: '#64748b', marginLeft: 8 }}>— {sv.ho_ten}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label>Mã sinh viên</label>
              <input type="text" value={selectedMsv} disabled />
            </div>
          )}
          <button className="btn btn-primary" onClick={handleGetRecommendation} disabled={loading}>
            {loading ? 'Đang tìm...' : '🔍 Tìm môn gợi ý'}
          </button>
        </div>
      </div>

      {/* Kết quả gợi ý */}
      {recommendation && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="result-summary info">
            ℹ️ Tìm thấy <strong>{recommendation.so_mon_goi_y} môn</strong> mà <strong>{recommendation.ho_ten}</strong> đủ điều kiện đăng ký
          </div>

          {recommendation.mon_goi_y.length === 0 ? (
            <p style={{ color: '#64748b' }}>Không có môn nào đủ điều kiện hoặc đã hoàn thành tất cả.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã môn</th>
                  <th>Tên môn</th>
                  <th>Tín chỉ</th>
                  <th>HK gợi ý</th>
                  <th>Lý do</th>
                </tr>
              </thead>
              <tbody>
                {recommendation.mon_goi_y.map((m) => (
                  <tr key={m.ma_mon}>
                    <td><strong>{m.ma_mon}</strong></td>
                    <td>{m.ten_mon}</td>
                    <td><span className="badge badge-info">{m.so_tin_chi} TC</span></td>
                    <td>{m.hoc_ky_goi_y ? `HK${m.hoc_ky_goi_y}` : '—'}</td>
                    <td style={{ color: '#16a34a', fontSize: 13 }}>{m.ly_do}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Kiểm tra tiên quyết thiếu */}
      <div className="card">
        <h2 style={{ fontSize: 16, marginBottom: 16 }}>🔎 Kiểm tra tiên quyết còn thiếu</h2>
        <div className="select-group">
          <div className="form-group">
            <label>Môn muốn kiểm tra</label>
            <div ref={courseCheckDropdownRef} style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Gõ để tìm môn học theo mã hoặc tên..."
                value={courseCheckSearchText}
                onChange={handleCourseCheckSearchChange}
                onFocus={() => setShowCourseCheckDropdown(true)}
                autoComplete="off"
              />
              {showCourseCheckDropdown && (
                <div style={dropdownStyle}>
                  {filteredCheckCourses.length === 0 ? (
                    <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13, background: '#fff' }}>
                      Không tìm thấy môn học phù hợp
                    </div>
                  ) : (
                    filteredCheckCourses.map((c) => (
                      <div
                        key={c.ma_mon}
                        onClick={() => handleSelectCheckCourse(c)}
                        style={dropdownItemStyle}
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
          </div>
          <button className="btn btn-primary" onClick={handleCheckPrerequisites}>🔍 Kiểm tra</button>
        </div>

        {missingResult && (
          <div style={{ marginTop: 20 }}>
            <div className={`result-summary ${missingResult.du_dieu_kien ? '' : 'warning'}`}>
              {missingResult.du_dieu_kien
                ? `✅ ${missingResult.ho_ten} ĐỦ điều kiện học ${missingResult.ten_mon_kiem_tra}`
                : `⚠️ ${missingResult.ho_ten} CHƯA đủ điều kiện học ${missingResult.ten_mon_kiem_tra}`
              }
            </div>

            {missingResult.mon_tien_quyet_thieu.length > 0 && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn</th>
                    <th>Tín chỉ</th>
                    <th>Loại</th>
                  </tr>
                </thead>
                <tbody>
                  {missingResult.mon_tien_quyet_thieu.map((m) => (
                    <tr key={m.ma_mon}>
                      <td><strong>{m.ma_mon}</strong></td>
                      <td>{m.ten_mon}</td>
                      <td>{m.so_tin_chi} TC</td>
                      <td>
                        <span className={`badge ${m.loai === 'truc_tiep' ? 'badge-danger' : 'badge-warning'}`}>
                          {m.loai === 'truc_tiep' ? 'Trực tiếp' : 'Gián tiếp'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default RecommendationPage
