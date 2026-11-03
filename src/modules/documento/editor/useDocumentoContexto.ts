import { skipToken } from '@reduxjs/toolkit/query';
import { useAppSelector } from '@/store/hooks';
import { gestionDocumentoActiva } from './documentoLogic';
import { useDocEditorAccesoQuery, useDocEditorAreasQuery } from './documentoEditorApi';
export function useDocumentoContexto(conAreas = false) {
    const { user, token } = useAppSelector((state) => state.auth);
    const gestion = gestionDocumentoActiva(localStorage.getItem('active_unidad_gestion'));
    const permisoQuery = useDocEditorAccesoQuery(gestion && token ? gestion.id : skipToken, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
    const acceso = permisoQuery.currentData;
    const coincide = Boolean(acceso && acceso.usuarioId === user?.id && acceso.unidadGestionId === gestion?.id && !permisoQuery.isError);
    const puede = (codigo: string) => Boolean(coincide && (acceso?.accesoGlobal || acceso?.permisos.includes(codigo)));
    const consultarAreas = conAreas && (puede('documentos.crear') || puede('documentos.editar'));
    const areasQuery = useDocEditorAreasQuery(gestion && consultarAreas ? gestion.id : skipToken, { refetchOnMountOrArgChange: true });
    return {
        gestion, puede, areas: (areasQuery.currentData ?? []).filter((area) => area.activo),
        cargando: Boolean(gestion && token && ((!acceso && !permisoQuery.isError) || (consultarAreas && !areasQuery.currentData && !areasQuery.isError))),
        error: permisoQuery.isError || (consultarAreas && areasQuery.isError),
        actualizar: () => { if (gestion && token)
            void permisoQuery.refetch(); if (gestion && consultarAreas)
            void areasQuery.refetch(); },
    };
}
