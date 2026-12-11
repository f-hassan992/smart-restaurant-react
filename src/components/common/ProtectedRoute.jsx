// Admin pages: only a user whose role (from the backend) is 'admin' can open them.
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

function ProtectedRoute() {
  const { role, loading } = useAuth();

  // Wait while the saved token is checked, so a refresh does not log the admin out.
  if (loading) {
    return <p className="menu-empty">Loading...</p>;
  }

  return role === 'admin'
    ? <Outlet />
    : <Navigate to="/login" replace />;
}

export default ProtectedRoute;