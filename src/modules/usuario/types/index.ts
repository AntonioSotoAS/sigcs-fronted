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
  username?: string;
  correoInstitucional: string;
  telefono: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fotoUrl?: string;
  escalafon?: string;
  dependencia?: string;
  cargo?: string;
  password?: string;
  rolId: number;
  areaId?: number | null;
  activo?: boolean;
}

export interface UpdateUsuarioDto {
  dni?: string;
  username?: string;
  correoInstitucional?: string;
  telefono?: string;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  fotoUrl?: string;
  escalafon?: string;
  dependencia?: string;
  cargo?: string;
  password?: string;
  rolId?: number;
  areaId?: number | null;
  activo?: boolean;
}

export interface ResultadoImportacionUsuarios {
  totalFilas: number;
  creados: number;
  errores: { fila: number; dni?: string; motivo: string }[];
  usuariosCreados: { fila: number; dni: string; username: string; nombre: string }[];
}

export interface FiltrosUsuarios {
  q?: string;
  /** 0 = sin área */
  areaId?: number;
  rolId?: number;
  activo?: boolean;
}
