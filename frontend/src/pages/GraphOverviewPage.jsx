// ============================================
// GraphOverviewPage.jsx - Swimlane Layout EKG
// Bảng cột theo Học kỳ (Semester Swimlane)
// Admin: xem toàn bộ + toolbar chọn sinh viên
// Student: xem graph riêng
// Click student: hiện đường hoàn thành + prereq liền kề
// Click course: hiện full prereq chain + detail panel
// ============================================

import React, { useState, useEffect, useRef, useCallback } from 'react'
import graphService from '../services/graphService'
import studentService from '../services/studentService'
import { useAuth } from '../contexts/AuthContext.jsx'
import { toast } from 'react-toastify'
import SwimlaneView from './SwimlaneView.jsx'

function GraphOverviewPage() {
  const { user, isAdmin } = useAuth()
  const [graphData, setGraphData] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  // Admin toolbar
  const [students, setStudents] = useState([])
  const [selectedMsv, setSelectedMsv] = useState(null)
  const [selectedStudentName, setSelectedStudentName] = useState('')
  const [searchText, setSearchText] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [isPersonalView, setIsPersonalView] = useState(false)
  const [loadingGraph, setLoadingGraph] = useState(false)
  const dropdownRef = useRef(null)

  // Major filter
  const [filterNganh, setFilterNganh] = useState('ALL')
  const [availableNganh, setAvailableNganh] = useState([])

  // Detail panel
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [nodeRelations, setNodeRelations] = useState(null)
  const [loadingRelations, setLoadingRelations] = useState(false)
  const detailPanelRef = useRef(null)
  const swimlaneRef = useRef(null)

  // Load students for admin
  useEffect(() => {
    if (isAdmin) {
      studentService.getAll().then(res => setStudents(res.data || [])).catch(() => {})
    }
  }, [isAdmin])

  // Close dropdown outside
  useEffect(() => {
    const h = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  // Close detail panel outside
  useEffect(() => {
    const h = (e) => {
      if (!selectedCourse) return
      const p = detailPanelRef.current
      if (p && !p.contains(e.target)) { setSelectedCourse(null); setNodeRelations(null) }
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [selectedCourse])

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      let graphRes, statsRes
      if (isAdmin) {
        ;[graphRes, statsRes] = await Promise.all([graphService.getOverview(), graphService.getStats()])
      } else {
        ;[graphRes, statsRes] = await Promise.all([graphService.getMyOverview(), graphService.getMyStats()])
      }
      setGraphData(graphRes.data)
      setStats(statsRes.data)
      const nganhSet = new Set()
      graphRes.data.nodes.forEach((n) => {
        if (n.ma_nganh) { n.ma_nganh.split(',').forEach((ng) => { const t = ng.trim(); if (t) nganhSet.add(t) }) }
      })
      setAvailableNganh(Array.from(nganhSet).sort())
    } catch (err) { toast.error('Lỗi tải dữ liệu graph') }
    finally { setLoading(false) }
  }

  const getFilteredGraphData = useCallback((data) => {
    if (!data || filterNganh === 'ALL') return data
    const filteredNodes = data.nodes.filter((n) => {
      if (n.type !== 'course') return true
      if (!n.ma_nganh) return false
      return n.ma_nganh.split(',').map(s => s.trim()).includes(filterNganh)
    })
    const nodeIds = new Set(filteredNodes.map(n => n.id))
    return { nodes: filteredNodes, edges: data.edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target)) }
  }, [filterNganh])

  const filteredData = React.useMemo(() => getFilteredGraphData(graphData), [graphData, getFilteredGraphData])

  const handleSelectStudent = async (msv, hoTen) => {
    setSelectedMsv(msv); setSelectedStudentName(hoTen); setSearchText(''); setShowDropdown(false)
    setIsPersonalView(true); setLoadingGraph(true); setSelectedCourse(null); setNodeRelations(null)
    try {
      const [graphRes, statsRes] = await Promise.all([graphService.getStudentOverview(msv), graphService.getStudentStats(msv)])
      setGraphData(graphRes.data); setStats(statsRes.data)
    } catch (err) { toast.error('Lỗi tải đồ thị sinh viên') }
    finally { setLoadingGraph(false) }
  }

  const handleViewAll = async () => {
    setSelectedMsv(null); setSelectedStudentName(''); setSearchText(''); setIsPersonalView(false)
    setLoadingGraph(true); setSelectedCourse(null); setNodeRelations(null)
    try {
      const [graphRes, statsRes] = await Promise.all([graphService.getOverview(), graphService.getStats()])
      setGraphData(graphRes.data); setStats(statsRes.data)
    } catch (err) { toast.error('Lỗi tải dữ liệu graph') }
    finally { setLoadingGraph(false) }
  }

  const filteredStudents = students.filter(s => {
    const q = searchText.toLowerCase()
    return s.msv.toLowerCase().includes(q) || s.ho_ten.toLowerCase().includes(q)
  })

  const isStudentView = !isAdmin || isPersonalView

  // Handle course click from SwimlaneView
  const handleCourseClick = async (node) => {
    setSelectedCourse(node); setLoadingRelations(true); setNodeRelations(null)
    try {
      let msv = null
      if (!isAdmin) msv = user?.msv
      else if (isPersonalView && selectedMsv) msv = selectedMsv
      const res = await graphService.getCourseRelations(node.id, msv)
      setNodeRelations(res.data)
    } catch (err) { toast.error('Lỗi tải thông tin quan hệ môn học') }
    finally { setLoadingRelations(false) }
  }

  // Handle click on a course item in the detail panel → scroll to it on swimlane
  const handleDetailItemClick = (courseItem) => {
    if (!swimlaneRef.current || !filteredData) return
    // Find the node in graphData to get full info
    const node = filteredData.nodes.find(n => n.id === courseItem.ma_mon)
    if (node) {
      swimlaneRef.current.selectAndScrollToNode(node)
    } else {
      // Node might not be visible, just scroll to it
      swimlaneRef.current.scrollToNode(courseItem.ma_mon)
    }
  }

  const completedCount = isStudentView && graphData
    ? new Set(graphData.edges.filter(e => e.type === 'DA_HOAN_THANH').map(e => e.target)).size : 0
  const totalCourses = stats?.so_mon_hoc || 0

  const pageTitle = isAdmin
    ? (isPersonalView ? `Đồ Thị Sinh Viên: ${selectedStudentName}` : 'Tổng Quan Knowledge Graph')
    : 'Đồ Thị Học Tập Của Tôi'
  const graphTitle = isAdmin
    ? (isPersonalView ? `Swimlane — ${selectedStudentName} (${selectedMsv})` : 'Swimlane Knowledge Graph')
    : 'Swimlane học tập cá nhân'

  if (loading) return <div className="loading">Đang tải...</div>

  return (
    <div>
      <div className="page-header">
        <h1>🕸️ {pageTitle}</h1>
        {!isAdmin && user?.msv && (
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>Mã sinh viên: <strong>{user.msv}</strong></p>
        )}
      </div>

      {/* ADMIN TOOLBAR */}
      {isAdmin && (
        <div style={{ background:'linear-gradient(135deg,rgba(79,70,229,0.08) 0%,rgba(99,102,241,0.04) 100%)',
          border:'1px solid rgba(79,70,229,0.15)', borderRadius:12, padding:'16px 20px', marginBottom:20,
          display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, minWidth:'fit-content' }}>
            <span style={{ fontSize:18 }}>👤</span>
            <span style={{ fontSize:14, fontWeight:600, color:'#334155' }}>Xem theo sinh viên:</span>
          </div>
          <div ref={dropdownRef} style={{ position:'relative', flex:'1 1 280px', maxWidth:400 }}>
            <div style={{ display:'flex', alignItems:'center', background:'#fff',
              border:'1px solid '+(showDropdown?'#4f46e5':'#d1d5db'), borderRadius:8, padding:'0 12px',
              transition:'border-color 0.2s,box-shadow 0.2s',
              boxShadow:showDropdown?'0 0 0 3px rgba(79,70,229,0.1)':'none' }}>
              <span style={{ color:'#94a3b8', fontSize:14, marginRight:8 }}>🔍</span>
              <input type="text" placeholder="Nhập tên hoặc MSV sinh viên..." value={searchText}
                onChange={e => { setSearchText(e.target.value); setShowDropdown(true) }}
                onFocus={() => setShowDropdown(true)}
                style={{ flex:1, border:'none', outline:'none', padding:'10px 0', fontSize:14, color:'#1e293b', background:'transparent' }}/>
              {(searchText || selectedMsv) && (
                <button onClick={() => { setSearchText(''); if (selectedMsv) handleViewAll() }}
                  style={{ background:'none', border:'none', cursor:'pointer', color:'#94a3b8', fontSize:16, padding:'0 4px' }}>✕</button>
              )}
            </div>
            {showDropdown && (
              <div style={{ position:'absolute', top:'100%', left:0, right:0, marginTop:4, background:'#fff',
                border:'1px solid #e2e8f0', borderRadius:8, boxShadow:'0 8px 24px rgba(0,0,0,0.12)',
                maxHeight:260, overflowY:'auto', zIndex:100 }}>
                {filteredStudents.length === 0 ? (
                  <div style={{ padding:'12px 16px', color:'#94a3b8', fontSize:13, textAlign:'center' }}>Không tìm thấy sinh viên</div>
                ) : filteredStudents.map(s => (
                  <div key={s.msv} onClick={() => handleSelectStudent(s.msv, s.ho_ten)}
                    style={{ padding:'10px 16px', cursor:'pointer', display:'flex', alignItems:'center', gap:10,
                      borderBottom:'1px solid #f1f5f9', background:selectedMsv===s.msv?'rgba(79,70,229,0.06)':'transparent' }}
                    onMouseEnter={e => e.currentTarget.style.background='rgba(79,70,229,0.06)'}
                    onMouseLeave={e => e.currentTarget.style.background=selectedMsv===s.msv?'rgba(79,70,229,0.06)':'transparent'}>
                    <div style={{ width:32, height:32, borderRadius:'50%',
                      background:selectedMsv===s.msv?'linear-gradient(135deg,#4f46e5,#7c3aed)':'linear-gradient(135deg,#e2e8f0,#cbd5e1)',
                      display:'flex', alignItems:'center', justifyContent:'center', fontSize:14,
                      color:selectedMsv===s.msv?'#fff':'#64748b', fontWeight:600, flexShrink:0 }}>{s.ho_ten.charAt(0)}</div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:'#1e293b', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.ho_ten}</div>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{s.msv}{s.khoa?` • ${s.khoa}`:''}</div>
                    </div>
                    {selectedMsv===s.msv && <span style={{ color:'#4f46e5', fontSize:16 }}>✓</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            {isPersonalView ? (<>
              <span style={{ background:'linear-gradient(135deg,#4f46e5,#7c3aed)', color:'#fff', padding:'5px 12px',
                borderRadius:20, fontSize:12, fontWeight:600, display:'inline-flex', alignItems:'center', gap:4 }}>👤 {selectedMsv}</span>
              <button onClick={handleViewAll} style={{ background:'#fff', border:'1px solid #d1d5db', borderRadius:8,
                padding:'7px 14px', fontSize:13, color:'#475569', cursor:'pointer', fontWeight:500 }}>↩ Xem toàn bộ</button>
            </>) : (
              <span style={{ background:'rgba(34,197,94,0.1)', color:'#16a34a', padding:'5px 12px',
                borderRadius:20, fontSize:12, fontWeight:600 }}>📊 Toàn bộ hệ thống</span>
            )}
          </div>
        </div>
      )}

      {loadingGraph && <div style={{ textAlign:'center', padding:12, color:'#4f46e5', fontSize:14, fontWeight:500 }}>⏳ Đang tải đồ thị...</div>}

      {/* MAJOR FILTER */}
      {isAdmin && availableNganh.length > 0 && (
        <div style={{ background:'linear-gradient(135deg,rgba(79,70,229,0.08) 0%,rgba(99,102,241,0.04) 100%)',
          border:'1px solid rgba(79,70,229,0.15)', borderRadius:12, padding:'12px 20px', marginBottom:20,
          display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
          <span style={{ fontSize:14, fontWeight:600, color:'#334155' }}>🎓 Lọc theo ngành:</span>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            <button onClick={() => setFilterNganh('ALL')} style={{ padding:'6px 16px', borderRadius:20, fontSize:13, fontWeight:600,
              border:filterNganh==='ALL'?'2px solid #4f46e5':'1px solid #d1d5db',
              background:filterNganh==='ALL'?'linear-gradient(135deg,#4f46e5,#7c3aed)':'#fff',
              color:filterNganh==='ALL'?'#fff':'#475569', cursor:'pointer' }}>Tất cả</button>
            {availableNganh.map(n => (
              <button key={n} onClick={() => setFilterNganh(n)} style={{ padding:'6px 16px', borderRadius:20, fontSize:13, fontWeight:600,
                border:filterNganh===n?'2px solid #4f46e5':'1px solid #d1d5db',
                background:filterNganh===n?'linear-gradient(135deg,#4f46e5,#7c3aed)':'#fff',
                color:filterNganh===n?'#fff':'#475569', cursor:'pointer' }}>{n}</button>
            ))}
          </div>
        </div>
      )}

      {/* STATS */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-icon blue">📖</div><div className="stat-info"><h3>{stats.so_mon_hoc}</h3><p>Môn học</p></div></div>
          {isStudentView ? (
            <div className="stat-card"><div className="stat-icon green">✅</div><div className="stat-info"><h3>{completedCount} / {totalCourses}</h3><p>Đã hoàn thành</p></div></div>
          ) : (
            <div className="stat-card"><div className="stat-icon green">👨‍🎓</div><div className="stat-info"><h3>{stats.so_sinh_vien}</h3><p>Sinh viên</p></div></div>
          )}
          <div className="stat-card"><div className="stat-icon purple">🔗</div><div className="stat-info"><h3>{stats.so_quan_he_tien_quyet}</h3><p>Tiên quyết</p></div></div>
          <div className="stat-card"><div className="stat-icon orange">{isStudentView?'📊':'✅'}</div><div className="stat-info"><h3>{stats.so_quan_he_hoan_thanh}</h3><p>{isStudentView?'Môn đã hoàn thành':'Hoàn thành'}</p></div></div>
        </div>
      )}

      {/* SWIMLANE + DETAIL PANEL */}
      <div className="card">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <h2 style={{ fontSize:16 }}>{graphTitle}</h2>
          <div style={{ display:'flex', gap:16, fontSize:13, color:'#64748b', flexWrap:'wrap' }}>
            <span><span style={{ color:'#4f46e5', fontWeight:'bold' }}>●</span> Môn học</span>
            {isStudentView && <span><span style={{ color:'#16a34a', fontWeight:'bold' }}>●</span> Đã hoàn thành</span>}
            <span><span style={{ color:'#f59e0b', fontWeight:'bold' }}>●</span> Sinh viên</span>
            <span style={{ borderLeft:'2px solid #94a3b8', paddingLeft:8 }}>— Tiên quyết</span>
            {isStudentView && <span style={{ borderLeft:'2px dashed #86efac', paddingLeft:8 }}>--- Hoàn thành</span>}
          </div>
        </div>

        <div className="swimlane-wrapper">
          <SwimlaneView ref={swimlaneRef} graphData={filteredData} edges={filteredData?.edges||[]} isStudentView={isStudentView}
            onCourseClick={handleCourseClick} selectedMsv={selectedMsv} isZoomedOut={!!selectedCourse} />

          {/* DETAIL PANEL */}
          <div ref={detailPanelRef} className={`graph-detail-panel ${selectedCourse ? 'open' : ''}`}>
            {selectedCourse && (<>
              <div className="graph-detail-header">
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                    <span style={{ fontSize:20 }}>📖</span>
                    <span style={{ fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:12,
                      background:'rgba(79,70,229,0.1)', color:'#4f46e5' }}>Môn học</span>
                  </div>
                  <h3 style={{ fontSize:15, fontWeight:700, color:'#1e293b', margin:0 }}>{selectedCourse.label}</h3>
                  <p style={{ fontSize:12, color:'#64748b', margin:'2px 0 0' }}>
                    {selectedCourse.id}{selectedCourse.so_tin_chi&&` • ${selectedCourse.so_tin_chi} tín chỉ`}
                    {selectedCourse.hoc_ky_goi_y&&` • HK ${selectedCourse.hoc_ky_goi_y}`}
                  </p>
                </div>
                <button onClick={() => { setSelectedCourse(null); setNodeRelations(null) }} className="graph-detail-close">✕</button>
              </div>
              <div className="graph-detail-body">
                {nodeRelations && nodeRelations.self_completed !== undefined && (
                  <div style={{ padding:'10px 14px', borderRadius:8,
                    background:nodeRelations.self_completed?'rgba(34,197,94,0.08)':'rgba(148,163,184,0.08)',
                    border:`1px solid ${nodeRelations.self_completed?'rgba(34,197,94,0.2)':'rgba(148,163,184,0.15)'}`,
                    marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ fontSize:16 }}>{nodeRelations.self_completed?'✅':'⭕'}</span>
                    <div>
                      <div style={{ fontSize:13, fontWeight:600, color:nodeRelations.self_completed?'#16a34a':'#64748b' }}>
                        {nodeRelations.self_completed?'Đã hoàn thành':'Chưa hoàn thành'}</div>
                      {nodeRelations.self_diem!=null && <div style={{ fontSize:12, color:'#16a34a' }}>Điểm: {nodeRelations.self_diem}</div>}
                    </div>
                  </div>
                )}
                {loadingRelations ? (
                  <div style={{ textAlign:'center', padding:20, color:'#94a3b8' }}><div style={{ fontSize:20, marginBottom:8 }}>⏳</div>Đang tải...</div>
                ) : nodeRelations ? (
                  <div>
                    <div className="graph-detail-section">
                      <h4><span style={{ color:'#f59e0b' }}>⬆</span> Môn tiên quyết
                        <span className="graph-detail-count">{nodeRelations.prerequisites?.length||0}</span></h4>
                      {(!nodeRelations.prerequisites||nodeRelations.prerequisites.length===0) ? (
                        <p className="graph-detail-empty">Không có môn tiên quyết</p>
                      ) : nodeRelations.prerequisites.map(p => (
                        <div key={p.ma_mon} className={`graph-detail-item ${p.completed?'completed':'pending'} clickable`}
                          onClick={() => handleDetailItemClick(p)}
                          title="Click để xem trên đồ thị">
                          <span className="graph-detail-item-icon">{p.completed?'✓':'○'}</span>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div className="graph-detail-item-name">{p.ten_mon}</div>
                            <div className="graph-detail-item-id">{p.ma_mon} • {p.so_tin_chi} TC</div>
                          </div>
                          {p.diem!=null && <span className="graph-detail-item-score">Điểm: {p.diem}</span>}
                        </div>
                      ))}
                    </div>
                    <div className="graph-detail-section">
                      <h4><span style={{ color:'#3b82f6' }}>⬇</span> Môn tiếp theo
                        <span className="graph-detail-count">{nodeRelations.dependents?.length||0}</span></h4>
                      {(!nodeRelations.dependents||nodeRelations.dependents.length===0) ? (
                        <p className="graph-detail-empty">Không có môn phụ thuộc</p>
                      ) : nodeRelations.dependents.map(d => (
                        <div key={d.ma_mon} className={`graph-detail-item ${d.completed?'completed':'pending'} clickable`}
                          onClick={() => handleDetailItemClick(d)}
                          title="Click để xem trên đồ thị">
                          <span className="graph-detail-item-icon">{d.completed?'✓':'○'}</span>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div className="graph-detail-item-name">{d.ten_mon}</div>
                            <div className="graph-detail-item-id">{d.ma_mon} • {d.so_tin_chi} TC</div>
                          </div>
                          {d.diem!=null && <span className="graph-detail-item-score">Điểm: {d.diem}</span>}
                        </div>
                      ))}
                    </div>
                    {nodeRelations.completed_by && nodeRelations.completed_by.length > 0 && (
                      <div className="graph-detail-section">
                        <h4><span style={{ color:'#22c55e' }}>👨‍🎓</span> Sinh viên đã hoàn thành
                          <span className="graph-detail-count">{nodeRelations.completed_by.length}</span></h4>
                        {nodeRelations.completed_by.map(s => (
                          <div key={s.msv} className="graph-detail-item completed">
                            <span className="graph-detail-item-icon">✓</span>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div className="graph-detail-item-name">{s.ho_ten}</div>
                              <div className="graph-detail-item-id">{s.msv}</div>
                            </div>
                            <span className="graph-detail-item-score">Điểm: {s.diem}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </>)}
          </div>
        </div>

        <p style={{ fontSize:12, color:'#94a3b8', marginTop:8 }}>
          💡 Click vào node sinh viên để xem lộ trình hoàn thành • Click môn học để xem chuỗi tiên quyết
          {isStudentView && ' • Môn xanh lá là các môn đã hoàn thành'}
        </p>
      </div>
    </div>
  )
}

export default GraphOverviewPage
