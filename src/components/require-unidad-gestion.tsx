import { Navigate, Outlet } from 'react-router-dom';

import { useAppSelector } from '@/store/hooks';
import { useGetMisUnidadesGestionQuery } from '@/modules/unidad-gestion/api/unidadGestionApi';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';

function obtenerGestionId(): number | null {
  try {
    const raw = localStorage.getItem('active_unidad_gestion');

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('id' in parsed)
    ) {
      return null;
    }

    const id = parsed.id;

    return typeof id === 'number' &&
      Number.isSafeInteger(id) &&
      id > 0
      ? id
      : null;
  } catch {
    return null;
  }
}

export function RequireUnidadGestion() {
  const { user, token } = useAppSelector(
    (state) => state.auth,
  );

  const gestionId = obtenerGestionId();

  const consolaGlobal =
    esSuperadmin(user) && gestionId === null;

  const {
    currentData: unidades,
    isFetching,
    isError,
    refetch,
  } = useGetMisUnidadesGestionQuery(undefined, {
    skip: !token || consolaGlobal || gestionId === null,
    refetchOnMountOrArgChange: true,
  });

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (consolaGlobal) {
    return <Outlet />;
  }

  if (gestionId === null) {
    return <Navigate to="/seleccionar-unidad" replace />;
  }

  if (isFetching && !unidades) {
    return <p className="p-6">Validando acceso a la gestión…</p>;
  }

  if (isError) {
    return (
      <div className="space-y-3 p-6">
        <p>No se pudo validar el acceso a la gestión.</p>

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

  if (!unidades) {
    return <p className="p-6">Validando acceso a la gestión…</p>;
  }

  const autorizada = unidades.some(
    (unidad) =>
      unidad.id === gestionId &&
      unidad.activo,
  );

  if (!autorizada) {
    return <Navigate to="/seleccionar-unidad" replace />;
  }

  return <Outlet />;
}
