import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';

export function ProtectedRoute() {
  const { token } = useAppSelector((state) => state.auth);

  if (!token) {
    // Si no está autenticado, redirigir a la página de login
    return <Navigate to="/" replace />;
  }

  // Si está autenticado, renderizar las rutas protegidas
  return <Outlet />;
}

export function PublicRoute() {
  const { token } = useAppSelector((state) => state.auth);

  if (token) {
    // Al autenticarse, la primera pantalla SIEMPRE debe ser /seleccionar-unidad
    return <Navigate to="/seleccionar-unidad" replace />;
  }

  // Si no está autenticado, renderizar la página de login
  return <Outlet />;
}
