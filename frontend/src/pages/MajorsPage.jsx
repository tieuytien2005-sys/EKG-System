// ============================================
// MajorsPage.jsx - Trang quản lý ngành học
// CRUD ngành học + xem danh sách môn thuộc ngành
// ============================================

import React, { useState, useEffect } from 'react'
import majorService from '../services/majorService'
import { toast } from 'react-toastify'

function MajorsPage() {
  const [majors, setMajors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingMajor, setEditingMajor] = useState(null)
  const [formData, setFormData] = useState({ ma_nganh: '', ten_nganh: '' })

  // Chi tiết ngành (danh sách môn thuộc ngành)
  const [selectedMajor, setSelectedMajor] = useState(null)
  const [majorCourses, setMajorCourses] = useState([])

  // Tìm kiếm
  const [searchText, setSearchText] = useState('')

  useEffect(() => {
    fetchMajors()
  }, [])

  const fetchMajors = async () => {
    try {
      const res = await majorService.getAll()
      setMajors(res.data)
    } catch (err) {
      toast.error('Lỗi tải danh sách ngành')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingMajor(null)
    setFormData({ ma_nganh: '', ten_nganh: '' })
    setShowForm(true)
  }

  const handleEdit = (major) => {
    setEditingMajor(major)
    setFormData({
      ma_nganh: major.ma_nganh,
      ten_nganh: major.ten_nganh || '',
    })
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingMajor) {
        await majorService.update(editingMajor.ma_nganh, { ten_nganh: formData.ten_nganh })
        toast.success('Cập nhật ngành thành công!')
      } else {
        await majorService.create(formData)
        toast.success('Thêm ngành thành công!')
      }
      setShowForm(false)
      fetchMajors()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Đã xảy ra lỗi')
    }
  }

  const handleDelete = async (major) => {
    // Cảnh báo an toàn nếu ngành đang chứa môn học
    if (major.so_mon_hoc > 0) {
      const confirmed = window.confirm(
        `⚠️ Ngành "${major.ma_nganh}" đang chứa ${major.so_mon_hoc} môn học.\n\n` +
        `Bạn có chắc chắn muốn xóa không?\n` +
        `Hành động này có thể làm mất kết nối của các môn học thuộc ngành.`
      )
      if (!confirmed) return
    } else {
      if (!window.confirm(`Xóa ngành "${major.ma_nganh}"?`)) return
    }

    try {
      await majorService.delete(major.ma_nganh)
      toast.success('Đã xóa ngành')
      fetchMajors()
      if (selectedMajor?.ma_nganh === major.ma_nganh) {
        setSelectedMajor(null)
        setMajorCourses([])
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi xóa ngành')
    }
  }

  const handleViewDetail = async (major) => {
    try {
      setSelectedMajor(major)
      const res = await majorService.getCoursesByMajor(major.ma_nganh)
      setMajorCourses(res.data)
    } catch (err) {
      toast.error('Lỗi tải danh sách môn thuộc ngành')
    }
  }

  // Lọc danh sách ngành theo từ khóa tìm kiếm
  const filteredMajors = majors.filter((m) => {
    if (!searchText.trim()) return true
    const text = searchText.toLowerCase()
    return (
      m.ma_nganh.toLowerCase().includes(text) ||
      (m.ten_nganh || '').toLowerCase().includes(text)
    )
  })

  if (loading) return <div className="loading">Đang tải...</div>

  return (
    <div>
      <div className="page-header">
        <h1>🏛️ Quản Lý Ngành Học</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{
              position: 'absolute', left: 12, color: '#64748b',
              fontSize: 15, pointerEvents: 'none',
            }}>🔍</span>
            <input
              type="text"
              placeholder="Tìm theo mã ngành, tên ngành..."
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
          <button className="btn btn-primary" onClick={handleAdd}>+ Thêm ngành</button>
        </div>
      </div>
      {searchText && (
        <div style={{ marginBottom: 12, fontSize: 13, color: '#94a3b8' }}>
          Tìm thấy <strong style={{ color: '#10b981' }}>{filteredMajors.length}</strong>/{majors.length} ngành
        </div>
      )}

      {/* Bảng danh sách */}
      {filteredMajors.length === 0 && !searchText ? (
        <div className="card empty-state">
          <p>Chưa có ngành nào. Hãy thêm mới.</p>
        </div>
      ) : filteredMajors.length === 0 && searchText ? (
        <div className="card empty-state">
          <p>Không tìm thấy ngành phù hợp với từ khóa "<strong>{searchText}</strong>"</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã ngành</th>
                <th>Tên ngành</th>
                <th>Số môn học</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredMajors.map((m) => (
                <tr key={m.ma_nganh}>
                  <td><strong>{m.ma_nganh}</strong></td>
                  <td>{m.ten_nganh || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa đặt tên</span>}</td>
                  <td>
                    <span className="badge badge-info" style={{ fontSize: 12, padding: '2px 10px' }}>
                      {m.so_mon_hoc} môn
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleViewDetail(m)}>
                        Chi tiết
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleEdit(m)}>
                        Sửa
                      </button>
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => handleDelete(m)}>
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

      {/* Chi tiết ngành — Danh sách môn thuộc ngành */}
      {selectedMajor && (
        <div className="card" style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2>📋 Chi tiết — {selectedMajor.ten_nganh || selectedMajor.ma_nganh} ({selectedMajor.ma_nganh})</h2>
            <button className="btn btn-secondary" onClick={() => { setSelectedMajor(null); setMajorCourses([]) }}>Đóng</button>
          </div>
          <h3 style={{ fontSize: 15, marginBottom: 12 }}>📖 Danh sách môn học thuộc ngành ({majorCourses.length} môn):</h3>
          {majorCourses.length === 0 ? (
            <p style={{ color: '#64748b' }}>Chưa có môn học nào thuộc ngành này.</p>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn</th>
                    <th>Tín chỉ</th>
                    <th>HK gợi ý</th>
                  </tr>
                </thead>
                <tbody>
                  {majorCourses.map((c) => (
                    <tr key={c.ma_mon}>
                      <td><strong>{c.ma_mon}</strong></td>
                      <td>{c.ten_mon}</td>
                      <td><span className="badge badge-info">{c.so_tin_chi} TC</span></td>
                      <td>{c.hoc_ky_goi_y ? `HK${c.hoc_ky_goi_y}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Form thêm/sửa */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingMajor ? 'Sửa ngành học' : 'Thêm ngành học mới'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Mã ngành</label>
                <input
                  type="text" required
                  disabled={!!editingMajor}
                  value={formData.ma_nganh}
                  onChange={(e) => setFormData({ ...formData, ma_nganh: e.target.value })}
                  onInvalid={(e) => e.target.setCustomValidity('Vui lòng nhập mã ngành')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="VD: CNTT"
                />
              </div>
              <div className="form-group">
                <label>Tên ngành</label>
                <input
                  type="text" required
                  value={formData.ten_nganh}
                  onChange={(e) => setFormData({ ...formData, ten_nganh: e.target.value })}
                  onInvalid={(e) => e.target.setCustomValidity('Vui lòng nhập tên ngành')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="VD: Công nghệ thông tin"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">{editingMajor ? 'Cập nhật' : 'Thêm mới'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MajorsPage
