import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';

export function ProtectedRoute() {
  const { token } = useAppSelector((state) => state.auth);

  if (!token) {
    // If not authenticated, redirect to the login page
    return <Navigate to="/" replace />;
  }

  // If authenticated, render the child routes
  return <Outlet />;
}

export function PublicRoute() {
  const { token } = useAppSelector((state) => state.auth);

  if (token) {
    // If authenticated, redirect to the dashboard
    return <Navigate to="/dashboard" replace />;
  }

  // If not authenticated, render the login page
  return <Outlet />;
}
