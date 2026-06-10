// ============================================
// App.jsx - Root Component
// AuthProvider + Layout hoặc Auth pages
// ============================================

import React from 'react'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { useLocation } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext.jsx'
import Layout from './components/Layout.jsx'
import AppRoutes from './routes/AppRoutes.jsx'
import './App.css'

function AppContent() {
  const location = useLocation()
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'

  // Login/Register pages không cần sidebar layout
  if (isAuthPage) {
    return <AppRoutes />
  }

  return (
    <Layout>
      <AppRoutes />
    </Layout>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
      <ToastContainer position="top-right" autoClose={3000} />
    </AuthProvider>
  )
}

export default App
