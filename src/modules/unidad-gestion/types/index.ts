import type { Area } from "@/modules/area/types";

export const TipoGestion = {
  ESTRATEGICO: 'ESTRATEGICO',
  OPERATIVO: 'OPERATIVO',
  APOYO: 'APOYO',
} as const;

export type TipoGestion = typeof TipoGestion[keyof typeof TipoGestion];

export interface UnidadGestionArea {
  id: number;
  tipo: TipoGestion;
  orden: number;
  activo: boolean;
  area: Area;
}

export interface UnidadGestion {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  alcance?: string;
  activo: boolean;
  areasAsignadas?: UnidadGestionArea[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateUnidadGestionDto {
  codigo: string;
  nombre: string;
  descripcion?: string;
  alcance?: string;
  activo?: boolean;
}

export interface UpdateUnidadGestionDto {
  codigo?: string;
  nombre?: string;
  descripcion?: string;
  alcance?: string;
  activo?: boolean;
}

export interface AsignarAreaDto {
  areaId: number;
  tipo: TipoGestion;
  orden?: number;
}

