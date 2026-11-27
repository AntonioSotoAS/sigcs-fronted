import { baseApi } from '@/store/api/baseApi';
import type {
  Solicitud,
  AdjuntoSolicitud,
  CreateSolicitudDto,
  DerivarSolicitudDto,
  IniciarAtencionDto,
  CompletarEtapaDto,
  ConformidadSolicitudDto,
  ObservarSolicitudDto,
} from '../types';

export interface CandidatoDerivacion {
  id: number;
  username: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  /** Personal responsable del procedimiento: se preselecciona al derivar. */
  sugerido?: boolean;
}

/** Solicitud atendida con un procedimiento (registro de ejecución). */
export interface RegistroSolicitudProcedimiento {
  id: number
  codigo: string
  asunto: string
  estado: string
  prioridad: string
  fechaSolicitud: string
  fechaCierre: string | null
  areaSolicitante: string | null
  solicitante: string | null
  servicio: string | null
  version: string | null
  ingeniero: string | null
  inicioAtencion: string | null
  finAtencion: string | null
  anexos: { total: number; firmados: number }
}

export const solicitudApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMisSolicitudes: builder.query<Solicitud[], number>({
      query: (unidadGestionId) => ({
        url: '/solicitudes/mis-solicitudes',
        params: { unidadGestionId },
      }),
      providesTags: ['Solicitud'],
    }),

    getMisPendientes: builder.query<Solicitud[], number>({
      query: (unidadGestionId) => ({
        url: '/solicitudes/mis-pendientes',
        params: { unidadGestionId },
      }),
      providesTags: ['Solicitud'],
    }),

    getBandejaArea: builder.query<
      Solicitud[],
      { areaId: number; unidadGestionId: number }
    >({
      query: ({ areaId, unidadGestionId }) => ({
        url: `/solicitudes/bandeja-area/${areaId}`,
        params: { unidadGestionId },
      }),
      providesTags: ['Solicitud'],
    }),

    getSolicitudes: builder.query<Solicitud[], number>({
      query: (unidadGestionId) => ({
        url: '/solicitudes',
        params: { unidadGestionId },
      }),
      providesTags: ['Solicitud'],
    }),

    getSolicitud: builder.query<Solicitud, number>({
      query: (id) => `/solicitudes/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Solicitud', id }],
    }),
    getCandidatosDerivacion: builder.query<
      CandidatoDerivacion[],
      number
    >({
      query: (solicitudId) =>
        `/solicitudes/${solicitudId}/candidatos-derivacion`,

      providesTags: ['Solicitud'],
    }),
    createSolicitud: builder.mutation<Solicitud, CreateSolicitudDto>({
      query: (body) => ({
        url: '/solicitudes',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    getSolicitudesProcedimiento: builder.query<RegistroSolicitudProcedimiento[], { procedimientoId: number; estado: 'CERRADAS' | 'TODAS' }>({
      query: ({ procedimientoId, estado }) => ({ url: `/solicitudes/procedimiento/${procedimientoId}`, params: { estado } }),
      providesTags: ['Solicitud'],
    }),
    definirProcedimientoOrigen: builder.mutation<Solicitud, { id: number; procedimientoDestinoId: number }>({
      query: ({ id, procedimientoDestinoId }) => ({ url: `/solicitudes/${id}/procedimiento-origen`, method: 'PATCH', body: { procedimientoDestinoId } }),
      invalidatesTags: ['Solicitud', 'FormatoDigital'],
    }),
    aprobarOrigen: builder.mutation<Solicitud, { id: number; comentario?: string }>({
      query: ({ id, comentario }) => ({ url: `/solicitudes/${id}/aprobar-origen`, method: 'PATCH', body: { comentario } }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    observarOrigen: builder.mutation<Solicitud, { id: number; motivo: string }>({
      query: ({ id, motivo }) => ({ url: `/solicitudes/${id}/observar-origen`, method: 'PATCH', body: { motivo } }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    reenviarSolicitud: builder.mutation<Solicitud, { id: number; asunto: string; descripcion?: string; servicioId?: number; comentario?: string }>({
      query: ({ id, ...body }) => ({ url: `/solicitudes/${id}/reenviar`, method: 'PATCH', body }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    rechazarSolicitud: builder.mutation<Solicitud, { id: number; motivo: string }>({
      query: ({ id, motivo }) => ({ url: `/solicitudes/${id}/rechazar`, method: 'PATCH', body: { motivo } }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    devolverSolicitud: builder.mutation<Solicitud, { id: number; motivo: string }>({
      query: ({ id, motivo }) => ({ url: `/solicitudes/${id}/devolver`, method: 'PATCH', body: { motivo } }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    derivarSolicitud: builder.mutation<
      Solicitud,
      { id: number; data: DerivarSolicitudDto }
    >({
      query: ({ id, data }) => ({
        url: `/solicitudes/${id}/derivar`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    iniciarAtencion: builder.mutation<
      Solicitud,
      { id: number; data: IniciarAtencionDto }
    >({
      query: ({ id, data }) => ({
        url: `/solicitudes/${id}/iniciar-atencion`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    completarEtapa: builder.mutation<
      Solicitud,
      { id: number; data: CompletarEtapaDto }
    >({
      query: ({ id, data }) => ({
        url: `/solicitudes/${id}/completar-etapa`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    darConformidad: builder.mutation<
      Solicitud,
      { id: number; data: ConformidadSolicitudDto }
    >({
      query: ({ id, data }) => ({
        url: `/solicitudes/${id}/conformidad`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    observarSolicitud: builder.mutation<
      Solicitud,
      { id: number; data: ObservarSolicitudDto }
    >({
      query: ({ id, data }) => ({
        url: `/solicitudes/${id}/observar`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
    subirAdjunto: builder.mutation<
      AdjuntoSolicitud,
      {
        id: number;
        file: File;
        etapaId: number;
        ciclo: number;
        descripcion?: string;
      }
    >({
      query: ({ id, file, etapaId, ciclo, descripcion }) => {
        const body = new FormData();

        body.append('file', file);
        body.append('etapaId', String(etapaId));
        body.append('ciclo', String(ciclo));

        if (descripcion) {
          body.append('descripcion', descripcion);
        }

        return {
          url: `/solicitudes/${id}/adjuntos`,
          method: 'POST',
          body,
        };
      },
      invalidatesTags: ['Solicitud'],
    }),
    descargarAdjunto: builder.mutation<
      { url: string },
      { solicitudId: number; adjuntoId: number }
    >({
      async queryFn(
        { solicitudId, adjuntoId },
        _api,
        _extraOptions,
        fetchWithBQ,
      ) {
        const resultado = await fetchWithBQ({
          url:
            `/solicitudes/${solicitudId}` +
            `/adjuntos/${adjuntoId}/descargar`,
          responseHandler: (response) =>
            response.ok ? response.blob() : response.text(),
        });

        if (resultado.error) {
          return { error: resultado.error };
        }

        if (!(resultado.data instanceof Blob)) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: 'La respuesta no contiene un archivo.',
            },
          };
        }

        return {
          data: {
            url: URL.createObjectURL(resultado.data),
          },
        };
      },
    }),
    firmarAtencion: builder.mutation<
      Solicitud,
      { id: number; data?: { motivoFirma?: string; cargoFirmante?: string } }
    >({
      query: ({ id, data = {} }) => ({
        url: `/solicitudes/${id}/firmar-atencion`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Solicitud', 'Notificacion'],
    }),
  }),
});

export const {
  useGetMisSolicitudesQuery,
  useGetMisPendientesQuery,
  useGetBandejaAreaQuery,
  useGetSolicitudesQuery,
  useGetSolicitudQuery,
  useGetCandidatosDerivacionQuery,
  useCreateSolicitudMutation,
  useDerivarSolicitudMutation,
  useDefinirProcedimientoOrigenMutation,
  useGetSolicitudesProcedimientoQuery,
  useAprobarOrigenMutation,
  useObservarOrigenMutation,
  useReenviarSolicitudMutation,
  useRechazarSolicitudMutation,
  useDevolverSolicitudMutation,
  useIniciarAtencionMutation,
  useCompletarEtapaMutation,
  useDarConformidadMutation,
  useObservarSolicitudMutation,
  useSubirAdjuntoMutation,
  useDescargarAdjuntoMutation,
  useFirmarAtencionMutation,
} = solicitudApi;
