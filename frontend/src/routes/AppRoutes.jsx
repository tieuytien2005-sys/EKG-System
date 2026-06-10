// ============================================
// AppRoutes.jsx - Cấu hình routing với phân quyền
// Public: /login, /register
// Admin: /, /courses, /students, /prerequisites, /seed
// Auth (admin + user): /graph, /recommendation, /learning-path
// ============================================

import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import ProtectedRoute from '../components/ProtectedRoute.jsx'

import LoginPage from '../pages/LoginPage.jsx'
import RegisterPage from '../pages/RegisterPage.jsx'
import HomePage from '../pages/HomePage.jsx'
import CoursesPage from '../pages/CoursesPage.jsx'
import StudentsPage from '../pages/StudentsPage.jsx'
import GraphOverviewPage from '../pages/GraphOverviewPage.jsx'
import RecommendationPage from '../pages/RecommendationPage.jsx'
import LearningPathPage from '../pages/LearningPathPage.jsx'
import PrerequisitesPage from '../pages/PrerequisitesPage.jsx'
import MyCoursesPage from '../pages/MyCoursesPage.jsx'
import MajorsPage from '../pages/MajorsPage.jsx'

function AppRoutes() {
  const { isAuthenticated, isAdmin } = useAuth()

  // Xác định trang mặc định theo role
  const defaultRoute = isAdmin ? '/' : '/my-courses'

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <RegisterPage />}
      />

      {/* Admin only routes */}
      <Route path="/" element={
        <ProtectedRoute role="admin"><HomePage /></ProtectedRoute>
      } />
      <Route path="/courses" element={
        <ProtectedRoute role="admin"><CoursesPage /></ProtectedRoute>
      } />
      <Route path="/students" element={
        <ProtectedRoute role="admin"><StudentsPage /></ProtectedRoute>
      } />
      <Route path="/prerequisites" element={
        <ProtectedRoute role="admin"><PrerequisitesPage /></ProtectedRoute>
      } />
      <Route path="/majors" element={
        <ProtectedRoute role="admin"><MajorsPage /></ProtectedRoute>
      } />

      {/* Auth routes (admin + user) */}
      <Route path="/graph" element={
        <ProtectedRoute><GraphOverviewPage /></ProtectedRoute>
      } />
      <Route path="/recommendation" element={
        <ProtectedRoute><RecommendationPage /></ProtectedRoute>
      } />
      <Route path="/learning-path" element={
        <ProtectedRoute><LearningPathPage /></ProtectedRoute>
      } />
      <Route path="/my-courses" element={
        <ProtectedRoute><MyCoursesPage /></ProtectedRoute>
      } />

      {/* Fallback */}
      <Route path="*" element={<Navigate to={defaultRoute} replace />} />
    </Routes>
  )
}

export default AppRoutes
