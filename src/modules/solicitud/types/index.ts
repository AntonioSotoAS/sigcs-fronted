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
  ciclo: number;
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
  /** Lo define el jefe del área solicitante (al aprobar o al registrar). */
  procedimientoDestino: Procedimiento | null;
  /** Servicio del catálogo elegido en el formulario estándar. */
  servicio?: { id: number; nombre: string; codigoProcedimiento?: string | null } | null;
  /** Opciones del servicio que marcó el solicitante */
  opcionesServicio?: string[] | null;
  opcionServicio?: { id: number; nombre: string; codigoFormato?: string | null } | null;
  /** Jefe del área solicitante que aprueba antes de enviar al área destino. */
  jefeSolicitante?: Usuario | null;
  asunto: string;
  descripcion: string;
  prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
  estado:
  | 'PENDIENTE_APROBACION'
  | 'OBSERVADA_ORIGEN'
  | 'DEVUELTA'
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
  ciclo: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSolicitudDto {
  unidadGestionId: number;
  procesoOrigenId?: number;
  areaSolicitanteId: number;
  areaDestinoId: number;
  procedimientoDestinoId?: number;
  /** Formulario estándar (trabajadores): servicio del área destino. */
  servicioId?: number;
  /** Opción del servicio elegida (define procedimiento y formato) */
  opcionServicioId?: number;
  asunto: string;
  descripcion?: string;
  prioridad?: string;
  archivoUrl?: string;
  archivoNombre?: string;
  motivoFirma?: string;
  cargoFirmante?: string;
}

export interface DerivarSolicitudDto {
  ingenieroId: number;
  /** Procedimiento que se aplicará (obligatorio si la solicitud aún no tiene uno) */
  procedimientoDestinoId?: number;
  comentario?: string;
}

export interface IniciarAtencionDto {
  ciclo: number;
}

export interface CompletarEtapaDto {
  ciclo: number;
  etapaId: number;
  comentario?: string;
}

export interface ConformidadSolicitudDto {
  ciclo: number;
  comentario?: string;
}

export interface ObservarSolicitudDto {
  ciclo: number;
  etapaId: number;
  motivo: string;
}
