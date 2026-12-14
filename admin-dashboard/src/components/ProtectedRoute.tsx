import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingState } from './StatusViews';

export function ProtectedRoute() {
  const { session, adminUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading-shell">
        <LoadingState message="Verifying administrator session..." />
      </div>
    );
  }

  if (!session || !adminUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
