import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, loading, isAdmin, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <div className="spinner-ring" />
        <span>Verifying session…</span>
      </div>
    );
  }

  if (!isConfigured || !user) {
    return (
      <Navigate
        to={requireAdmin ? '/admin/login' : '/login'}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="container page-section">
        <div className="card empty-state" style={{ maxWidth: 560, margin: '40px auto' }}>
          <div className="empty-state-icon" style={{ background: '#FEF2F2', color: '#B91C1C' }}>
            <ShieldAlert size={28} />
          </div>
          <h2 className="empty-state-title">Administrator Access Required</h2>
          <p className="empty-state-desc">
            Your account does not hold a server-verified administrator claim. Only authorized
            municipal administrators can access this console or modify complaint records.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
