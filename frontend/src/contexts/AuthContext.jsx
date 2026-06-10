// ============================================
// AuthContext.jsx - Authentication Context
// Quản lý trạng thái đăng nhập toàn cục
// Cung cấp: login, logout, register, user info
// ============================================

import React, { createContext, useContext, useState, useEffect } from 'react'
import authService from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Khôi phục session từ localStorage khi app load
  useEffect(() => {
    const token = localStorage.getItem('ekg_token')
    const savedUser = localStorage.getItem('ekg_user')
    if (token && savedUser) {
      try {
        const parsed = JSON.parse(savedUser)
        setUser(parsed)
        // Verify token vẫn hợp lệ
        authService.getMe()
          .then(res => {
            setUser({ ...parsed, ho_ten: res.data.ho_ten })
          })
          .catch(() => {
            // Token hết hạn → logout
            localStorage.removeItem('ekg_token')
            localStorage.removeItem('ekg_user')
            setUser(null)
          })
      } catch {
        localStorage.removeItem('ekg_token')
        localStorage.removeItem('ekg_user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (username, password) => {
    const res = await authService.login(username, password)
    const data = res.data
    localStorage.setItem('ekg_token', data.access_token)
    const userData = {
      username: data.username,
      role: data.role,
      msv: data.msv,
    }
    localStorage.setItem('ekg_user', JSON.stringify(userData))
    setUser(userData)
    return data
  }

  const register = async (username, password, msv) => {
    const res = await authService.register(username, password, msv)
    const data = res.data
    localStorage.setItem('ekg_token', data.access_token)
    const userData = {
      username: data.username,
      role: data.role,
      msv: data.msv,
    }
    localStorage.setItem('ekg_user', JSON.stringify(userData))
    setUser(userData)
    return data
  }

  const logout = () => {
    localStorage.removeItem('ekg_token')
    localStorage.removeItem('ekg_user')
    setUser(null)
  }

  const isAuthenticated = !!user
  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      isAuthenticated,
      isAdmin,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
