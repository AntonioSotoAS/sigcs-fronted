import type { Area } from "@/modules/area/types";
import type { Usuario } from "@/modules/usuario/types";

export interface PasoProceso {
  id?: number;
  orden: number;
  nombre: string;
  responsableId?: number;
  responsable?: Usuario | string;
  descripcion?: string;
}

export interface Proceso {
  id: number;
  codigo: string;
  nombre: string;
  version: string;
  esPrincipal: boolean;
  objetivo?: string;
  descripcion?: string;
  alcance?: string;
  pathFormatos?: string[];
  activo: boolean;
  area: Area;
  responsable?: Usuario;
  pasos?: PasoProceso[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProcesoDto {
  codigo: string;
  nombre: string;
  version?: string;
  esPrincipal?: boolean;
  objetivo?: string;
  descripcion?: string;
  alcance?: string;
  pathFormatos?: string[];
  areaId: number;
  responsableId?: number;
  activo?: boolean;
  pasos?: PasoProceso[];
}

export interface UpdateProcesoDto extends Partial<CreateProcesoDto> { }
