import { skipToken } from '@reduxjs/toolkit/query';
import { useAppSelector } from '@/store/hooks';
import { useEditorAccesoQuery, useEditorEstructuraQuery } from './editorApi';
import { leerGestionActiva, miembrosDeEstructura } from './editorLogic';

export function useEditorGestion() {
  const { token, user } = useAppSelector((state) => state.auth);
  const gestion = leerGestionActiva(localStorage.getItem('active_unidad_gestion'));
  const accesoQuery = useEditorAccesoQuery(token && gestion ? gestion.id : skipToken, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const acceso = accesoQuery.currentData;
  const cuentaCoincide = Boolean(acceso && user?.id === acceso.usuarioId && gestion?.id === acceso.unidadGestionId);
  const puede = (codigo: string) => Boolean(cuentaCoincide && !accesoQuery.isError && (acceso?.accesoGlobal || acceso?.permisos.includes(codigo)));
  const estructuraQuery = useEditorEstructuraQuery(gestion && puede('procedimientos.leer') ? gestion.id : skipToken, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const areas = (estructuraQuery.currentData ?? []).filter((area) => area.activo);
  return {
    gestion, puede, areas, miembros: miembrosDeEstructura(areas),
    cargando: Boolean(token && gestion && ((!acceso && !accesoQuery.isError) || (puede('procedimientos.leer') && !estructuraQuery.currentData && !estructuraQuery.isError))),
    error: accesoQuery.isError || (puede('procedimientos.leer') && estructuraQuery.isError),
    actualizar: () => { if (gestion && token) void accesoQuery.refetch(); if (gestion && puede('procedimientos.leer')) void estructuraQuery.refetch(); },
  };
}
