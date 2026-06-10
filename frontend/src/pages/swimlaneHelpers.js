// swimlaneHelpers.js — Logic tính toán cho Swimlane Layout

/** Phân nhóm nodes theo học kỳ */
export function buildSemesterBuckets(filteredData) {
  if (!filteredData) return { studentNodes: [], semesterBuckets: {}, courseNodes: [] }
  const sNodes = filteredData.nodes.filter(n => n.type === 'student')
  const cNodes = filteredData.nodes.filter(n => n.type === 'course')
  const completedIds = new Set(
    filteredData.edges.filter(e => e.type === 'DA_HOAN_THANH').map(e => e.target)
  )
  const processed = cNodes.map(n => ({ ...n, completed: completedIds.has(n.id) }))
  const buckets = {}
  for (let i = 1; i <= 8; i++) buckets[i] = []
  buckets['null'] = []
  processed.forEach(n => {
    const hk = n.hoc_ky_goi_y
    if (hk && hk >= 1 && hk <= 8) buckets[hk].push(n)
    else buckets['null'].push(n)
  })
  return { studentNodes: sNodes, semesterBuckets: buckets, courseNodes: processed }
}

/** Tính highlight khi click student */
export function computeStudentHighlight(selectedNode, edges) {
  const completedEdges = edges.filter(e => e.type === 'DA_HOAN_THANH' && e.source === selectedNode.id)
  const completedCourseIds = new Set(completedEdges.map(e => e.target))
  const prereqEdges = edges.filter(e => e.type === 'TIEN_QUYET_CHO')
  const adjacentEdgeKeys = new Set()
  const adjacentNodeIds = new Set()
  for (const cid of completedCourseIds) {
    for (const e of prereqEdges) {
      if (e.target === cid) { adjacentEdgeKeys.add(e.source + '->' + e.target); adjacentNodeIds.add(e.source) }
      if (e.source === cid) { adjacentEdgeKeys.add(e.source + '->' + e.target); adjacentNodeIds.add(e.target) }
    }
  }
  const highlightedNodeIds = new Set([selectedNode.id, ...completedCourseIds, ...adjacentNodeIds])
  return {
    type: 'student', highlightedNodeIds, completedCourseIds,
    completedEdgeKeys: new Set(completedEdges.map(e => e.source + '->' + e.target)),
    adjacentPrereqEdgeKeys: adjacentEdgeKeys, studentId: selectedNode.id,
  }
}

/** Tính highlight khi click course — BFS full prereq chain */
export function computeCourseHighlight(selectedNode, edges) {
  const prereqEdges = edges.filter(e => e.type === 'TIEN_QUYET_CHO')
  const ancestors = new Set(), ancestorKeys = new Set()
  let q = [selectedNode.id]
  while (q.length) {
    const cur = q.shift()
    for (const e of prereqEdges) {
      if (e.target === cur && !ancestors.has(e.source)) {
        ancestors.add(e.source); ancestorKeys.add(e.source + '->' + e.target); q.push(e.source)
      }
    }
  }
  const descendants = new Set(), descKeys = new Set()
  q = [selectedNode.id]
  while (q.length) {
    const cur = q.shift()
    for (const e of prereqEdges) {
      if (e.source === cur && !descendants.has(e.target)) {
        descendants.add(e.target); descKeys.add(e.source + '->' + e.target); q.push(e.target)
      }
    }
  }
  const highlightedNodeIds = new Set([selectedNode.id, ...ancestors, ...descendants])
  const highlightedEdgeKeys = new Set([...ancestorKeys, ...descKeys])
  return { type: 'course', highlightedNodeIds, highlightedEdgeKeys }
}

/** Tìm môn tiếp theo cần làm (chưa hoàn thành + đã đủ tiên quyết) */
export function findNextTask(graphData) {
  if (!graphData) return null

  const completedIds = new Set(
    graphData.edges.filter(e => e.type === 'DA_HOAN_THANH').map(e => e.target)
  )

  // Build prerequisite map: courseId -> Set of prerequisite courseIds
  // TIEN_QUYET_CHO: source là tiên quyết CỦA target
  const prereqMap = {}
  for (const e of graphData.edges) {
    if (e.type !== 'TIEN_QUYET_CHO') continue
    if (!prereqMap[e.target]) prereqMap[e.target] = new Set()
    prereqMap[e.target].add(e.source)
  }

  const courseNodes = graphData.nodes.filter(n => n.type === 'course')

  // Tìm các môn chưa hoàn thành mà đã đủ tiên quyết
  const candidates = courseNodes.filter(n => {
    if (completedIds.has(n.id)) return false
    const prereqs = prereqMap[n.id]
    if (!prereqs || prereqs.size === 0) return true
    for (const pid of prereqs) {
      if (!completedIds.has(pid)) return false
    }
    return true
  })

  // Sắp xếp theo học kỳ gợi ý tăng dần
  candidates.sort((a, b) => {
    const aHk = a.hoc_ky_goi_y || 999
    const bHk = b.hoc_ky_goi_y || 999
    return aHk - bHk
  })

  return candidates.length > 0 ? candidates[0] : null
}

/** Tính SVG edge paths từ DOM refs (scale: hệ số zoom của container) */
export function calcEdgePaths(edges, nodeRefsMap, containerEl, scale = 1) {
  if (!containerEl) return []
  const cRect = containerEl.getBoundingClientRect()
  const sL = containerEl.scrollLeft || 0
  const sT = containerEl.scrollTop || 0
  const paths = []
  for (const edge of edges) {
    const srcEl = nodeRefsMap[edge.source]
    const tgtEl = nodeRefsMap[edge.target]
    if (!srcEl || !tgtEl) continue
    const sr = srcEl.getBoundingClientRect()
    const tr = tgtEl.getBoundingClientRect()
    // Chia cho scale để chuyển từ visual coords → SVG pre-transform coords
    const sx = (sr.right - cRect.left) / scale + sL
    const sy = (sr.top + sr.height / 2 - cRect.top) / scale + sT
    const tx = (tr.left - cRect.left) / scale + sL
    const ty = (tr.top + tr.height / 2 - cRect.top) / scale + sT
    const dx = Math.abs(tx - sx)
    const cpx = Math.max(dx * 0.4, 30)
    let path
    if (tx > sx) {
      path = `M${sx},${sy} C${sx + cpx},${sy} ${tx - cpx},${ty} ${tx},${ty}`
    } else {
      path = `M${sx},${sy} C${sx + cpx},${sy} ${tx - cpx},${ty} ${tx},${ty}`
    }
    paths.push({ ...edge, path, key: edge.source + '->' + edge.target })
  }
  return paths
}
