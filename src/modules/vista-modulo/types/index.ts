export interface VistaModulo {
  id: number;
  nombre: string;
  url: string;
  icono: string;
  seccion: string;
  orden: number;
  descripcion?: string;
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateVistaModuloDto {
  nombre: string;
  url: string;
  icono?: string;
  seccion?: string;
  orden?: number;
  descripcion?: string;
  activo?: boolean;
}

export interface UpdateVistaModuloDto extends Partial<CreateVistaModuloDto> {}

export interface AssignVistasDto {
  vistaIds: number[];
}

