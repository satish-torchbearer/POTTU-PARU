import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

/**
 * ProtectedRoute — blocks unauthorized access and redirects wrong roles
 * to their correct panel instead of showing "Access Denied".
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const userRole = user?.role || localStorage.getItem('userRole') || 'customer';

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // Instead of showing "Access Denied", redirect to their correct panel
    const redirectPath = getRoleHomePath(userRole);
    return <Navigate to={redirectPath} replace />;
  }

  return children;
};

/**
 * Returns the home path for a given role.
 */
function getRoleHomePath(role) {
  switch (role) {
    case 'admin': return '/admin/dashboard';
    case 'restaurant': return '/restaurant/dashboard';
    case 'agent': return '/agent/dashboard';
    case 'customer':
    default: return '/';
  }
}

export default ProtectedRoute;
