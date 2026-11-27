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

export interface AreaEstructura {
  id: number;
  nombre: string;
  tipo: string;
  descripcion: string;
  activo: boolean;
  responsable?: {
    id: number;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno: string;
    correoInstitucional?: string;
    dni: string;
    fotoUrl?: string;
  };
  trabajadores: {
    id: number;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno: string;
    correoInstitucional: string;
    dni: string;
    fotoUrl?: string;
    rol?: {
      id: number;
      nombre: string;
    };
  }[];
  procedimientos: {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string;
    version: string;
    pasos?: {
      id: number;
      orden: number;
      nombre: string;
      descripcion?: string;
    }[];
    tareas?: {
      id: number;
      nombre: string;
      estado: string;
    }[];
  }[];
}

export interface CreateAreaDto {
  nombre: string;
  tipo: string;
  descripcion?: string;
  responsableId?: number | null;
  activo?: boolean;
}

export interface UpdateAreaDto {
  nombre?: string;
  tipo?: string;
  descripcion?: string;
  responsableId?: number | null;
  activo?: boolean;
}
