import type { Usuario } from '../../auth/types';

export type { Usuario };

export interface CreateUsuarioDto {
  dni: string;
  correoInstitucional: string;
  telefono: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  password?: string;
  rolId: number;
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
  activo?: boolean;
}
