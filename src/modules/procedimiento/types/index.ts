import type { Area } from "@/modules/area/types";
import type { Usuario } from "@/modules/auth/types";

export interface PasoProcedimiento {
  id?: number;
  orden: number;
  nombre: string;
  responsableId?: number;
  responsable?: Usuario;
  descripcion?: string;
}

// Alias for backward compatibility
export type PasoProceso = PasoProcedimiento;

export interface Procedimiento {
  id: number;
  codigo: string;
  nombre: string;
  version?: string;
  esPrincipal?: boolean;
  objetivo?: string;
  descripcion?: string;
  alcance?: string;
  pathFormatos?: string[];
  area?: Area;
  responsable?: Usuario;
  pasos?: PasoProcedimiento[];
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Alias for backward compatibility
export type Proceso = Procedimiento;

export interface CreatePasoProcedimientoDto {
  orden: number;
  nombre: string;
  responsableId?: number;
  descripcion?: string;
}

export interface CreateProcedimientoDto {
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
  pasos?: CreatePasoProcedimientoDto[];
}

export type CreateProcesoDto = CreateProcedimientoDto;

export interface UpdateProcedimientoDto {
  codigo?: string;
  nombre?: string;
  version?: string;
  esPrincipal?: boolean;
  objetivo?: string;
  descripcion?: string;
  alcance?: string;
  pathFormatos?: string[];
  areaId?: number;
  responsableId?: number;
  activo?: boolean;
  pasos?: CreatePasoProcedimientoDto[];
}

export type UpdateProcesoDto = UpdateProcedimientoDto;
