import type { Usuario as BaseUsuario } from '../../auth/types';

export interface Usuario extends Omit<BaseUsuario, 'rol'> {
  rol: {
    id: number;
    nombre: string;
  };
  area?: {
    id: number;
    nombre: string;
  };
}

export interface CreateUsuarioDto {
  dni: string;
  correoInstitucional: string;
  telefono: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  password?: string;
  rolId: number;
  areaId?: number | null;
  activo?: boolean;
}

export interface UpdateUsuarioDto {
  dni?: string;
  correoInstitucional?: string;
  telefono?: string;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  password?: string;
  rolId?: number;
  areaId?: number | null;
  activo?: boolean;
}

