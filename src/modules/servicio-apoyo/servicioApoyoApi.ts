import { baseApi } from '@/store/api/baseApi';

/** Servicio que un trabajador puede pedir a un área de apoyo (formulario estándar). */
export interface ServicioApoyo {
  id: number;
  nombre: string;
  descripcion: string | null;
  codigoProcedimiento: string | null;
  orden: number;
  activo: boolean;
  area: { id: number; nombre: string };
  procedimientoSugerido: { id: number; codigo: string; nombre: string; version: string } | null;
}

export interface ServicioApoyoBody {
  unidadGestionId?: number;
  areaId?: number;
  nombre?: string;
  descripcion?: string | null;
  codigoProcedimiento?: string | null;
  orden?: number;
  activo?: boolean;
}

export interface PersonaCorta { id: number; username: string; nombres: string; apellidoPaterno?: string }

/** Procedimientos de un área con su personal responsable de atención. */
export interface AsignacionesArea {
  area: { id: number; nombre: string };
  personal: PersonaCorta[];
  procedimientos: { codigo: string; nombre: string; version: string; responsable: PersonaCorta | null }[];
}

/** Opción de un servicio (ej. Soporte → «Mi PC no prende»): área, procedimiento y formato. */
export interface OpcionServicio {
  id: number;
  nombre: string;
  orden: number;
  activo: boolean;
  servicio: { id: number; nombre: string; area: { id: number; nombre: string } };
  area: { id: number; nombre: string };
  areaPropia: boolean;
  codigoProcedimiento: string | null;
  procedimiento: { id: number; codigo: string; nombre: string; version: string } | null;
  codigoFormato: string | null;
  /** Llenado previo del formato (ej. la casilla del asunto ya marcada) */
  valoresFormato: Record<string, unknown> | null;
  formato: { id: number; codigo: string; revision: string; nombre: string; anexo: string | null; momento: string } | null;
}

export interface OpcionServicioBody {
  unidadGestionId?: number;
  servicioId?: number;
  nombre?: string;
  areaId?: number | null;
  codigoProcedimiento?: string | null;
  codigoFormato?: string | null;
  valoresFormato?: Record<string, unknown> | null;
  orden?: number;
  activo?: boolean;
}

export const servicioApoyoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getServiciosApoyo: builder.query<ServicioApoyo[], { unidadGestionId: number; areaId?: number; incluirInactivos?: boolean }>({
      query: (params) => ({ url: '/servicios-apoyo', params }),
      providesTags: ['ServicioApoyo'],
    }),
    crearServicioApoyo: builder.mutation<ServicioApoyo, ServicioApoyoBody>({
      query: (body) => ({ url: '/servicios-apoyo', method: 'POST', body }),
      invalidatesTags: ['ServicioApoyo'],
    }),
    actualizarServicioApoyo: builder.mutation<ServicioApoyo, { id: number; data: ServicioApoyoBody }>({
      query: ({ id, data }) => ({ url: `/servicios-apoyo/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: ['ServicioApoyo'],
    }),
    getOpcionesServicio: builder.query<OpcionServicio[], { unidadGestionId: number; servicioId?: number; incluirInactivos?: boolean }>({
      query: (params) => ({ url: '/opciones-servicio', params }),
      providesTags: ['OpcionServicio'],
    }),
    crearOpcionServicio: builder.mutation<OpcionServicio, OpcionServicioBody>({
      query: (body) => ({ url: '/opciones-servicio', method: 'POST', body }),
      invalidatesTags: ['OpcionServicio'],
    }),
    actualizarOpcionServicio: builder.mutation<OpcionServicio, { id: number; data: OpcionServicioBody }>({
      query: ({ id, data }) => ({ url: `/opciones-servicio/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: ['OpcionServicio'],
    }),
    getAsignacionesAtencion: builder.query<AsignacionesArea[], void>({
      query: () => '/asignaciones-atencion',
      providesTags: ['AsignacionAtencion'],
    }),
    asignarAtencion: builder.mutation<unknown, { areaId: number; codigo: string; usuarioId: number | null }>({
      query: (body) => ({ url: '/asignaciones-atencion', method: 'PUT', body }),
      invalidatesTags: ['AsignacionAtencion', 'Solicitud'],
    }),
  }),
});

export const {
  useGetAsignacionesAtencionQuery,
  useGetOpcionesServicioQuery,
  useCrearOpcionServicioMutation,
  useActualizarOpcionServicioMutation,
  useAsignarAtencionMutation,
  useGetServiciosApoyoQuery,
  useCrearServicioApoyoMutation,
  useActualizarServicioApoyoMutation,
} = servicioApoyoApi;
