// ============================================
// StudentsPage.jsx - Trang quản lý sinh viên (Admin)
// CRUD sinh viên + quản lý môn đã hoàn thành
// Admin có thể thêm/xóa môn hoàn thành cho bất kỳ SV
// ============================================

import React, { useState, useEffect, useRef, useCallback } from 'react'
import studentService from '../services/studentService'
import courseService from '../services/courseService'
import majorService from '../services/majorService'
import { toast } from 'react-toastify'

function StudentsPage() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [formData, setFormData] = useState({ msv: '', ho_ten: '', khoa: 'Công nghệ thông tin', khoa_hoc: '', ma_nganh: '' })

  // Danh sách ngành học
  const [majors, setMajors] = useState([])

  // Tìm kiếm sinh viên
  const [searchText, setSearchText] = useState('')

  // Chi tiết sinh viên (xem môn đã hoàn thành)
  const [selectedStudent, setSelectedStudent] = useState(null)

  // Thêm môn hoàn thành
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [allCourses, setAllCourses] = useState([])
  const [courseFormData, setCourseFormData] = useState({ ma_mon: '', diem: '', hoc_ky: '' })
  const [submittingCourse, setSubmittingCourse] = useState(false)

  // Autocomplete states
  const [courseSearchText, setCourseSearchText] = useState('')
  const [showCourseDropdown, setShowCourseDropdown] = useState(false)
  const courseDropdownRef = useRef(null)

  // Major autocomplete states
  const [majorSearchText, setMajorSearchText] = useState('')
  const [showMajorDropdown, setShowMajorDropdown] = useState(false)
  const majorDropdownRef = useRef(null)

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (courseDropdownRef.current && !courseDropdownRef.current.contains(e.target)) {
        setShowCourseDropdown(false)
      }
      if (majorDropdownRef.current && !majorDropdownRef.current.contains(e.target)) {
        setShowMajorDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    fetchStudents()
    fetchCourses()
    fetchMajors()
  }, [])

  const fetchStudents = async () => {
    try {
      const res = await studentService.getAll()
      setStudents(res.data)
    } catch (err) {
      toast.error('Lỗi tải danh sách sinh viên')
    } finally {
      setLoading(false)
    }
  }

  const fetchCourses = async () => {
    try {
      const res = await courseService.getAll()
      setAllCourses(res.data)
    } catch (err) {
      console.error('Lỗi tải danh sách môn học', err)
    }
  }

  const fetchMajors = async () => {
    try {
      const res = await majorService.getAll()
      setMajors(res.data)
    } catch (err) {
      console.error('Lỗi tải danh sách ngành học', err)
    }
  }

  // Mở form thêm mới
  const handleAdd = () => {
    setEditingStudent(null)
    setFormData({ msv: '', ho_ten: '', khoa: 'Công nghệ thông tin', khoa_hoc: '', ma_nganh: '' })
    setMajorSearchText('')
    setShowMajorDropdown(false)
    setShowForm(true)
  }

  // Mở form chỉnh sửa
  const handleEdit = (student) => {
    setEditingStudent(student)
    setFormData({ msv: student.msv, ho_ten: student.ho_ten, khoa: student.khoa || '', khoa_hoc: student.khoa_hoc || '', ma_nganh: student.ma_nganh || '' })
    // Hiển thị text cho mã ngành hiện tại
    if (student.ma_nganh) {
      const found = majors.find(m => m.ma_nganh === student.ma_nganh)
      setMajorSearchText(found ? `${found.ma_nganh} — ${found.ten_nganh}` : student.ma_nganh)
    } else {
      setMajorSearchText('')
    }
    setShowMajorDropdown(false)
    setShowForm(true)
  }

  // Lọc danh sách ngành theo text tìm kiếm
  const filteredMajors = majors.filter((m) => {
    const text = majorSearchText.toLowerCase()
    return m.ma_nganh.toLowerCase().includes(text) || m.ten_nganh.toLowerCase().includes(text)
  })

  // Chọn ngành từ dropdown
  const handleSelectMajorItem = (major) => {
    setFormData({ ...formData, ma_nganh: major.ma_nganh })
    setMajorSearchText(`${major.ma_nganh} — ${major.ten_nganh}`)
    setShowMajorDropdown(false)
  }

  // Xử lý khi user gõ vào ô mã ngành
  const handleMajorSearchChange = (e) => {
    const val = e.target.value
    setMajorSearchText(val)
    setShowMajorDropdown(true)
    // Lưu trực tiếp giá trị nhập vào formData (cho phép tự nhập)
    setFormData({ ...formData, ma_nganh: val.trim() })
  }

  // Xóa mã ngành đã chọn
  const handleClearMajor = () => {
    setMajorSearchText('')
    setFormData({ ...formData, ma_nganh: '' })
    setShowMajorDropdown(false)
  }

  // Submit form (tạo mới hoặc cập nhật)
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingStudent) {
        await studentService.update(editingStudent.msv, formData)
        toast.success('Cập nhật sinh viên thành công!')
      } else {
        await studentService.create(formData)
        toast.success('Thêm sinh viên thành công!')
      }
      setShowForm(false)
      fetchStudents()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Đã xảy ra lỗi')
    }
  }

  // Xóa sinh viên
  const handleDelete = async (msv) => {
    if (!window.confirm(`Xóa sinh viên ${msv}?`)) return
    try {
      await studentService.delete(msv)
      toast.success('Đã xóa sinh viên')
      fetchStudents()
      if (selectedStudent?.msv === msv) setSelectedStudent(null)
    } catch (err) {
      toast.error('Lỗi xóa sinh viên')
    }
  }

  // Xem chi tiết sinh viên (kèm môn đã hoàn thành)
  const handleViewDetail = async (msv) => {
    try {
      const res = await studentService.getByMsv(msv)
      setSelectedStudent(res.data)
    } catch (err) {
      toast.error('Lỗi tải chi tiết sinh viên')
    }
  }

  // ---- Quản lý môn hoàn thành ----

  // Danh sách môn chưa hoàn thành (để hiển thị trong dropdown)
  const completedCodes = selectedStudent
    ? new Set(selectedStudent.mon_da_hoan_thanh.map((m) => m.ma_mon))
    : new Set()
  const availableCourses = allCourses.filter((c) => !completedCodes.has(c.ma_mon))

  // Lọc danh sách theo search text
  const filteredCourses = availableCourses.filter((c) => {
    const text = courseSearchText.toLowerCase()
    return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
  })

  // Mở form thêm môn hoàn thành
  const handleOpenCourseForm = () => {
    setCourseFormData({ ma_mon: '', diem: '', hoc_ky: '' })
    setCourseSearchText('')
    setShowCourseDropdown(false)
    setShowCourseForm(true)
  }

  // Chọn môn từ dropdown
  const handleSelectCourseItem = (course) => {
    setCourseFormData({ ...courseFormData, ma_mon: course.ma_mon })
    setCourseSearchText(`${course.ma_mon} - ${course.ten_mon}`)
    setShowCourseDropdown(false)
  }

  // Xử lý khi user gõ vào ô tìm kiếm
  const handleCourseSearchChange = (e) => {
    const val = e.target.value
    setCourseSearchText(val)
    setShowCourseDropdown(true)
    if (!val) {
      setCourseFormData({ ...courseFormData, ma_mon: '' })
    }
  }

  // Submit thêm môn hoàn thành
  const handleSubmitCourse = async (e) => {
    e.preventDefault()
    if (!courseFormData.ma_mon) {
      toast.warn('Vui lòng chọn hoặc nhập mã môn học')
      return
    }
    if (!courseFormData.diem && courseFormData.diem !== 0) {
      toast.warn('Vui lòng nhập điểm số')
      return
    }
    const diem = parseFloat(courseFormData.diem)
    if (isNaN(diem) || diem < 0 || diem > 10) {
      toast.warn('Điểm phải từ 0 đến 10')
      return
    }
    setSubmittingCourse(true)
    try {
      await studentService.addCompletedCourse(selectedStudent.msv, {
        ma_mon: courseFormData.ma_mon,
        diem: diem,
        hoc_ky: courseFormData.hoc_ky || null,
      })
      toast.success('Đã thêm môn hoàn thành!')
      setShowCourseForm(false)
      // Reload chi tiết sinh viên
      handleViewDetail(selectedStudent.msv)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi thêm môn hoàn thành')
    } finally {
      setSubmittingCourse(false)
    }
  }

  // Xóa môn hoàn thành
  const handleDeleteCourse = async (ma_mon, ten_mon) => {
    if (!window.confirm(`Xóa môn "${ten_mon}" khỏi danh sách hoàn thành của ${selectedStudent.ho_ten}?`)) return
    try {
      await studentService.deleteCompletedCourse(selectedStudent.msv, ma_mon)
      toast.success('Đã xóa môn hoàn thành')
      handleViewDetail(selectedStudent.msv)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi xóa môn hoàn thành')
    }
  }

  // Lọc danh sách sinh viên theo từ khóa tìm kiếm
  const filteredStudents = students.filter((sv) => {
    if (!searchText.trim()) return true
    const text = searchText.toLowerCase()
    return (
      sv.msv.toLowerCase().includes(text) ||
      sv.ho_ten.toLowerCase().includes(text) ||
      (sv.khoa || '').toLowerCase().includes(text) ||
      (sv.khoa_hoc || '').toLowerCase().includes(text)
    )
  })

  if (loading) return <div className="loading">Đang tải...</div>

  return (
    <div>
      <div className="page-header">
        <h1>👨‍🎓 Quản Lý Sinh Viên</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{
              position: 'absolute', left: 12, color: '#64748b',
              fontSize: 15, pointerEvents: 'none',
            }}>🔍</span>
            <input
              type="text"
              placeholder="Tìm theo mã SV, họ tên, khoa, khóa..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{
                paddingLeft: 36, paddingRight: searchText ? 32 : 12,
                width: 320, height: 38, fontSize: 14,
                background: '#ffffff', border: '1px solid #e2e8f0',
                borderRadius: 8, color: '#1e293b', outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => e.target.style.borderColor = '#10b981'}
              onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
            />
            {searchText && (
              <button
                onClick={() => setSearchText('')}
                style={{
                  position: 'absolute', right: 8, background: 'none',
                  border: 'none', color: '#94a3b8', cursor: 'pointer',
                  fontSize: 16, padding: '2px 4px', lineHeight: 1,
                }}
                title="Xóa tìm kiếm"
              >✕</button>
            )}
          </div>
          <button className="btn btn-primary" onClick={handleAdd}>+ Thêm sinh viên</button>
        </div>
      </div>
      {searchText && (
        <div style={{ marginBottom: 12, fontSize: 13, color: '#94a3b8' }}>
          Tìm thấy <strong style={{ color: '#10b981' }}>{filteredStudents.length}</strong>/{students.length} sinh viên
        </div>
      )}

      {/* Bảng danh sách */}
      {filteredStudents.length === 0 && !searchText ? (
        <div className="card empty-state">
          <p>Chưa có sinh viên. Hãy thêm mới hoặc seed dữ liệu mẫu.</p>
        </div>
      ) : filteredStudents.length === 0 && searchText ? (
        <div className="card empty-state">
          <p>Không tìm thấy sinh viên phù hợp với từ khóa "<strong>{searchText}</strong>"</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã SV</th>
                <th>Họ và tên</th>
                <th>Khoa</th>
                <th>Khóa</th>
                <th>Mã ngành</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((sv) => (
                <tr key={sv.msv}>
                  <td><strong>{sv.msv}</strong></td>
                  <td>{sv.ho_ten}</td>
                  <td>{sv.khoa || '—'}</td>
                  <td>{sv.khoa_hoc || '—'}</td>
                  <td>
                    {sv.ma_nganh ? (
                      <span className="badge badge-success" style={{ fontSize: 12 }}>{sv.ma_nganh}</span>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: 13 }}>—</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleViewDetail(sv.msv)}>
                        Chi tiết
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleEdit(sv)}>
                        Sửa
                      </button>
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleDelete(sv.msv)}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Chi tiết sinh viên - Môn đã hoàn thành */}
      {selectedStudent && (
        <div className="card" style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2>📋 Môn đã hoàn thành — {selectedStudent.ho_ten} ({selectedStudent.msv})</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" style={{ fontSize: 13 }} onClick={handleOpenCourseForm}>
                + Thêm môn hoàn thành
              </button>
              <button className="btn btn-secondary" onClick={() => setSelectedStudent(null)}>Đóng</button>
            </div>
          </div>
          {selectedStudent.mon_da_hoan_thanh.length === 0 ? (
            <p style={{ color: '#64748b' }}>Sinh viên chưa hoàn thành môn nào. Nhấn <strong>+ Thêm môn hoàn thành</strong> để thêm.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã môn</th>
                  <th>Tên môn</th>
                  <th>Điểm</th>
                  <th>Học kỳ</th>
                  <th style={{ width: 80 }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {selectedStudent.mon_da_hoan_thanh.map((m) => (
                  <tr key={m.ma_mon}>
                    <td><strong>{m.ma_mon}</strong></td>
                    <td>{m.ten_mon}</td>
                    <td>
                      <span className={`badge ${m.diem >= 8 ? 'badge-success' : m.diem >= 5 ? 'badge-warning' : 'badge-danger'}`}>
                        {m.diem}
                      </span>
                    </td>
                    <td>{m.hoc_ky || '—'}</td>
                    <td>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '3px 10px', fontSize: 12 }}
                        onClick={() => handleDeleteCourse(m.ma_mon, m.ten_mon)}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modal Form thêm/sửa sinh viên */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingStudent ? 'Sửa sinh viên' : 'Thêm sinh viên mới'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Mã sinh viên</label>
                <input
                  type="text" required
                  disabled={!!editingStudent}
                  value={formData.msv}
                  onChange={(e) => setFormData({ ...formData, msv: e.target.value })}
                  onInvalid={(e) => e.target.setCustomValidity('Vui lòng nhập mã sinh viên')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="VD: SV006"
                />
              </div>
              <div className="form-group">
                <label>Họ và tên</label>
                <input
                  type="text" required
                  value={formData.ho_ten}
                  onChange={(e) => setFormData({ ...formData, ho_ten: e.target.value })}
                  onInvalid={(e) => e.target.setCustomValidity('Vui lòng nhập họ và tên')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="VD: Nguyễn Văn A"
                />
              </div>
              <div className="form-group">
                <label>Khoa</label>
                <input
                  type="text"
                  value={formData.khoa}
                  onChange={(e) => setFormData({ ...formData, khoa: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Khóa học</label>
                <input
                  type="text"
                  value={formData.khoa_hoc}
                  onChange={(e) => setFormData({ ...formData, khoa_hoc: e.target.value })}
                  placeholder="VD: K66"
                />
              </div>
              <div className="form-group">
                <label>Mã ngành</label>
                <div ref={majorDropdownRef} style={{ position: 'relative' }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Gõ mã ngành hoặc chọn từ danh sách..."
                      value={majorSearchText}
                      onChange={handleMajorSearchChange}
                      onFocus={() => setShowMajorDropdown(true)}
                      autoComplete="off"
                      style={{ paddingRight: majorSearchText ? 32 : 12 }}
                    />
                    {majorSearchText && (
                      <button
                        type="button"
                        onClick={handleClearMajor}
                        style={{
                          position: 'absolute', right: 8, background: 'none',
                          border: 'none', color: '#94a3b8', cursor: 'pointer',
                          fontSize: 16, padding: '2px 4px', lineHeight: 1,
                        }}
                        title="Xóa mã ngành"
                      >✕</button>
                    )}
                  </div>
                  {showMajorDropdown && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, right: 0,
                      background: '#ffffff', border: '1px solid #e2e8f0',
                      borderRadius: 8, maxHeight: 200, overflowY: 'auto',
                      zIndex: 1000, marginTop: 4,
                      boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                    }}>
                      {filteredMajors.length === 0 ? (
                        <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13 }}>
                          {majorSearchText
                            ? <span>Không tìm thấy ngành — sẽ dùng "<strong style={{ color: '#10b981' }}>{majorSearchText.trim()}</strong>" làm mã ngành</span>
                            : 'Chưa có ngành nào trong hệ thống'}
                        </div>
                      ) : (
                        filteredMajors.map((m) => (
                          <div
                            key={m.ma_nganh}
                            onClick={() => handleSelectMajorItem(m)}
                            style={{
                              padding: '10px 14px', cursor: 'pointer',
                              borderBottom: '1px solid #f1f5f9',
                              fontSize: 14, transition: 'background 0.15s',
                              color: '#1e293b',
                              background: formData.ma_nganh === m.ma_nganh ? '#f0fdf4' : 'transparent',
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                            onMouseLeave={(e) => e.currentTarget.style.background = formData.ma_nganh === m.ma_nganh ? '#f0fdf4' : 'transparent'}
                          >
                            <strong style={{ color: '#059669' }}>{m.ma_nganh}</strong>
                            <span style={{ color: '#64748b', marginLeft: 8 }}>— {m.ten_nganh}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">{editingStudent ? 'Cập nhật' : 'Thêm mới'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form thêm môn hoàn thành */}
      {showCourseForm && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowCourseForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>📝 Thêm môn hoàn thành</h2>
            <p style={{ color: '#64748b', fontSize: 13, marginBottom: 20 }}>
              Sinh viên: <strong>{selectedStudent.ho_ten} ({selectedStudent.msv})</strong>
            </p>
            <form onSubmit={handleSubmitCourse}>
              <div className="form-group">
                <label>Môn học <span style={{ color: '#ef4444' }}>*</span></label>
                {availableCourses.length === 0 ? (
                  <p style={{ color: '#64748b', fontStyle: 'italic' }}>
                    Sinh viên đã hoàn thành tất cả các môn trong hệ thống.
                  </p>
                ) : (
                  <div ref={courseDropdownRef} style={{ position: 'relative' }}>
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
                          <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13, background: '#fff' }}>
                            Không tìm thấy môn học phù hợp
                          </div>
                        ) : (
                          filteredCourses.map((c) => (
                            <div
                              key={c.ma_mon}
                              onClick={() => handleSelectCourseItem(c)}
                              style={{
                                padding: '10px 14px', cursor: 'pointer',
                                borderBottom: '1px solid #f1f5f9',
                                fontSize: 14, transition: 'background 0.15s',
                                color: '#1e293b',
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
                  value={courseFormData.diem}
                  onChange={(e) => setCourseFormData({ ...courseFormData, diem: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Học kỳ (tuỳ chọn)</label>
                <input
                  type="text"
                  placeholder="VD: HK1-2024"
                  value={courseFormData.hoc_ky}
                  onChange={(e) => setCourseFormData({ ...courseFormData, hoc_ky: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCourseForm(false)}
                  disabled={submittingCourse}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingCourse || availableCourses.length === 0}
                >
                  {submittingCourse ? 'Đang lưu...' : '✅ Xác nhận'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default StudentsPage
