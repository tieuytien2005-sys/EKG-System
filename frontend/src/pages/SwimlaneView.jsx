import React, { useState, useEffect, useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react'
import { buildSemesterBuckets, computeStudentHighlight, computeCourseHighlight, calcEdgePaths, findNextTask } from './swimlaneHelpers'

const SwimlaneView = forwardRef(function SwimlaneView({ graphData, edges: allEdges, isStudentView, onCourseClick, selectedMsv, isZoomedOut }, ref) {
  const scale = isZoomedOut ? 0.85 : 1
  const [selectedNode, setSelectedNode] = useState(null)
  const [svgSize, setSvgSize] = useState({ w: 0, h: 0 })
  const [edgePaths, setEdgePaths] = useState([])
  const [hoveredNode, setHoveredNode] = useState(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })
  const nodeRefsMap = useRef({})
  const containerRef = useRef(null)
  const bodyRef = useRef(null)
  const scrollRef = useRef(null)
  const pulseTimeoutRef = useRef(null)

  const { studentNodes, semesterBuckets } = useMemo(
    () => buildSemesterBuckets(graphData), [graphData]
  )

  const edges = useMemo(() => graphData?.edges || [], [graphData])

  const highlight = useMemo(() => {
    if (!selectedNode || !graphData) return null
    if (selectedNode.type === 'student') return computeStudentHighlight(selectedNode, edges)
    if (selectedNode.type === 'course') return computeCourseHighlight(selectedNode, edges)
    return null
  }, [selectedNode, edges, graphData])

  const recalcEdges = useCallback(() => {
    const el = bodyRef.current
    if (!el) return
    setSvgSize({ w: el.scrollWidth, h: el.scrollHeight })
    const prereqEdges = edges.filter(e => e.type === 'TIEN_QUYET_CHO')
    const completionEdges = (highlight?.type === 'student')
      ? edges.filter(e => e.type === 'DA_HOAN_THANH' && e.source === highlight.studentId)
      : []
    const visibleEdges = [...prereqEdges, ...completionEdges]
    setEdgePaths(calcEdgePaths(visibleEdges, nodeRefsMap.current, el, scale))
  }, [edges, highlight, scale])

  useEffect(() => { const t = setTimeout(recalcEdges, 50); return () => clearTimeout(t) }, [recalcEdges, graphData])

  useEffect(() => {
    const el = bodyRef.current; if (!el) return
    const ro = new ResizeObserver(() => recalcEdges()); ro.observe(el)
    return () => ro.disconnect()
  }, [recalcEdges])

  useEffect(() => { setSelectedNode(null) }, [graphData])

  // Recalc edges sau khi zoom transition hoàn tất (350ms CSS transition)
  useEffect(() => {
    const t = setTimeout(recalcEdges, 400)
    return () => clearTimeout(t)
  }, [isZoomedOut, recalcEdges])

  const setNodeRef = useCallback((id, el) => { if (el) nodeRefsMap.current[id] = el; else delete nodeRefsMap.current[id] }, [])

  // Scroll to center a node in the viewport with smooth animation
  const scrollToNode = useCallback((nodeId) => {
    const nodeEl = nodeRefsMap.current[nodeId]
    const scrollEl = scrollRef.current
    if (!nodeEl || !scrollEl) return

    // Calculate position to center node in scroll container
    const nodeRect = nodeEl.getBoundingClientRect()
    const scrollRect = scrollEl.getBoundingClientRect()

    const targetScrollLeft = scrollEl.scrollLeft + (nodeRect.left - scrollRect.left) - (scrollRect.width / 2) + (nodeRect.width / 2)
    const targetScrollTop = scrollEl.scrollTop + (nodeRect.top - scrollRect.top) - (scrollRect.height / 2) + (nodeRect.height / 2)

    scrollEl.scrollTo({
      left: Math.max(0, targetScrollLeft),
      top: Math.max(0, targetScrollTop),
      behavior: 'smooth'
    })

    // Pulse animation on the target node
    if (pulseTimeoutRef.current) clearTimeout(pulseTimeoutRef.current)
    // Remove previous pulse
    Object.values(nodeRefsMap.current).forEach(el => el.classList.remove('scroll-focus'))
    nodeEl.classList.add('scroll-focus')
    pulseTimeoutRef.current = setTimeout(() => {
      nodeEl.classList.remove('scroll-focus')
    }, 1000)
  }, [])

  // Auto-scroll đến môn tiếp theo cần làm khi data load xong (student view)
  useEffect(() => {
    if (!isStudentView || !graphData) return
    const nextTask = findNextTask(graphData)
    if (nextTask) {
      // Đợi DOM render nodes xong rồi mới scroll
      const timer = setTimeout(() => scrollToNode(nextTask.id), 350)
      return () => clearTimeout(timer)
    }
  }, [graphData, isStudentView, scrollToNode])

  // Expose scrollToNode and selectNode to parent via ref
  useImperativeHandle(ref, () => ({
    scrollToNode: (nodeId) => {
      scrollToNode(nodeId)
    },
    selectAndScrollToNode: (node) => {
      setSelectedNode(node)
      if (node.type === 'course' && onCourseClick) onCourseClick(node)
      // Small delay to let state settle before scrolling
      setTimeout(() => scrollToNode(node.id), 60)
    }
  }), [scrollToNode, onCourseClick])

  const handleNodeClick = (node, e) => {
    e.stopPropagation()
    if (selectedNode?.id === node.id) { setSelectedNode(null); return }
    setSelectedNode(node)
    if (node.type === 'course' && onCourseClick) onCourseClick(node)
    // Auto-scroll to the clicked node
    setTimeout(() => scrollToNode(node.id), 60)
  }

  const handleBgClick = () => { setSelectedNode(null) }

  const getNodeClass = (node) => {
    const cls = ['swimlane-node', node.type]
    if (node.completed && isStudentView) cls.push('completed-node')
    if (!highlight) return cls.join(' ')
    if (selectedNode?.id === node.id) cls.push('selected')
    else if (highlight.highlightedNodeIds.has(node.id)) {
      cls.push('highlighted')
      if (highlight.type === 'student' && highlight.completedCourseIds?.has(node.id)) cls.push('completed-node')
    } else cls.push('dimmed')
    return cls.join(' ')
  }

  const getEdgeStyle = (ep) => {
    const key = ep.key
    const isPrereq = ep.type === 'TIEN_QUYET_CHO'
    const isCompletion = ep.type === 'DA_HOAN_THANH'
    if (!highlight) {
      if (isCompletion) return { stroke: 'transparent', strokeWidth: 0, opacity: 0, dash: '' }
      return { stroke: '#94a3b8', strokeWidth: 1.2, opacity: 0.35, dash: '' }
    }
    if (highlight.type === 'student') {
      if (isCompletion && highlight.completedEdgeKeys?.has(key))
        return { stroke: '#22c55e', strokeWidth: 2.5, opacity: 1, dash: '6,4' }
      if (isPrereq && highlight.adjacentPrereqEdgeKeys?.has(key))
        return { stroke: '#6366f1', strokeWidth: 2, opacity: 0.9, dash: '' }
      return { stroke: '#94a3b8', strokeWidth: 1, opacity: 0.08, dash: '' }
    }
    if (highlight.type === 'course') {
      if (isCompletion) return { stroke: 'transparent', strokeWidth: 0, opacity: 0, dash: '' }
      if (highlight.highlightedEdgeKeys?.has(key))
        return { stroke: '#6366f1', strokeWidth: 2.5, opacity: 1, dash: '' }
      return { stroke: '#94a3b8', strokeWidth: 1, opacity: 0.08, dash: '' }
    }
    return { stroke: '#94a3b8', strokeWidth: 1, opacity: 0.1, dash: '' }
  }

  const columns = [1,2,3,4,5,6,7,8,'null']

  const handleMouseEnter = (node, e) => { setHoveredNode(node); setTooltipPos({ x: e.clientX, y: e.clientY }) }
  const handleMouseMove = (e) => { if (hoveredNode) setTooltipPos({ x: e.clientX, y: e.clientY }) }

  const renderNode = (node) => (
    <div key={node.id} ref={el => setNodeRef(node.id, el)}
      className={getNodeClass(node)}
      onClick={e => handleNodeClick(node, e)}
      onMouseEnter={e => handleMouseEnter(node, e)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoveredNode(null)}>
      {node.completed && isStudentView && <span className="completed-badge">✓</span>}
      <div className="swimlane-node-id">{node.id}</div>
      <div className="swimlane-node-label">{node.label}</div>
      {node.type === 'course' && (
        <div className="swimlane-node-meta">
          {node.so_tin_chi && <span>{node.so_tin_chi} TC</span>}
        </div>
      )}
    </div>
  )

  if (!graphData || !graphData.nodes.length) return <div className="empty-state"><p>Chưa có dữ liệu graph.</p></div>

  return (
    <div style={{ position: 'relative' }}>
      <div className="swimlane-scroll" ref={scrollRef} onClick={handleBgClick}>
        <div className={`swimlane-container${isZoomedOut ? ' graph-zoomed-out' : ''}`} ref={containerRef}>
          <div className="swimlane-header-row">
            <div className="swimlane-header-cell">👤 Sinh viên<span className="hk-count">{studentNodes.length} SV</span></div>
            {[1,2,3,4,5,6,7,8].map(hk => (
              <div key={hk} className="swimlane-header-cell">HK {hk}<span className="hk-count">{semesterBuckets[hk]?.length || 0} môn</span></div>
            ))}
            <div className="swimlane-header-cell">Chưa phân bổ<span className="hk-count">{semesterBuckets['null']?.length || 0} môn</span></div>
          </div>
          <div className="swimlane-body" ref={bodyRef}>
            <svg className="swimlane-svg-overlay" width={svgSize.w || '100%'} height={svgSize.h || '100%'}>
              <defs>
                <marker id="arrow-prereq" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto-start-reverse">
                  <path d="M0,0 L10,4 L0,8 Z" fill="#6366f1"/>
                </marker>
                <marker id="arrow-complete" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto-start-reverse">
                  <path d="M0,0 L10,4 L0,8 Z" fill="#22c55e"/>
                </marker>
                <marker id="arrow-dim" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto-start-reverse">
                  <path d="M0,0 L10,4 L0,8 Z" fill="#94a3b8"/>
                </marker>
              </defs>
              {edgePaths.map((ep, i) => {
                const st = getEdgeStyle(ep)
                if (st.opacity === 0) return null
                const markerId = st.stroke === '#22c55e' ? 'arrow-complete' : st.opacity > 0.5 ? 'arrow-prereq' : 'arrow-dim'
                return <path key={i} d={ep.path} fill="none" stroke={st.stroke} strokeWidth={st.strokeWidth}
                  opacity={st.opacity} strokeDasharray={st.dash} markerEnd={`url(#${markerId})`}/>
              })}
            </svg>
            <div className="swimlane-col student-col">
              {studentNodes.map(n => renderNode(n))}
            </div>
            {columns.map(col => (
              <div key={col} className={`swimlane-col${col === 'null' ? ' unassigned-col' : ''}`}>
                {(semesterBuckets[col] || []).map(n => renderNode(n))}
              </div>
            ))}
          </div>
        </div>
      </div>
      {hoveredNode && (
        <div style={{ position:'fixed', left:tooltipPos.x+14, top:tooltipPos.y-10, background:'rgba(15,23,42,0.95)',
          color:'#fff', padding:'8px 12px', borderRadius:8, fontSize:12, lineHeight:1.5, pointerEvents:'none',
          zIndex:1000, boxShadow:'0 4px 12px rgba(0,0,0,0.3)', maxWidth:240 }}>
          <div style={{fontWeight:'bold',marginBottom:2}}>{hoveredNode.type==='course'?'📖':'👤'} {hoveredNode.label}</div>
          <div style={{color:'#94a3b8'}}>ID: {hoveredNode.id}</div>
          {hoveredNode.so_tin_chi && <div style={{color:'#94a3b8'}}>Tín chỉ: {hoveredNode.so_tin_chi}</div>}
          {hoveredNode.hoc_ky_goi_y && <div style={{color:'#94a3b8'}}>HK gợi ý: {hoveredNode.hoc_ky_goi_y}</div>}
          {hoveredNode.completed && isStudentView && <div style={{color:'#22c55e',fontWeight:'bold',marginTop:2}}>✓ Đã hoàn thành</div>}
          <div style={{color:'#818cf8',fontSize:11,marginTop:4}}>💡 Click để xem chi tiết</div>
        </div>
      )}
    </div>
  )
})

export default SwimlaneView
