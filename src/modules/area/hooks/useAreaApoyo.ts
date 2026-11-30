import { skipToken } from '@reduxjs/toolkit/query';
import { useAppSelector } from '@/store/hooks';
import { useGetAreasGestionQuery } from '@/modules/area/api/areaApi';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

/**
 * ¿El área del usuario es de apoyo (Informática, Logística, Gestión Humana…)?
 * Las áreas de apoyo reciben solicitudes; las demás hacen requerimientos.
 */
export function useAreaApoyo() {
  const areaId = useAppSelector((state) => state.auth.user?.area?.id);
  const { gestionId } = usePermisosGestion();
  const { currentData: areas, isFetching } = useGetAreasGestionQuery(gestionId ?? skipToken);
  const area = areas?.find((a) => a.id === areaId);
  return { esApoyo: area?.tipoGestion === 'APOYO', conocida: !!area, cargando: isFetching && !areas };
}
