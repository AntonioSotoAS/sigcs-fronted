import { Link, Navigate, Outlet } from 'react-router-dom';

import {
  usePermisosGestion,
} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

interface RequirePermisosProps {
  permisos: string[];
  alguno?: boolean;
}

export function RequirePermisos({
  permisos,
  alguno = false,
}: RequirePermisosProps) {
  const {
    gestionId,
    listo,
    isFetching,
    isError,
    refetch,
    tienePermiso,
  } = usePermisosGestion();

  if (gestionId === null) {
    return <Navigate to="/seleccionar-unidad" replace />;
  }

  if (isError) {
    return (
      <div className="space-y-3 p-6">
        <p>No se pudieron consultar tus permisos.</p>

        <button
          type="button"
          className="underline"
          onClick={() => void refetch()}
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!listo) {
    return <p className="p-6">Validando permisos…</p>;
  }

  const autorizado =
    permisos.length > 0 &&
    (alguno ? permisos.some(tienePermiso) : permisos.every(tienePermiso));

  if (!autorizado) {
    return (
      <div className="space-y-3 p-6">
        <p>No tienes permiso para acceder a esta pantalla.</p>

        <Link className="underline" to="/seleccionar-unidad">
          Volver a seleccionar gestión
        </Link>
      </div>
    );
  }

  return <Outlet />;
}

