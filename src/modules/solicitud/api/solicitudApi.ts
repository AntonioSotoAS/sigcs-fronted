import { baseApi } from '@/store/api/baseApi';
import type {
  Solicitud,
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
      any,
      {
        id: number;
        data: {
          nombre: string;
          archivoUrl: string;
          tipo?: string;
          descripcion?: string;
        };
      }
    >({
      query: ({ id, data }) => ({
        url: `/solicitudes/${id}/adjuntos`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Solicitud'],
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
  useIniciarAtencionMutation,
  useCompletarEtapaMutation,
  useDarConformidadMutation,
  useObservarSolicitudMutation,
  useSubirAdjuntoMutation,
  useFirmarAtencionMutation,
} = solicitudApi;
