import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, LoadingState } from '../common/UiComponents.jsx';

export function ProtectedStaffRoute({ children, anyPermission = null }) {
  const { isAuthenticated, isStaff, hasAnyPermission, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-page p-6">
        <div className="max-w-sm w-full">
          <LoadingState label="Verifying staff session & permissions..." />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !isStaff) {
    return <Navigate to="/staff/login" state={{ from: location }} replace />;
  }

  if (Array.isArray(anyPermission) && anyPermission.length > 0 && !hasAnyPermission(...anyPermission)) {
    return (
      <div className="rounded-2xl border border-error/30 bg-surface-raised p-10 text-center max-w-lg mx-auto my-12 space-y-4">
        <ShieldAlert className="w-10 h-10 text-error mx-auto" />
        <h1 className="text-3xl font-display font-semibold text-text">Access Restricted</h1>
        <p className="text-sm text-text-muted">
          You do not have permission to access this module. Contact the bakery administrator if you need access.
        </p>
        <Link to="/staff/dashboard" className="inline-block">
          <Button variant="secondary">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  return children;
}
