import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppHeader from './components/layout/AppHeader';
import AppFooter from './components/layout/AppFooter';
import LoadingState from './components/ui/LoadingState';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import ApplyLeavePage from './pages/employee/ApplyLeavePage';
import MyApplicationsPage from './pages/employee/MyApplicationsPage';
import ApplicationDetailPage from './pages/employee/ApplicationDetailPage';
import EditApplicationPage from './pages/employee/EditApplicationPage';
import ProfilePage from './pages/employee/ProfilePage';

import AdminDashboard from './pages/admin/AdminDashboard';
import ReviewQueuePage from './pages/admin/ReviewQueuePage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminApplicationDetailPage from './pages/admin/AdminApplicationDetailPage';
import EmployeesPage from './pages/admin/EmployeesPage';
import EmployeeFormPage from './pages/admin/EmployeeFormPage';
import EmployeeDetailPage from './pages/admin/EmployeeDetailPage';
import LeaveTypesPage from './pages/admin/LeaveTypesPage';
import ReportsPage from './pages/admin/ReportsPage';
import ActivityLogsPage from './pages/admin/ActivityLogsPage';

import ForbiddenPage from './pages/ForbiddenPage';
import NotFoundPage from './pages/NotFoundPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-main">
        <LoadingState message="Initializing Cavite State University Leave Application System…" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/admin' : '/dashboard'}
      replace
    />
  );
}

export default function App() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <AppHeader />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Employee Routes */}
        <Route
          path="/dashboard"
          element={
            <RoleRoute role="employee">
              <EmployeeDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/apply"
          element={
            <RoleRoute role="employee">
              <ApplyLeavePage />
            </RoleRoute>
          }
        />
        <Route
          path="/applications"
          element={
            <RoleRoute role="employee">
              <MyApplicationsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/applications/:id"
          element={
            <RoleRoute role="employee">
              <ApplicationDetailPage />
            </RoleRoute>
          }
        />
        <Route
          path="/applications/:id/edit"
          element={
            <RoleRoute role="employee">
              <EditApplicationPage />
            </RoleRoute>
          }
        />

        {/* Shared Authenticated Route */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Administrator Routes */}
        <Route
          path="/admin"
          element={
            <RoleRoute role="admin">
              <AdminDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/review"
          element={
            <RoleRoute role="admin">
              <ReviewQueuePage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/applications"
          element={
            <RoleRoute role="admin">
              <AdminApplicationsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/applications/:id"
          element={
            <RoleRoute role="admin">
              <AdminApplicationDetailPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/employees"
          element={
            <RoleRoute role="admin">
              <EmployeesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/employees/new"
          element={
            <RoleRoute role="admin">
              <EmployeeFormPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/employees/:id/edit"
          element={
            <RoleRoute role="admin">
              <EmployeeFormPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/employees/:id"
          element={
            <RoleRoute role="admin">
              <EmployeeDetailPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/leave-types"
          element={
            <RoleRoute role="admin">
              <LeaveTypesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RoleRoute role="admin">
              <ReportsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/logs"
          element={
            <RoleRoute role="admin">
              <ActivityLogsPage />
            </RoleRoute>
          }
        />

        {/* Error Routes */}
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <AppFooter />
    </>
  );
}
