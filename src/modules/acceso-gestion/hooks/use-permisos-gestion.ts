import {accesoCoincide,accesoPermite} from '../permisoLogic';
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
  const actorId = useAppSelector((state) => state.auth.user?.id);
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
    accesoCoincide(currentData,actorId,gestionId) &&
    !isError;

  const tienePermiso = (codigo:string):boolean => listo && accesoPermite(currentData,actorId,gestionId,codigo);

  return {
    gestionId,
    listo,
    isFetching,
    isError,
    refetch,
    acceso: listo ? currentData : undefined,
    tienePermiso,
  };
}

