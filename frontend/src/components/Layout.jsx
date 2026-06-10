// ============================================
// Layout.jsx - Layout chung cho toàn bộ app
// Gồm Sidebar bên trái + Content bên phải
// ============================================

import React from 'react'
import Sidebar from './Sidebar.jsx'

function Layout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="content-area">
        {children}
      </main>
    </div>
  )
}

export default Layout
