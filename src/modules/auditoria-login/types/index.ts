export interface AuditoriaLogin {
  id: number;
  username: string;
  ip: string;
  userAgent: string;
  navegador: string;
  exitoso: boolean;
  motivoFallo?: string;
  usuario?: {
    id: number;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno: string;
    correoInstitucional: string;
    area?: {
      id: number;
      nombre: string;
    };
    rol?: {
      id: number;
      nombre: string;
    };
  };
  createdAt: string;
}

export interface AuditoriaLoginQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  exitoso?: boolean;
  fechaInicio?: string;
  fechaFin?: string;
}

export interface PaginatedAuditoriaLogin {
  items: AuditoriaLogin[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
