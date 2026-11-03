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

export type PasoProceso = PasoProcedimiento;

export interface TareaProcedimiento {
  id: number;
  nombre: string;
  descripcion?: string;
  fechaInicio?: string;
  fechaLimite?: string;
  estado?: string;
  responsableId?: number;
  responsable?: Usuario;
  pathEvidencias?: string[];
  fechaCompletado?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type TareaProceso = TareaProcedimiento;

export interface CronogramaProcedimiento {
  id?: number;
  titulo: string;
  descripcion?: string;
  tareas?: TareaProcedimiento[];
  createdAt?: string;
  updatedAt?: string;
}

export type CronogramaProceso = CronogramaProcedimiento;

export interface Procedimiento {
  unidadGestion?: {id:number;nombre?:string};
  id: number;
  codigo: string;
  nombre: string;
  version?: string;
  esPrincipal?: boolean;
  objetivo?: string;
  descripcion?: string;
  alcance?: string;
  pathFormatos?: string[];
  pathPdf?: string;
  area?: Area;
  responsable?: Usuario;
  pasos?: PasoProcedimiento[];
  tareas?: TareaProcedimiento[];
  cronogramas?: CronogramaProcedimiento[];
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type Proceso = Procedimiento;

export interface CreatePasoProcedimientoDto {
  orden: number;
  nombre: string;
  responsableId?: number;
  descripcion?: string;
}

export interface CreateTareaProcedimientoDto {
  nombre: string;
  descripcion?: string;
  fechaInicio?: string;
  fechaLimite?: string;
  estado?: string;
  responsableId?: number;
}

export interface CreateCronogramaProcedimientoDto {
  titulo: string;
  descripcion?: string;
  tareas?: CreateTareaProcedimientoDto[];
}

export interface CreateProcedimientoDto {
  codigo?: string;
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
  tareas?: CreateTareaProcedimientoDto[];
  cronogramas?: CreateCronogramaProcedimientoDto[];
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
  tareas?: CreateTareaProcedimientoDto[];
  cronogramas?: CreateCronogramaProcedimientoDto[];
}

export type UpdateProcesoDto = UpdateProcedimientoDto;
