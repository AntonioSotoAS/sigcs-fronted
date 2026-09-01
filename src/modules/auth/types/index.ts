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
  correoInstitucional: string;
  telefono: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  rol: Rol;
  area?: Area;
  activo: boolean;
}

export interface LoginRequest {
  correoInstitucional: string;
  password?: string;
}

export interface LoginResponse {
  access_token: string;
  usuario: Usuario;
}
