import { baseApi } from "@/store/api/baseApi"
import type { FirmaRequerida, MomentoFormato, RolFirma } from "@/formatos/tipos"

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
  estado: "BORRADOR" | "ENVIADO" | "FIRMADO"
  enviadoAt?: string | null
  tienePdf?: boolean
  pdfSha256?: string | null
  firmasRequeridas?: FirmaRequerida[]
  firmas?: FirmaHecha[]
  createdAt: string
  updatedAt: string
  solicitudId: number | null
  procedimientoFormato: Pick<FormatoAsociado, "id" | "codigo" | "revision" | "nombre" | "anexo" | "momento"> | null
  creadoPor: { id: number; nombres: string; apellidoPaterno?: string } | null
}

export interface FirmaHecha {
  orden: number
  rol: RolFirma
  etiqueta: string
  usuarioId: number
  usuarioNombre: string
  firmante: string | null
  fecha: string
  sha256: string
}

export interface SesionFirma {
  sesionId: string
  token: string
  expiraAt: string
  rol: RolFirma
  etiqueta: string
  tipoDocumento: "html" | "pdf"
  nombreArchivo: string
  documentoPath: string
  subidaPath: string
}

export interface EstadoSesionFirma {
  id: string
  estado: "PENDIENTE" | "COMPLETADA" | "CANCELADA" | "ERROR" | "EXPIRADA"
  error: string | null
  registroId: number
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


/** PDF escaneado de formatos llenados a mano (antes del sistema). */
export type EstadoVisado = "PENDIENTE" | "VISADO" | "OBSERVADO"

export interface FormatoHistorico {
  id: number
  tipo?: "FORMATO" | "INDICADOR"
  titulo: string
  fechaDocumento: string
  fechaHasta: string | null
  anexos: { procedimientoFormatoId: number | null; codigo: string; revision: string; nombre: string; anexo: string | null }[]
  observacion: string | null
  nombreArchivo: string
  tamano: number
  sha256: string
  createdAt: string
  procedimiento: { id: number; codigo: string; nombre?: string; version: string; area?: { id: number; nombre: string } | null } | null
  subidoPor: { id: number; nombres: string; apellidoPaterno: string } | null
  /** Indicadores: visado del Coordinador del SGC */
  estadoVisado?: EstadoVisado | null
  visadoPor?: { id: number; nombre: string } | null
  visadoAt?: string | null
  observacionVisado?: string | null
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
    crearRegistro: builder.mutation<RegistroFormato, { procedimientoFormatoId: number; solicitudId?: number; datos: unknown; enviar?: boolean; firmasRequeridas?: { rol: string; etiqueta: string }[] }>({
      query: (body) => ({ url: "/formatos-digitales/registros", method: "POST", body }),
      invalidatesTags: (_r, _e, { solicitudId }) => [
        { type: "FormatoDigital", id: "REGISTROS" },
        ...(solicitudId ? [{ type: "FormatoDigital" as const, id: `SOL-${solicitudId}` }] : []),
      ],
    }),
    actualizarRegistro: builder.mutation<RegistroFormato, { id: number; solicitudId?: number | null; datos: unknown; enviar?: boolean; firmasRequeridas?: { rol: string; etiqueta: string }[] }>({
      query: ({ id, datos, enviar, firmasRequeridas }) => ({ url: `/formatos-digitales/registros/${id}`, method: "PATCH", body: { datos, enviar, firmasRequeridas } }),
      invalidatesTags: (_r, _e, { solicitudId }) => [
        { type: "FormatoDigital", id: "REGISTROS" },
        ...(solicitudId ? [{ type: "FormatoDigital" as const, id: `SOL-${solicitudId}` }] : []),
      ],
    }),
    getHistoricos: builder.query<FormatoHistorico[], number>({
      query: (procedimientoId) => `/procedimiento/${procedimientoId}/formatos-historicos`,
      providesTags: [{ type: "FormatoDigital", id: "HISTORICOS" }],
    }),
    getPermisosHistorico: builder.query<{ puedeSubir: boolean; puedeRetirar: boolean }, number>({
      query: (procedimientoId) => `/procedimiento/${procedimientoId}/formatos-historicos/permisos`,
    }),
    subirHistorico: builder.mutation<FormatoHistorico, { procedimientoId: number; data: FormData }>({
      query: ({ procedimientoId, data }) => ({ url: `/procedimiento/${procedimientoId}/formatos-historicos`, method: "POST", body: data }),
      invalidatesTags: [{ type: "FormatoDigital", id: "HISTORICOS" }],
    }),
    retirarHistorico: builder.mutation<void, number>({
      query: (id) => ({ url: `/formatos-historicos/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "FormatoDigital", id: "HISTORICOS" }, { type: "FormatoDigital", id: "INDICADORES" }, { type: "FormatoDigital", id: "MIS_INDICADORES" }, { type: "FormatoDigital", id: "VISADO" }],
    }),
    // ---- «Mis indicadores» (jefes de área y quien los sube)
    getPermisoMisIndicadores: builder.query<{ puede: boolean; procedimientos: { id: number; codigo: string; nombre: string; area?: { id: number; nombre: string } | null }[] }, number>({
      query: (gestionId) => ({ url: "/indicadores/mios/permiso", params: { gestionId } }),
    }),
    getMisIndicadores: builder.query<FormatoHistorico[], number>({
      query: (gestionId) => ({ url: "/indicadores/mios", params: { gestionId } }),
      providesTags: [{ type: "FormatoDigital", id: "MIS_INDICADORES" }],
    }),
    reemplazarArchivoIndicador: builder.mutation<FormatoHistorico, { id: number; file: File }>({
      query: ({ id, file }) => {
        const body = new FormData()
        body.append("file", file)
        return { url: `/formatos-historicos/${id}/archivo`, method: "POST", body }
      },
      invalidatesTags: [{ type: "FormatoDigital", id: "MIS_INDICADORES" }, { type: "FormatoDigital", id: "VISADO" }],
    }),
    // ---- Visado de indicadores (Coordinador del SGC)
    getPermisoVisado: builder.query<{ puedeVisar: boolean }, number>({
      query: (gestionId) => ({ url: "/indicadores/visado/permiso", params: { gestionId } }),
    }),
    getBandejaVisado: builder.query<FormatoHistorico[], { gestionId: number; estado: EstadoVisado | "TODOS" }>({
      query: ({ gestionId, estado }) => ({ url: "/indicadores/visado", params: { gestionId, estado } }),
      providesTags: [{ type: "FormatoDigital", id: "VISADO" }],
    }),
    /** Visa y sella. pagina: 1 = primera; x, y: esquina superior izquierda del sello como fracción (0–1) de la página. */
    visarIndicador: builder.mutation<FormatoHistorico, { id: number; pagina?: number; x?: number; y?: number }>({
      query: ({ id, ...posicion }) => ({ url: `/formatos-historicos/${id}/visar`, method: "POST", body: posicion }),
      invalidatesTags: [{ type: "FormatoDigital", id: "VISADO" }, { type: "FormatoDigital", id: "INDICADORES" }, { type: "FormatoDigital", id: "MIS_INDICADORES" }],
    }),
    observarIndicador: builder.mutation<FormatoHistorico, { id: number; observacion: string }>({
      query: ({ id, observacion }) => ({ url: `/formatos-historicos/${id}/observar`, method: "POST", body: { observacion } }),
      invalidatesTags: [{ type: "FormatoDigital", id: "VISADO" }, { type: "FormatoDigital", id: "INDICADORES" }, { type: "FormatoDigital", id: "MIS_INDICADORES" }],
    }),
    /** Corrige periodo y anexos de un PDF subido (indicador o histórico). */
    actualizarHistorico: builder.mutation<FormatoHistorico, { id: number; data: { titulo?: string; fechaDocumento?: string; fechaHasta?: string | null; formatoIds?: string; especial?: string } }>({
      query: ({ id, data }) => ({ url: `/formatos-historicos/${id}`, method: "PATCH", body: data }),
      invalidatesTags: [{ type: "FormatoDigital", id: "HISTORICOS" }, { type: "FormatoDigital", id: "INDICADORES" }, { type: "FormatoDigital", id: "MIS_INDICADORES" }, { type: "FormatoDigital", id: "VISADO" }],
    }),
    /** PDF de indicadores del procedimiento (todas sus versiones). */
    getIndicadores: builder.query<FormatoHistorico[], number>({
      query: (procedimientoId) => ({ url: `/procedimiento/${procedimientoId}/formatos-historicos`, params: { tipo: "INDICADOR" } }),
      // Solo indicadores: nunca se mezclan con los formatos históricos
      transformResponse: (r: FormatoHistorico[]) => r.filter((h) => h.tipo === "INDICADOR" && h.estadoVisado === "VISADO"),
      providesTags: [{ type: "FormatoDigital", id: "INDICADORES" }],
    }),
    subirIndicador: builder.mutation<FormatoHistorico, { procedimientoId: number; data: FormData }>({
      query: ({ procedimientoId, data }) => {
        data.set("tipo", "INDICADOR")
        return { url: `/procedimiento/${procedimientoId}/formatos-historicos`, method: "POST", body: data }
      },
      invalidatesTags: [{ type: "FormatoDigital", id: "INDICADORES" }, { type: "FormatoDigital", id: "MIS_INDICADORES" }, { type: "FormatoDigital", id: "VISADO" }],
    }),
    iniciarFirma: builder.mutation<SesionFirma, { registroId: number; data: FormData }>({
      query: ({ registroId, data }) => ({ url: `/formatos-digitales/registros/${registroId}/firmas`, method: "POST", body: data }),
    }),
    estadoSesionFirma: builder.query<EstadoSesionFirma, string>({
      query: (sesionId) => `/formatos-digitales/firmas/${sesionId}`,
      keepUnusedDataFor: 0,
    }),
    cancelarSesionFirma: builder.mutation<void, string>({
      query: (sesionId) => ({ url: `/formatos-digitales/firmas/${sesionId}`, method: "DELETE" }),
    }),
  }),
})

export const {
  useGetHistoricosQuery,
  useGetPermisosHistoricoQuery,
  useSubirHistoricoMutation,
  useRetirarHistoricoMutation,
  useGetIndicadoresQuery,
  useSubirIndicadorMutation,
  useActualizarHistoricoMutation,
  useGetPermisoVisadoQuery,
  useGetPermisoMisIndicadoresQuery,
  useGetMisIndicadoresQuery,
  useReemplazarArchivoIndicadorMutation,
  useGetBandejaVisadoQuery,
  useVisarIndicadorMutation,
  useObservarIndicadorMutation,
  useIniciarFirmaMutation,
  useLazyEstadoSesionFirmaQuery,
  useCancelarSesionFirmaMutation,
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
