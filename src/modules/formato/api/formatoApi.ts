import { baseApi } from "@/store/api/baseApi"
import type { MomentoFormato } from "@/formatos/tipos"

export interface FormatoAsociado {
  id: number
  codigo: string
  revision: string
  nombre: string
  anexo?: string | null
  momento: MomentoFormato
  obligatorio: boolean
  orden: number
  activo: boolean
}

export interface RegistroFormato {
  id: number
  codigo: string
  revision: string
  datos: Record<string, unknown>
  estado: "BORRADOR" | "ENVIADO"
  enviadoAt?: string | null
  createdAt: string
  updatedAt: string
  solicitudId: number | null
  procedimientoFormato: Pick<FormatoAsociado, "id" | "codigo" | "revision" | "nombre" | "anexo" | "momento"> | null
  creadoPor: { id: number; nombres: string; apellidoPaterno?: string } | null
}

export interface AsociarFormatoBody {
  codigo: string
  revision: string
  nombre: string
  anexo?: string
  momento: MomentoFormato
  obligatorio?: boolean
  orden?: number
}

export const formatoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFormatosProcedimiento: builder.query<FormatoAsociado[], { procedimientoId: number; momento?: MomentoFormato }>({
      query: ({ procedimientoId, momento }) => ({
        url: `/procedimiento/${procedimientoId}/formatos-digitales`,
        params: momento ? { momento } : undefined,
      }),
      providesTags: (_r, _e, { procedimientoId }) => [{ type: "FormatoDigital", id: `PROC-${procedimientoId}` }],
    }),
    asociarFormato: builder.mutation<FormatoAsociado, { procedimientoId: number; data: AsociarFormatoBody }>({
      query: ({ procedimientoId, data }) => ({ url: `/procedimiento/${procedimientoId}/formatos-digitales`, method: "POST", body: data }),
      invalidatesTags: (_r, _e, { procedimientoId }) => [{ type: "FormatoDigital", id: `PROC-${procedimientoId}` }],
    }),
    actualizarAsociacion: builder.mutation<FormatoAsociado, { id: number; procedimientoId: number; data: Partial<AsociarFormatoBody> }>({
      query: ({ id, data }) => ({ url: `/formatos-digitales/asociaciones/${id}`, method: "PATCH", body: data }),
      invalidatesTags: (_r, _e, { procedimientoId }) => [{ type: "FormatoDigital", id: `PROC-${procedimientoId}` }],
    }),
    quitarAsociacion: builder.mutation<void, { id: number; procedimientoId: number }>({
      query: ({ id }) => ({ url: `/formatos-digitales/asociaciones/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { procedimientoId }) => [{ type: "FormatoDigital", id: `PROC-${procedimientoId}` }],
    }),
    getRegistrosSolicitud: builder.query<RegistroFormato[], number>({
      query: (solicitudId) => `/solicitudes/${solicitudId}/formatos-digitales`,
      providesTags: (_r, _e, id) => [{ type: "FormatoDigital", id: `SOL-${id}` }],
    }),
    getRegistrosProcedimiento: builder.query<RegistroFormato[], { procedimientoId: number; codigo?: string; desde?: string; hasta?: string; estado?: string }>({
      query: ({ procedimientoId, ...params }) => ({ url: `/procedimiento/${procedimientoId}/formatos-digitales/registros`, params }),
      providesTags: [{ type: "FormatoDigital", id: "REGISTROS" }],
    }),
    crearRegistro: builder.mutation<RegistroFormato, { procedimientoFormatoId: number; solicitudId?: number; datos: unknown; enviar?: boolean }>({
      query: (body) => ({ url: "/formatos-digitales/registros", method: "POST", body }),
      invalidatesTags: (_r, _e, { solicitudId }) => [
        { type: "FormatoDigital", id: "REGISTROS" },
        ...(solicitudId ? [{ type: "FormatoDigital" as const, id: `SOL-${solicitudId}` }] : []),
      ],
    }),
    actualizarRegistro: builder.mutation<RegistroFormato, { id: number; solicitudId?: number | null; datos: unknown; enviar?: boolean }>({
      query: ({ id, datos, enviar }) => ({ url: `/formatos-digitales/registros/${id}`, method: "PATCH", body: { datos, enviar } }),
      invalidatesTags: (_r, _e, { solicitudId }) => [
        { type: "FormatoDigital", id: "REGISTROS" },
        ...(solicitudId ? [{ type: "FormatoDigital" as const, id: `SOL-${solicitudId}` }] : []),
      ],
    }),
  }),
})

export const {
  useGetFormatosProcedimientoQuery,
  useAsociarFormatoMutation,
  useActualizarAsociacionMutation,
  useQuitarAsociacionMutation,
  useGetRegistrosSolicitudQuery,
  useGetRegistrosProcedimientoQuery,
  useLazyGetRegistrosProcedimientoQuery,
  useCrearRegistroMutation,
  useActualizarRegistroMutation,
} = formatoApi
