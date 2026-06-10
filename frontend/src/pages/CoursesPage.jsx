// ============================================
// CoursesPage.jsx - Trang quản lý môn học
// CRUD môn học + xem tiên quyết
// ============================================

import React, { useState, useEffect } from 'react'
import courseService from '../services/courseService'
import majorService from '../services/majorService'
import { toast } from 'react-toastify'

function CoursesPage() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [formData, setFormData] = useState({ ma_mon: '', ten_mon: '', so_tin_chi: 3, hoc_ky_goi_y: 1, mo_ta: '', ma_nganh: [] })
  const [majors, setMajors] = useState([])
  // Chi tiết môn học (tiên quyết)
  const [selectedCourse, setSelectedCourse] = useState(null)

  // Tìm kiếm & lọc môn học
  const [searchText, setSearchText] = useState('')
  const [filterMajor, setFilterMajor] = useState('')

  useEffect(() => {
    fetchCourses()
    fetchMajors()
  }, [])

  const fetchMajors = async () => {
    try {
      const res = await majorService.getAll()
      setMajors(res.data)
    } catch (err) {
      console.error('Lỗi tải danh sách ngành:', err)
    }
  }

  const fetchCourses = async () => {
    try {
      const res = await courseService.getAll()
      setCourses(res.data)
    } catch (err) {
      toast.error('Lỗi tải danh sách môn học')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingCourse(null)
    setFormData({ ma_mon: '', ten_mon: '', so_tin_chi: 3, hoc_ky_goi_y: 1, mo_ta: '', ma_nganh: [] })
    setShowForm(true)
  }

  const handleEdit = (course) => {
    setEditingCourse(course)
    setFormData({
      ma_mon: course.ma_mon,
      ten_mon: course.ten_mon,
      so_tin_chi: course.so_tin_chi,
      hoc_ky_goi_y: course.hoc_ky_goi_y || 1,
      mo_ta: course.mo_ta || '',
      ma_nganh: course.ma_nganh || [],
    })
    setShowForm(true)
  }

  const handleToggleMajor = (maNganh) => {
    setFormData((prev) => {
      const current = prev.ma_nganh || []
      if (current.includes(maNganh)) {
        return { ...prev, ma_nganh: current.filter((m) => m !== maNganh) }
      } else {
        return { ...prev, ma_nganh: [...current, maNganh] }
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingCourse) {
        await courseService.update(editingCourse.ma_mon, formData)
        toast.success('Cập nhật môn học thành công!')
      } else {
        await courseService.create(formData)
        toast.success('Thêm môn học thành công!')
      }
      setShowForm(false)
      fetchCourses()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Đã xảy ra lỗi')
    }
  }

  const handleDelete = async (maMon) => {
    if (!window.confirm(`Xóa môn học ${maMon}?`)) return
    try {
      await courseService.delete(maMon)
      toast.success('Đã xóa môn học')
      fetchCourses()
      if (selectedCourse?.ma_mon === maMon) setSelectedCourse(null)
    } catch (err) {
      toast.error('Lỗi xóa môn học')
    }
  }

  const handleViewDetail = async (maMon) => {
    try {
      const res = await courseService.getByCode(maMon)
      setSelectedCourse(res.data)
    } catch (err) {
      toast.error('Lỗi tải chi tiết môn học')
    }
  }

  // Lọc danh sách môn học theo ngành + từ khóa tìm kiếm
  const filteredCourses = courses.filter((c) => {
    // Lọc theo ngành
    if (filterMajor && !(c.ma_nganh || []).includes(filterMajor)) return false
    // Lọc theo text search
    if (searchText.trim()) {
      const text = searchText.toLowerCase()
      return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
    }
    return true
  })

  const isFiltering = searchText.trim() || filterMajor

  if (loading) return <div className="loading">Đang tải...</div>

  return (
    <div>
      <div className="page-header">
        <h1>📖 Quản Lý Môn Học</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <select
            value={filterMajor}
            onChange={(e) => setFilterMajor(e.target.value)}
            style={{
              height: 38, fontSize: 14, padding: '0 12px',
              background: '#ffffff', border: '1px solid #e2e8f0',
              borderRadius: 8, color: '#1e293b', outline: 'none',
              cursor: 'pointer', minWidth: 180,
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => e.target.style.borderColor = '#10b981'}
            onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
          >
            <option value="">🏛️ Tất cả ngành</option>
            {majors.map((m) => (
              <option key={m.ma_nganh} value={m.ma_nganh}>
                {m.ma_nganh}{m.ten_nganh ? ` — ${m.ten_nganh}` : ''}
              </option>
            ))}
          </select>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{
              position: 'absolute', left: 12, color: '#64748b',
              fontSize: 15, pointerEvents: 'none',
            }}>🔍</span>
            <input
              type="text"
              placeholder="Tìm theo mã môn, tên môn..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{
                paddingLeft: 36, paddingRight: searchText ? 32 : 12,
                width: 300, height: 38, fontSize: 14,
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
          <button className="btn btn-primary" onClick={handleAdd}>+ Thêm môn học</button>
        </div>
      </div>
      {isFiltering && (
        <div style={{ marginBottom: 12, fontSize: 13, color: '#94a3b8' }}>
          Tìm thấy <strong style={{ color: '#10b981' }}>{filteredCourses.length}</strong>/{courses.length} môn học
          {filterMajor && <span> — Ngành: <strong style={{ color: '#10b981' }}>{filterMajor}</strong></span>}
        </div>
      )}

      {/* Bảng danh sách */}
      {filteredCourses.length === 0 && !isFiltering ? (
        <div className="card empty-state">
          <p>Chưa có môn học. Hãy thêm mới hoặc seed dữ liệu mẫu.</p>
        </div>
      ) : filteredCourses.length === 0 && isFiltering ? (
        <div className="card empty-state">
          <p>Không tìm thấy môn học phù hợp{searchText && <> với từ khóa "<strong>{searchText}</strong>"</>}{filterMajor && <> trong ngành <strong>{filterMajor}</strong></>}</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn</th>
                <th>Tín chỉ</th>
                <th>HK gợi ý</th>
                <th>Ngành</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredCourses.map((c) => (
                <tr key={c.ma_mon}>
                  <td><strong>{c.ma_mon}</strong></td>
                  <td>{c.ten_mon}</td>
                  <td><span className="badge badge-info">{c.so_tin_chi} TC</span></td>
                  <td>{c.hoc_ky_goi_y ? `HK${c.hoc_ky_goi_y}` : '—'}</td>
                  <td>
                    {c.ma_nganh && c.ma_nganh.length > 0 ? (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {c.ma_nganh.map((n) => (
                          <span key={n} style={{ fontSize: 11, padding: '2px 8px', background: '#ffffff', color: '#1e293b', borderRadius: 6, fontWeight: 600, border: '1px solid #e2e8f0' }}>{n}</span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: 13 }}>—</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleViewDetail(c.ma_mon)}>
                        Chi tiết
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleEdit(c)}>
                        Sửa
                      </button>
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleDelete(c.ma_mon)}>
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

      {/* Chi tiết môn học - Tiên quyết */}
      {selectedCourse && (
        <div className="card" style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2>📋 Chi tiết — {selectedCourse.ten_mon} ({selectedCourse.ma_mon})</h2>
            <button className="btn btn-secondary" onClick={() => setSelectedCourse(null)}>Đóng</button>
          </div>
          <p style={{ marginBottom: 8, color: '#64748b' }}>{selectedCourse.mo_ta || 'Không có mô tả'}</p>
          <p style={{ marginBottom: 16 }}>
            <span className="badge badge-info">{selectedCourse.so_tin_chi} tín chỉ</span>
            {selectedCourse.hoc_ky_goi_y && (
              <span className="badge badge-warning" style={{ marginLeft: 8 }}>HK{selectedCourse.hoc_ky_goi_y}</span>
            )}
          </p>
          <h3 style={{ fontSize: 15, marginBottom: 8 }}>🔗 Môn tiên quyết:</h3>
          {selectedCourse.tien_quyet.length === 0 ? (
            <p style={{ color: '#64748b' }}>Không có môn tiên quyết (có thể học ngay)</p>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {selectedCourse.tien_quyet.map((code) => (
                <span key={code} className="badge badge-warning" style={{ fontSize: 13, padding: '4px 12px' }}>
                  {code}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Form thêm/sửa */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingCourse ? 'Sửa môn học' : 'Thêm môn học mới'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Mã môn học</label>
                <input
                  type="text" required
                  disabled={!!editingCourse}
                  value={formData.ma_mon}
                  onChange={(e) => setFormData({ ...formData, ma_mon: e.target.value })}
                  onInvalid={(e) => e.target.setCustomValidity('Vui lòng nhập mã môn học')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="VD: CS501"
                />
              </div>
              <div className="form-group">
                <label>Tên môn học</label>
                <input
                  type="text" required
                  value={formData.ten_mon}
                  onChange={(e) => setFormData({ ...formData, ten_mon: e.target.value })}
                  onInvalid={(e) => e.target.setCustomValidity('Vui lòng nhập tên môn học')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="VD: Lập trình di động"
                />
              </div>
              <div className="form-group">
                <label>Số tín chỉ</label>
                <input
                  type="number" required min="1" max="20"
                  value={formData.so_tin_chi}
                  onChange={(e) => setFormData({ ...formData, so_tin_chi: parseInt(e.target.value) })}
                  onInvalid={(e) => {
                    if (e.target.validity.valueMissing) e.target.setCustomValidity('Vui lòng nhập số tín chỉ')
                    else if (e.target.validity.rangeUnderflow) e.target.setCustomValidity('Số tín chỉ phải từ 1 trở lên')
                    else if (e.target.validity.rangeOverflow) e.target.setCustomValidity('Số tín chỉ tối đa là 20')
                    else e.target.setCustomValidity('')
                  }}
                  onInput={(e) => e.target.setCustomValidity('')}
                />
              </div>
              <div className="form-group">
                <label>Học kỳ gợi ý</label>
                <select
                  value={formData.hoc_ky_goi_y}
                  onChange={(e) => setFormData({ ...formData, hoc_ky_goi_y: parseInt(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((hk) => (
                    <option key={hk} value={hk}>Học kỳ {hk}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  rows="3"
                  value={formData.mo_ta}
                  onChange={(e) => setFormData({ ...formData, mo_ta: e.target.value })}
                  placeholder="Mô tả ngắn về môn học"
                />
              </div>
              <div className="form-group">
                <label>Mã ngành</label>
                {majors.length === 0 ? (
                  <p style={{ color: '#94a3b8', fontSize: 13, margin: '4px 0' }}>Chưa có ngành nào trong hệ thống</p>
                ) : (
                  <div style={{
                    maxHeight: 140, overflowY: 'auto', border: '1px solid #e2e8f0',
                    borderRadius: 8, padding: '8px 12px', background: '#ffffff',
                    display: 'flex', flexDirection: 'column', gap: 6,
                  }}>
                    {majors.map((m) => (
                      <label key={m.ma_nganh} style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        cursor: 'pointer', fontSize: 14, color: '#1e293b',
                        padding: '4px 6px', borderRadius: 6,
                        background: (formData.ma_nganh || []).includes(m.ma_nganh) ? 'rgba(16,185,129,0.1)' : 'transparent',
                        transition: 'background 0.15s',
                      }}>
                        <input
                          type="checkbox"
                          checked={(formData.ma_nganh || []).includes(m.ma_nganh)}
                          onChange={() => handleToggleMajor(m.ma_nganh)}
                          style={{ accentColor: '#10b981', width: 16, height: 16 }}
                        />
                        <span style={{ fontWeight: 600 }}>{m.ma_nganh}</span>
                        {m.ten_nganh && (
                          <span style={{ color: '#64748b', fontSize: 13 }}>— {m.ten_nganh}</span>
                        )}
                      </label>
                    ))}
                  </div>
                )}
                {(formData.ma_nganh || []).length > 0 && (
                  <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {formData.ma_nganh.map((n) => (
                      <span key={n} style={{ fontSize: 11, padding: '2px 8px', background: '#ffffff', color: '#1e293b', borderRadius: 6, fontWeight: 600, border: '1px solid #e2e8f0' }}>{n}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">{editingCourse ? 'Cập nhật' : 'Thêm mới'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default CoursesPage
