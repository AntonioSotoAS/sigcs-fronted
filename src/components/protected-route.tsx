import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { CambiarPasswordModal } from '@/components/cambiar-password-modal';

export function ProtectedRoute() {
  const { token, user } = useAppSelector((state) => state.auth);

  if (!token) {
    // Si no está autenticado, redirigir a la página de login
    return <Navigate to="/" replace />;
  }

  const debeCambiar = user?.debeCambiarPassword === true;

  // Si está autenticado, renderizar las rutas protegidas y mostrar el modal si debe cambiar contraseña
  return (
    <>
      <Outlet />
      {debeCambiar && <CambiarPasswordModal open={true} />}
    </>
  );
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
