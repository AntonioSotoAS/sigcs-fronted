import { skipToken } from '@reduxjs/toolkit/query';

import { useAppSelector } from '@/store/hooks';
import { useGetMisPermisosQuery } from '../api/accesoGestionApi';

function obtenerGestionId(): number | null {
  try {
    const raw = localStorage.getItem('active_unidad_gestion');

    if (!raw) return null;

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

export function usePermisosGestion() {
  const token = useAppSelector((state) => state.auth.token);
  const gestionId = obtenerGestionId();

  const {
    currentData,
    isFetching,
    isError,
    refetch,
  } = useGetMisPermisosQuery(
    token && gestionId !== null ? gestionId : skipToken,
    {
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
    },
  );

  const listo =
    Boolean(token) &&
    gestionId !== null &&
    Boolean(currentData) &&
    !isFetching &&
    !isError;

  const tienePermiso = (codigo: string): boolean =>
    listo &&
    (
      currentData?.accesoGlobal === true ||
      currentData?.permisos.includes(codigo) === true
    );

  return {
    gestionId,
    listo,
    isFetching,
    isError,
    refetch,
    tienePermiso,
  };
}

