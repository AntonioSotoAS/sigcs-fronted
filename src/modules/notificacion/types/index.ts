export interface Notificacion {
  id: number;
  titulo: string;
  mensaje: string;
  tipo: string;
  leida: boolean;
  solicitud?: {
    id: number;
    codigo: string;
    asunto: string;
  } | null;
  createdAt: string;
}

