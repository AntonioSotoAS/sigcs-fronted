export interface Rol {
  id: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRolDto {
  nombre: string;
  descripcion?: string;
  activo?: boolean;
}

export interface UpdateRolDto extends Partial<CreateRolDto> {}

