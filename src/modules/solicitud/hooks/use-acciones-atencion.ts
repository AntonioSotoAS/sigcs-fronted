import { useAppSelector } from '@/store/hooks';

import {
  usePermisosGestion,
} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

import type { Solicitud } from '../types';

export function useAccionesAtencion() {
  const usuarioId = useAppSelector(
    (state) => state.auth.user?.id,
  );

  const { gestionId, tienePermiso } = usePermisosGestion();

  const esAsignado = (
    solicitud: Solicitud | null | undefined,
  ) =>
    Boolean(usuarioId) &&
    solicitud?.unidadGestion.id === gestionId &&
    solicitud?.asignadoA?.id === usuarioId;

  const puedeIniciar = (
    solicitud: Solicitud | null | undefined,
  ): boolean =>
    esAsignado(solicitud) &&
    tienePermiso('solicitudes.iniciar_atencion') &&
    solicitud?.estado === 'ASIGNADA' &&
    solicitud.pasoActual?.tipoPaso === 'EJECUCION' &&
    solicitud.pasoActual.estado === 'PENDIENTE' &&
    solicitud.pasoActual.responsable?.id === usuarioId;

  const puedeCompletar = (
    solicitud: Solicitud | null | undefined,
  ): boolean =>
    esAsignado(solicitud) &&
    tienePermiso('solicitudes.completar_etapa') &&
    solicitud?.estado === 'EN_ATENCION' &&
    solicitud.pasoActual?.estado === 'EN_PROCESO' &&
    ['EJECUCION', 'EVIDENCIA'].includes(
      solicitud.pasoActual.tipoPaso,
    ) &&
    (
      !solicitud.pasoActual.responsable ||
      solicitud.pasoActual.responsable.id === usuarioId
    );

  return { puedeIniciar, puedeCompletar };
}

