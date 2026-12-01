export interface Rol {
  id: number;
  nombre: string;
  descripcion?: string;
}

export interface Area {
  id: number;
  nombre: string;
}

export interface Usuario {
  id: number;
  dni: string;
  username: string;
  correoInstitucional: string;
  telefono: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fotoUrl?: string;
  /** Datos laborales (se usan para autocompletar los formatos) */
  escalafon?: string | null;
  dependencia?: string | null;
  cargo?: string | null;
  rol: Rol;
  area?: Area;
  activo: boolean;
  debeCambiarPassword?: boolean;
}

export interface LoginRequest {
  username: string;
  password?: string;
}

export interface LoginResponse {
  access_token: string;
  usuario: Usuario;
}
