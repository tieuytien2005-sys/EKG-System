// ============================================
// PrerequisitesPage.jsx - Trang quản lý quan hệ tiên quyết
// CRUD quan hệ tiên quyết giữa các môn học
// Bộ lọc theo ngành + Import từ file Excel
// ============================================

import React, { useState, useEffect, useRef } from 'react'
import prerequisiteService from '../services/prerequisiteService'
import courseService from '../services/courseService'
import importService from '../services/importService'
import { toast } from 'react-toastify'

function PrerequisitesPage() {
  const [prerequisites, setPrerequisites] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ ma_mon_tien_quyet: '', ma_mon_hau_quyet: '' })
  const [submitting, setSubmitting] = useState(false)

  // Bộ lọc ngành
  const [filterNganh, setFilterNganh] = useState('ALL')
  const [availableNganh, setAvailableNganh] = useState([])

  // Import modal
  const [showImport, setShowImport] = useState(false)
  const [importFile, setImportFile] = useState(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const fileInputRef = useRef(null)

  // Autocomplete states - Môn tiên quyết
  const [tienQuyetSearch, setTienQuyetSearch] = useState('')
  const [showTienQuyetDropdown, setShowTienQuyetDropdown] = useState(false)
  const tienQuyetRef = useRef(null)

  // Autocomplete states - Môn hậu quyết
  const [hauQuyetSearch, setHauQuyetSearch] = useState('')
  const [showHauQuyetDropdown, setShowHauQuyetDropdown] = useState(false)
  const hauQuyetRef = useRef(null)

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tienQuyetRef.current && !tienQuyetRef.current.contains(e.target)) {
        setShowTienQuyetDropdown(false)
      }
      if (hauQuyetRef.current && !hauQuyetRef.current.contains(e.target)) {
        setShowHauQuyetDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [prereqRes, courseRes] = await Promise.all([
        prerequisiteService.getAll(),
        courseService.getAll(),
      ])
      setPrerequisites(prereqRes.data)
      setCourses(courseRes.data)

      // Trích xuất danh sách ngành duy nhất từ courses
      const nganhSet = new Set()
      courseRes.data.forEach((c) => {
        if (Array.isArray(c.ma_nganh)) {
          c.ma_nganh.forEach((n) => {
            const trimmed = n.trim()
            if (trimmed) nganhSet.add(trimmed)
          })
        }
      })
      setAvailableNganh(Array.from(nganhSet).sort())
    } catch (err) {
      toast.error('Lỗi tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  // Lọc prerequisites theo ngành
  const filteredPrerequisites = prerequisites.filter((p) => {
    if (filterNganh === 'ALL') return true
    const nganhTQ = Array.isArray(p.ma_nganh_tien_quyet) ? p.ma_nganh_tien_quyet : []
    const nganhHQ = Array.isArray(p.ma_nganh_hau_quyet) ? p.ma_nganh_hau_quyet : []
    return nganhTQ.includes(filterNganh) || nganhHQ.includes(filterNganh)
  })

  // Filtered lists for autocomplete
  const filteredTienQuyet = courses.filter((c) => {
    const text = tienQuyetSearch.toLowerCase()
    return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
  })

  const filteredHauQuyet = courses.filter((c) => {
    const text = hauQuyetSearch.toLowerCase()
    return c.ma_mon.toLowerCase().includes(text) || c.ten_mon.toLowerCase().includes(text)
  })

  const handleAdd = () => {
    setFormData({ ma_mon_tien_quyet: '', ma_mon_hau_quyet: '' })
    setTienQuyetSearch('')
    setHauQuyetSearch('')
    setShowTienQuyetDropdown(false)
    setShowHauQuyetDropdown(false)
    setShowForm(true)
  }

  // Handlers - Môn tiên quyết
  const handleSelectTienQuyet = (c) => {
    setFormData({ ...formData, ma_mon_tien_quyet: c.ma_mon })
    setTienQuyetSearch(`${c.ma_mon} — ${c.ten_mon}`)
    setShowTienQuyetDropdown(false)
  }

  const handleTienQuyetSearchChange = (e) => {
    const val = e.target.value
    setTienQuyetSearch(val)
    setShowTienQuyetDropdown(true)
    if (!val) {
      setFormData({ ...formData, ma_mon_tien_quyet: '' })
    }
  }

  // Handlers - Môn hậu quyết
  const handleSelectHauQuyet = (c) => {
    setFormData({ ...formData, ma_mon_hau_quyet: c.ma_mon })
    setHauQuyetSearch(`${c.ma_mon} — ${c.ten_mon}`)
    setShowHauQuyetDropdown(false)
  }

  const handleHauQuyetSearchChange = (e) => {
    const val = e.target.value
    setHauQuyetSearch(val)
    setShowHauQuyetDropdown(true)
    if (!val) {
      setFormData({ ...formData, ma_mon_hau_quyet: '' })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.ma_mon_tien_quyet) {
      toast.warn('Vui lòng chọn môn tiên quyết')
      return
    }
    if (!formData.ma_mon_hau_quyet) {
      toast.warn('Vui lòng chọn môn hậu quyết')
      return
    }

    if (formData.ma_mon_tien_quyet === formData.ma_mon_hau_quyet) {
      toast.error('Môn tiên quyết và môn hậu quyết không được trùng nhau!')
      return
    }

    // Kiểm tra trùng lặp phía client
    const exists = prerequisites.some(
      (p) =>
        p.ma_mon_tien_quyet === formData.ma_mon_tien_quyet &&
        p.ma_mon_hau_quyet === formData.ma_mon_hau_quyet
    )
    if (exists) {
      toast.error('Quan hệ tiên quyết này đã tồn tại!')
      return
    }

    setSubmitting(true)
    try {
      await prerequisiteService.add(formData)
      toast.success('Thêm quan hệ tiên quyết thành công!')
      setShowForm(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Đã xảy ra lỗi')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (maTQ, maHQ) => {
    const confirm = window.confirm(
      `Xóa quan hệ tiên quyết: ${maTQ} → ${maHQ}?`
    )
    if (!confirm) return

    try {
      await prerequisiteService.remove({
        ma_mon_tien_quyet: maTQ,
        ma_mon_hau_quyet: maHQ,
      })
      toast.success('Đã xóa quan hệ tiên quyết')
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi xóa quan hệ tiên quyết')
    }
  }

  // Import Excel
  const handleImportClick = () => {
    setImportFile(null)
    setImportResult(null)
    setShowImport(true)
  }

  const handleImportSubmit = async () => {
    if (!importFile) {
      toast.warn('Vui lòng chọn file đào tạo')
      return
    }
    setImporting(true)
    setImportResult(null)
    try {
      const res = await importService.importExcel(importFile)
      setImportResult(res.data)
      toast.success(res.data.message || 'Import thành công!')
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi import file')
    } finally {
      setImporting(false)
    }
  }

  // Lấy tên môn từ mã môn
  const getCourseName = (maMon) => {
    const course = courses.find((c) => c.ma_mon === maMon)
    return course ? course.ten_mon : maMon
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

  if (loading) return <div className="loading">Đang tải...</div>

  return (
    <div>
      <div className="page-header">
        <h1>🔗 Quản Lý Quan Hệ Tiên Quyết</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleImportClick}
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            📥 Import Excel
          </button>
          <button className="btn btn-primary" onClick={handleAdd}>
            + Thêm quan hệ
          </button>
        </div>
      </div>

      {/* Bộ lọc ngành */}
      {availableNganh.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.08) 0%, rgba(99, 102, 241, 0.04) 100%)',
          border: '1px solid rgba(79, 70, 229, 0.15)',
          borderRadius: 12, padding: '12px 20px', marginBottom: 20,
          display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#334155' }}>
            🎓 Lọc theo ngành:
          </span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              onClick={() => setFilterNganh('ALL')}
              style={{
                padding: '6px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600,
                border: filterNganh === 'ALL' ? '2px solid #4f46e5' : '1px solid #d1d5db',
                background: filterNganh === 'ALL' ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : '#fff',
                color: filterNganh === 'ALL' ? '#fff' : '#475569',
                cursor: 'pointer', transition: 'all 0.2s',
              }}
            >Tất cả ({prerequisites.length})</button>
            {availableNganh.map((nganh) => {
              const count = prerequisites.filter((p) => {
                const nTQ = Array.isArray(p.ma_nganh_tien_quyet) ? p.ma_nganh_tien_quyet : []
                const nHQ = Array.isArray(p.ma_nganh_hau_quyet) ? p.ma_nganh_hau_quyet : []
                return nTQ.includes(nganh) || nHQ.includes(nganh)
              }).length
              return (
                <button key={nganh} onClick={() => setFilterNganh(nganh)}
                  style={{
                    padding: '6px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600,
                    border: filterNganh === nganh ? '2px solid #4f46e5' : '1px solid #d1d5db',
                    background: filterNganh === nganh ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : '#fff',
                    color: filterNganh === nganh ? '#fff' : '#475569',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}
                >{nganh} ({count})</button>
              )
            })}
          </div>
        </div>
      )}

      {/* Thống kê */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-icon purple">🔗</div>
          <div className="stat-info">
            <h3>{filteredPrerequisites.length}</h3>
            <p>Quan hệ tiên quyết {filterNganh !== 'ALL' ? `(${filterNganh})` : ''}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">📖</div>
          <div className="stat-info">
            <h3>{courses.length}</h3>
            <p>Môn học</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">📊</div>
          <div className="stat-info">
            <h3>
              {new Set(filteredPrerequisites.map((p) => p.ma_mon_hau_quyet)).size}
            </h3>
            <p>Môn có tiên quyết</p>
          </div>
        </div>
      </div>

      {/* Bảng danh sách */}
      {filteredPrerequisites.length === 0 ? (
        <div className="card empty-state">
          <p>{filterNganh !== 'ALL' ? `Không có quan hệ tiên quyết nào cho ngành ${filterNganh}.` : 'Chưa có quan hệ tiên quyết nào. Hãy thêm mới!'}</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 50 }}>#</th>
                <th>Môn tiên quyết</th>
                <th style={{ width: 60, textAlign: 'center' }}></th>
                <th>Môn hậu quyết</th>
                <th style={{ width: 100 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredPrerequisites.map((p, index) => (
                <tr key={`${p.ma_mon_tien_quyet}-${p.ma_mon_hau_quyet}`}>
                  <td style={{ color: '#94a3b8' }}>{index + 1}</td>
                  <td>
                    <div>
                      <strong style={{ color: 'var(--primary)' }}>
                        {p.ma_mon_tien_quyet}
                      </strong>
                      {Array.isArray(p.ma_nganh_tien_quyet) && p.ma_nganh_tien_quyet.length > 0 && (
                        <span style={{
                          fontSize: 10, fontWeight: 600, marginLeft: 6,
                          padding: '1px 6px', borderRadius: 8,
                          background: 'rgba(79, 70, 229, 0.1)', color: '#4f46e5',
                        }}>{p.ma_nganh_tien_quyet.join(', ')}</span>
                      )}
                      <br />
                      <span style={{ fontSize: 13, color: '#64748b' }}>
                        {p.ten_mon_tien_quyet}
                      </span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center', fontSize: 18, color: '#94a3b8' }}>
                    →
                  </td>
                  <td>
                    <div>
                      <strong style={{ color: '#0ea5e9' }}>
                        {p.ma_mon_hau_quyet}
                      </strong>
                      {Array.isArray(p.ma_nganh_hau_quyet) && p.ma_nganh_hau_quyet.length > 0 && (
                        <span style={{
                          fontSize: 10, fontWeight: 600, marginLeft: 6,
                          padding: '1px 6px', borderRadius: 8,
                          background: 'rgba(14, 165, 233, 0.1)', color: '#0ea5e9',
                        }}>{p.ma_nganh_hau_quyet.join(', ')}</span>
                      )}
                      <br />
                      <span style={{ fontSize: 13, color: '#64748b' }}>
                        {p.ten_mon_hau_quyet}
                      </span>
                    </div>
                  </td>
                  <td>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '4px 10px', fontSize: 13 }}
                      onClick={() =>
                        handleDelete(p.ma_mon_tien_quyet, p.ma_mon_hau_quyet)
                      }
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

      {/* Modal Form thêm quan hệ */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Thêm quan hệ tiên quyết</h2>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 16 }}>
              Chọn môn tiên quyết (phải học trước) và môn hậu quyết (cần tiên quyết).
            </p>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>📗 Môn tiên quyết (phải học trước)</label>
                <div ref={tienQuyetRef} style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="Gõ để tìm môn tiên quyết theo mã hoặc tên..."
                    value={tienQuyetSearch}
                    onChange={handleTienQuyetSearchChange}
                    onFocus={() => setShowTienQuyetDropdown(true)}
                    autoComplete="off"
                  />
                  {showTienQuyetDropdown && (
                    <div style={dropdownStyle}>
                      {filteredTienQuyet.length === 0 ? (
                        <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13, background: '#fff' }}>
                          Không tìm thấy môn học phù hợp
                        </div>
                      ) : (
                        filteredTienQuyet.map((c) => (
                          <div
                            key={c.ma_mon}
                            onClick={() => handleSelectTienQuyet(c)}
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

              <div
                style={{
                  textAlign: 'center',
                  fontSize: 24,
                  color: '#94a3b8',
                  margin: '4px 0',
                }}
              >
                ↓
              </div>

              <div className="form-group">
                <label>📘 Môn hậu quyết (cần tiên quyết)</label>
                <div ref={hauQuyetRef} style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="Gõ để tìm môn hậu quyết theo mã hoặc tên..."
                    value={hauQuyetSearch}
                    onChange={handleHauQuyetSearchChange}
                    onFocus={() => setShowHauQuyetDropdown(true)}
                    autoComplete="off"
                  />
                  {showHauQuyetDropdown && (
                    <div style={dropdownStyle}>
                      {filteredHauQuyet.length === 0 ? (
                        <div style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 13, background: '#fff' }}>
                          Không tìm thấy môn học phù hợp
                        </div>
                      ) : (
                        filteredHauQuyet.map((c) => (
                          <div
                            key={c.ma_mon}
                            onClick={() => handleSelectHauQuyet(c)}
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

              {/* Preview */}
              {formData.ma_mon_tien_quyet && formData.ma_mon_hau_quyet && (
                <div
                  className="result-summary info"
                  style={{ marginTop: 8, marginBottom: 0 }}
                >
                  <span style={{ fontSize: 18 }}>🔗</span>
                  <span>
                    Phải học{' '}
                    <strong>{getCourseName(formData.ma_mon_tien_quyet)}</strong>
                    {' '}trước khi học{' '}
                    <strong>{getCourseName(formData.ma_mon_hau_quyet)}</strong>
                  </span>
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Đang thêm...' : 'Thêm quan hệ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Import Excel */}
      {showImport && (
        <div className="modal-overlay" onClick={() => setShowImport(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>📥 Import từ file Excel</h2>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 16 }}>
              Upload file <strong>.xlsx</strong> có các cột: <code>ma_mon</code>, <code>ten_mon</code>, <code>so_tin_chi</code>, <code>hoc_ky_goi_y</code>, <code>ma_nganh</code>, <code>tien_quyet</code>
            </p>

            {/* File input */}
            <div style={{
              border: '2px dashed #d1d5db', borderRadius: 12, padding: 24,
              textAlign: 'center', marginBottom: 16, cursor: 'pointer',
              background: importFile ? 'rgba(34, 197, 94, 0.05)' : 'rgba(79, 70, 229, 0.03)',
              transition: 'all 0.2s',
            }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef} type="file" accept=".xlsx,.xls"
                style={{ display: 'none' }}
                onChange={(e) => {
                  setImportFile(e.target.files[0] || null)
                  setImportResult(null)
                }}
              />
              {importFile ? (
                <div>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📄</div>
                  <div style={{ fontWeight: 600, color: '#16a34a' }}>{importFile.name}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>
                    {(importFile.size / 1024).toFixed(1)} KB — Click để đổi file
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
                  <div style={{ fontWeight: 600, color: '#475569' }}>Click để chọn file Excel</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>Chấp nhận .xlsx, .xls</div>
                </div>
              )}
            </div>

            {/* Import result */}
            {importResult && (
              <div style={{
                background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.2)',
                borderRadius: 8, padding: 14, marginBottom: 16,
              }}>
                <div style={{ fontWeight: 600, color: '#16a34a', marginBottom: 8 }}>
                  ✅ {importResult.message}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
                  <div>📗 Môn tạo mới: <strong>{importResult.chi_tiet?.so_mon_tao_moi || 0}</strong></div>
                  <div>⏭️ Môn bỏ qua: <strong>{importResult.chi_tiet?.so_mon_bo_qua || 0}</strong></div>
                  <div>🔗 Tiên quyết tạo: <strong>{importResult.chi_tiet?.so_tien_quyet_tao || 0}</strong></div>
                  <div>⚠️ Lỗi: <strong>{importResult.chi_tiet?.so_loi || 0}</strong></div>
                </div>
                {importResult.errors && importResult.errors.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 12, color: '#dc2626' }}>
                    {importResult.errors.map((e, i) => <div key={i}>• {e}</div>)}
                  </div>
                )}
              </div>
            )}

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowImport(false)}>
                Đóng
              </button>
              <button
                className="btn btn-primary"
                disabled={importing}
                onClick={handleImportSubmit}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {importing ? '⏳ Đang import...' : '📥 Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PrerequisitesPage
