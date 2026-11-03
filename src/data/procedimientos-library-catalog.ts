import type { Procedimiento } from '@/modules/procedimiento/types';
import type { EstadoProcedimientoVisual } from '@/components/procedimientos/ProcedureBinderCard';

export interface ProcedimientoCatalogItem extends Procedimiento {
  estadoVisual: EstadoProcedimientoVisual;
  areaNombreCustom: string;
}

// El catálogo se obtiene del servidor por gestión; no se incluyen procedimientos ficticios.
export const procedimientosLibraryCatalog: ProcedimientoCatalogItem[] = [];
