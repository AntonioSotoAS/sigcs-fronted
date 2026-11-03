import type { Usuario } from '@/modules/usuario/types';
import type { Area } from '@/modules/area/types';
import type { UnidadGestion } from '@/modules/unidad-gestion/types';
import type { Procedimiento } from '@/modules/procedimiento/types';

export interface SolicitudEtapa {
  id: number;
  orden: number;
  nombre: string;
  descripcion?: string;
  tipoPaso: string;
  responsable?: Usuario | null;
  area?: Area | null;
  estado: string; // PENDIENTE, EN_PROCESO, COMPLETADO, OBSERVADO, OMITIDO
  fechaInicio?: string | null;
  fechaLimite?: string | null;
  fechaFinalizacion?: string | null;
  observacion?: string | null;
  adjuntos?: AdjuntoSolicitud[];
  createdAt: string;
  updatedAt: string;
}

export interface MovimientoSolicitud {
  id: number;
  tipoMovimiento: string; // CREACION, DERIVACION, INICIO_ATENCION, SUBIDA_EVIDENCIA, OBSERVACION, FINALIZACION_ATENCION, CONFORMIDAD, CIERRE, RECHAZO
  usuarioOrigen: Usuario;
  usuarioDestino?: Usuario | null;
  areaOrigen?: Area | null;
  areaDestino?: Area | null;
  comentario?: string | null;
  fecha: string;
}

export interface AdjuntoSolicitud {
  id: number;
  nombre: string;
  archivoUrl: string;
  mimeType?: string;
  tamano?: number;
  tipo: string; // SOLICITUD, INFORME_TECNICO, ACTA_ENTREGA, CARGO, CONFORMIDAD, EVIDENCIA, OTRO
  subidoPor: Usuario;
  descripcion?: string;
  createdAt: string;
  etapa?: SolicitudEtapa | null;
}

export interface Solicitud {
  id: number;
  codigo: string;
  unidadGestion: UnidadGestion;
  procesoOrigen?: Procedimiento | null;
  areaSolicitante: Area;
  solicitante: Usuario;
  areaDestino: Area;
  procedimientoDestino: Procedimiento;
  asunto: string;
  descripcion: string;
  prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
  estado:
    | 'REGISTRADA'
    | 'PENDIENTE_DERIVACION'
    | 'ASIGNADA'
    | 'EN_ATENCION'
    | 'EN_REVISION'
    | 'OBSERVADA'
    | 'CONFORME'
    | 'CERRADA'
    | 'RECHAZADA';
  etapas?: SolicitudEtapa[];
  pasoActual?: SolicitudEtapa | null;
  asignadoA?: Usuario | null;
  fechaSolicitud: string;
  fechaLimite?: string | null;
  fechaCierre?: string | null;
  // Metadatos de Firma Digital (Estilo Firma ONPE / PJ)
  firmaAtencionNombre?: string | null;
  firmaAtencionCargo?: string | null;
  firmaAtencionDni?: string | null;
  firmaAtencionFecha?: string | null;
  firmaAtencionMotivo?: string | null;
  firmaAtencionCodigo?: string | null;

  firmaConformidadNombre?: string | null;
  firmaConformidadCargo?: string | null;
  firmaConformidadDni?: string | null;
  firmaConformidadFecha?: string | null;
  firmaConformidadMotivo?: string | null;
  firmaConformidadCodigo?: string | null;
  movimientos?: MovimientoSolicitud[];
  adjuntos?: AdjuntoSolicitud[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateSolicitudDto {
  unidadGestionId: number;
  procesoOrigenId?: number;
  areaSolicitanteId: number;
  areaDestinoId: number;
  procedimientoDestinoId?: number;
  asunto: string;
  descripcion: string;
  prioridad?: string;
  archivoUrl?: string;
  archivoNombre?: string;
  motivoFirma?: string;
  cargoFirmante?: string;
}

export interface DerivarSolicitudDto {
  tecnicoId: number;
  comentario?: string;
  archivoUrl?: string;
  archivoNombre?: string;
}

export interface CompletarEtapaDto {
  comentario?: string;
  archivoUrl?: string;
  archivoNombre?: string;
  tipoArchivo?: string;
  firmarDigitalmente?: boolean;
  motivoFirma?: string;
  cargoFirmante?: string;
}

export interface ConformidadSolicitudDto {
  comentario?: string;
  archivoUrl?: string;
  archivoNombre?: string;
  motivoFirma?: string;
  cargoFirmante?: string;
}

export interface ObservarSolicitudDto {
  motivo: string;
}
