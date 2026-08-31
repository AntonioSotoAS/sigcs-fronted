export interface Area {
  id: number;
  nombre: string;
  tipo: string;
  descripcion: string;
  responsable?: {
    id: number;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno: string;
    dni: string;
  };
  activo: boolean;
}

export interface CreateAreaDto {
  nombre: string;
  tipo: string;
  descripcion?: string;
  responsableId?: number;
  activo?: boolean;
}

export interface UpdateAreaDto {
  nombre?: string;
  tipo?: string;
  descripcion?: string;
  responsableId?: number;
  activo?: boolean;
}

