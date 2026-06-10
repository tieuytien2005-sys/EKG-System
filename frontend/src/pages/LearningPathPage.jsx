// ============================================
// LearningPathPage.jsx - Trang lộ trình học tập
// Admin: Chọn sinh viên + môn mục tiêu → hiện lộ trình
// User: Tự động dùng msv của mình
// Nâng cấp: Chia lộ trình theo học kỳ với giới hạn tín chỉ
// ============================================

import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import studentService from '../services/studentService'
import courseService from '../services/courseService'
import recommendationService from '../services/recommendationService'
import { toast } from 'react-toastify'

function LearningPathPage() {
  const { user, isAdmin } = useAuth()
  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [selectedMsv, setSelectedMsv] = useState('')
  const [targetCourse, setTargetCourse] = useState('')
  const [pathResult, setPathResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [maxTinChi, setMaxTinChi] = useState(18)

  // Autocomplete states - Sinh viên
  const [studentSearchText, setStudentSearchText] = useState('')
  const [showStudentDropdown, setShowStudentDropdown] = useState(false)
  const studentDropdownRef = useRef(null)

  // Autocomplete states - Môn mục tiêu
  const [targetSearchText, setTargetSearchText] = useState('')
  const [showTargetDropdown, setShowTargetDropdown] = useState(false)
  const targetDropdownRef = useRef(null)

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (studentDropdownRef.current && !studentDropdownRef.current.contains(e.target)) {
        setShowStudentDropdown(false)
      }
      if (targetDropdownRef.current && !targetDropdownRef.current.contains(e.target)) {
        setShowTargetDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    fetchData()
  }, [isAdmin, user])

  const fetchData = async () => {
    try {
      const promises = [courseService.getAll()]
      if (isAdmin) {
        promises.push(studentService.getAll())
      } else {
        setSelectedMsv(user?.msv || '')
      }
      const results = await Promise.all(promises)
      setCourses(results[0].data)
      if (isAdmin && results[1]) {
        setStudents(results[1].data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  // Filtered lists
  const filteredStudents = students.filter((sv) => {
    const text = studentSearchText.toLowerCase()
    return sv.msv.toLowerCase().includes(text) || sv.ho_ten.toLowerCase().includes(text)
  })

  const filteredCourses = courses.filter((c) => {
    const text = targetSearchText.toLowerCase()
    return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
  })

  // Handlers - Sinh viên
  const handleSelectStudent = (sv) => {
    setSelectedMsv(sv.msv)
    setStudentSearchText(`${sv.msv} - ${sv.ho_ten}`)
    setShowStudentDropdown(false)
    setPathResult(null)
  }

  const handleStudentSearchChange = (e) => {
    const val = e.target.value
    setStudentSearchText(val)
    setShowStudentDropdown(true)
    if (!val) {
      setSelectedMsv('')
      setPathResult(null)
    }
  }

  // Handlers - Môn mục tiêu
  const handleSelectTargetCourse = (c) => {
    setTargetCourse(c.ma_mon)
    setTargetSearchText(`${c.ma_mon} - ${c.ten_mon}`)
    setShowTargetDropdown(false)
    setPathResult(null)
  }

  const handleTargetSearchChange = (e) => {
    const val = e.target.value
    setTargetSearchText(val)
    setShowTargetDropdown(true)
    if (!val) {
      setTargetCourse('')
      setPathResult(null)
    }
  }

  // Tìm lộ trình
  const handleFindPath = async () => {
    if (!selectedMsv) {
      toast.warn('Vui lòng chọn sinh viên')
      return
    }
    if (!targetCourse) {
      toast.warn('Vui lòng chọn môn mục tiêu')
      return
    }
    setLoading(true)
    setPathResult(null)
    try {
      const res = await recommendationService.getLearningPath(selectedMsv, targetCourse, maxTinChi)
      setPathResult(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi tìm lộ trình')
    } finally {
      setLoading(false)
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

  // Tính tổng môn đã xong
  const totalCourses = pathResult
    ? pathResult.lo_trinh_theo_ky.reduce((sum, ky) => sum + ky.so_mon, 0)
    : 0

  return (
    <div>
      <div className="page-header">
        <h1>🗺️ Lộ Trình Học Tập</h1>
      </div>

      {/* Chọn SV + Môn mục tiêu */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, marginBottom: 16 }}>Tìm lộ trình đến môn mục tiêu</h2>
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
          <div className="form-group">
            <label>Môn mục tiêu</label>
            <div ref={targetDropdownRef} style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Gõ để tìm môn mục tiêu theo mã hoặc tên..."
                value={targetSearchText}
                onChange={handleTargetSearchChange}
                onFocus={() => setShowTargetDropdown(true)}
                autoComplete="off"
              />
              {showTargetDropdown && (
                <div style={dropdownStyle}>
                  {filteredCourses.length === 0 ? (
                    <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13, background: '#fff' }}>
                      Không tìm thấy môn học phù hợp
                    </div>
                  ) : (
                    filteredCourses.map((c) => (
                      <div
                        key={c.ma_mon}
                        onClick={() => handleSelectTargetCourse(c)}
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

          {/* Ô nhập tín chỉ tối đa */}
          <div className="form-group">
            <label>Tín chỉ tối đa mỗi kỳ</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
              <input
                type="number"
                min={6}
                max={25}
                value={maxTinChi}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === '') {
                    setMaxTinChi('')
                    return
                  }
                  setMaxTinChi(Number(val))
                  setPathResult(null)
                }}
                onBlur={() => {
                  const n = Number(maxTinChi)
                  if (!n || n < 6) setMaxTinChi(6)
                  else if (n > 25) setMaxTinChi(25)
                }}
                style={{
                  width: 80,
                  textAlign: 'center',
                  fontWeight: 600,
                  fontSize: 16,
                }}
              />
              <span style={{ color: '#94a3b8', fontSize: 13 }}>(6 – 25 tín chỉ)</span>
            </div>
          </div>

          <button className="btn btn-primary" onClick={handleFindPath} disabled={loading}>
            {loading ? 'Đang tìm...' : '🔍 Tìm lộ trình'}
          </button>
        </div>
      </div>

      {/* Kết quả lộ trình */}
      {pathResult && (
        <div>
          {pathResult.lo_trinh.length === 0 ? (
            <div className="card">
              <div className="result-summary">
                ✅ <strong>{pathResult.ho_ten}</strong> đã hoàn thành môn <strong>{pathResult.ten_mon_muc_tieu}</strong>!
              </div>
            </div>
          ) : (
            <>
              {/* Summary Bar */}
              {/* Summary Bar — xanh dương nhạt */}
              <div className="card" style={{
                marginBottom: 24,
                background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.12) 0%, rgba(14, 165, 233, 0.08) 100%)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 16,
                }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Lộ trình cho</div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: '#0c4a6e' }}>
                      {pathResult.ho_ten} → {pathResult.ten_mon_muc_tieu}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 28, fontWeight: 700, color: '#0ea5e9' }}>{pathResult.so_hoc_ky_con_lai}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Học kỳ</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 28, fontWeight: 700, color: '#38bdf8' }}>{totalCourses}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Môn học</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 28, fontWeight: 700, color: '#06b6d4' }}>{pathResult.tong_tin_chi_con_lai}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Tín chỉ</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 28, fontWeight: 700, color: '#0284c7' }}>{pathResult.max_tin_chi_moi_ky}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>TC/kỳ max</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Semester Timeline */}
              <div style={{ position: 'relative' }}>
                {pathResult.lo_trinh_theo_ky.map((ky, kyIndex) => (
                  <div key={ky.hoc_ky} style={{ position: 'relative', marginBottom: 24 }}>
                    {/* Timeline connector */}
                    {kyIndex < pathResult.lo_trinh_theo_ky.length - 1 && (
                      <div style={{
                        position: 'absolute',
                        left: 24,
                        top: '100%',
                        width: 3,
                        height: 24,
                        background: 'linear-gradient(to bottom, #34d399, #a7f3d0)',
                        zIndex: 1,
                      }} />
                    )}

                    <div className="card" style={{
                      borderLeft: '4px solid #34d399',
                      paddingLeft: 20,
                      transition: 'all 0.3s ease',
                      animation: `fadeInUp 0.4s ease ${kyIndex * 0.1}s both`,
                    }}>
                      {/* Semester Header */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 16,
                        flexWrap: 'wrap',
                        gap: 8,
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 44,
                            height: 44,
                            borderRadius: 12,
                            background: 'linear-gradient(135deg, #34d399, #10b981)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: 18,
                            color: '#fff',
                            boxShadow: '0 4px 12px rgba(52, 211, 153, 0.4)',
                          }}>
                            {ky.hoc_ky}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 16 }}>Học kỳ {ky.hoc_ky}</div>
                            <div style={{ fontSize: 13, color: '#94a3b8' }}>
                              {ky.so_mon} môn · {ky.so_tin_chi} tín chỉ
                            </div>
                          </div>
                        </div>
                        {/* Credit Progress Bar */}
                        <div style={{ minWidth: 140 }}>
                          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4, textAlign: 'right' }}>
                            {ky.so_tin_chi}/{pathResult.max_tin_chi_moi_ky} tín chỉ
                          </div>
                          <div style={{
                            height: 6,
                            background: '#e2e8f0',
                            borderRadius: 3,
                            overflow: 'hidden',
                          }}>
                            <div style={{
                              height: '100%',
                              width: `${Math.min((ky.so_tin_chi / pathResult.max_tin_chi_moi_ky) * 100, 100)}%`,
                              background: ky.so_tin_chi >= pathResult.max_tin_chi_moi_ky
                                ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                                : 'linear-gradient(90deg, #34d399, #10b981)',
                              borderRadius: 3,
                              transition: 'width 0.5s ease',
                            }} />
                          </div>
                        </div>
                      </div>

                      {/* Course Cards trong kỳ */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280, 1fr))',
                        gap: 10,
                      }}>
                        {ky.mon_hoc.map((mon) => (
                          <div
                            key={mon.ma_mon}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12,
                              padding: '12px 16px',
                              background: 'rgba(240, 253, 244, 0.8)',
                              borderRadius: 10,
                              border: '1px solid #d1fae5',
                              transition: 'all 0.2s ease',
                              cursor: 'default',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(209, 250, 229, 0.5)'
                              e.currentTarget.style.borderColor = '#34d399'
                              e.currentTarget.style.transform = 'translateY(-1px)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'rgba(240, 253, 244, 0.8)'
                              e.currentTarget.style.borderColor = '#d1fae5'
                              e.currentTarget.style.transform = 'translateY(0)'
                            }}
                          >
                            <div style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              background: 'rgba(52, 211, 153, 0.15)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 13,
                              fontWeight: 700,
                              color: '#059669',
                              flexShrink: 0,
                            }}>
                              {mon.buoc}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{
                                fontWeight: 600,
                                fontSize: 14,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}>
                                {mon.ten_mon}
                              </div>
                              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                                {mon.ma_mon} · {mon.so_tin_chi} TC
                                {mon.hoc_ky_goi_y && (
                                  <span style={{ marginLeft: 6, color: '#64748b' }}>
                                    · HK gợi ý: {mon.hoc_ky_goi_y}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="badge badge-warning" style={{ flexShrink: 0, fontSize: 11 }}>
                              Chưa học
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* CSS Animation */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}

export default LearningPathPage
