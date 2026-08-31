export interface TipoDocumento {
  id: number;
  nombre: string;
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTipoDocumentoDto {
  nombre: string;
  activo?: boolean;
}

export interface UpdateTipoDocumentoDto extends Partial<CreateTipoDocumentoDto> {}
