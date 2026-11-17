import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';

export default function RoleRoute({ role, children }) {
  const { user } = useAuth();

  return (
    <ProtectedRoute>
      {user && user.role !== role ? (
        <Navigate to="/forbidden" replace />
      ) : (
        children
      )}
    </ProtectedRoute>
  );
}
