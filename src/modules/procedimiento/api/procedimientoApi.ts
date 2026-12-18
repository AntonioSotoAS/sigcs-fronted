import { baseApi } from "@/store/api/baseApi";
import type {
  Procedimiento,
  CreateProcedimientoDto,
  UpdateProcedimientoDto,
  PasoProcedimiento,
  CreatePasoProcedimientoDto,
  CreateTareaProcedimientoDto,
  CreateCronogramaProcedimientoDto,
  CronogramaProcedimiento,
  TareaProcedimiento
} from "../types";

export interface ProcedimientoQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  areaId?: number;
  unidadGestionId?: number;
  fechaInicio?: string;
  fechaFin?: string;
  /** Solo la versión vigente (principal) de cada código */
  soloPrincipales?: boolean;
  /** ACTIVOS (por defecto), INACTIVOS o TODOS */
  estado?: "ACTIVOS" | "INACTIVOS" | "TODOS";
}

export interface VersionProcedimiento {
  id: number;
  codigo: string;
  version: string;
  nombre: string;
  esPrincipal: boolean;
  tienePdf: boolean;
  totalFormatos: number;
  responsable: { id: number; nombres: string; apellidoPaterno?: string } | null;
  createdAt: string;
  updatedAt: string;
}


export interface PaginatedProcedimientosResponse {
  items: Procedimiento[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TareasQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  semaforo?: string;
  areaId?: number;
  unidadGestionId?: number;
  fechaInicio?: string;
  fechaFin?: string;
}

export interface PaginatedTareasResponse {
  items: TareaProcedimiento[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  countVerde: number;
  countAmarillo: number;
  countRojo: number;
}

export const procedimientoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProcedimientos: builder.query<any, ProcedimientoQueryParams | void>({
      query: (params) => ({
        url: "/procedimiento",
        params: params || undefined,
      }),
      providesTags: (result) =>
        Array.isArray(result)
          ? [
            ...result.map(({ id }) => ({ type: "Proceso" as const, id })),
            { type: "Proceso", id: "LIST" },
          ]
          : result?.items
            ? [
              ...result.items.map(({ id }: any) => ({ type: "Proceso" as const, id })),
              { type: "Proceso", id: "LIST" },
            ]
            : [{ type: "Proceso", id: "LIST" }],
    }),
    getTareasList: builder.query<PaginatedTareasResponse, TareasQueryParams | void>({
      query: (params) => ({
        url: "/procedimiento/tareas-list",
        params: params || undefined,
      }),
      providesTags: [{ type: "Proceso", id: "LIST" }],
    }),
    getVersionesProcedimiento: builder.query<VersionProcedimiento[], number>({
      query: (id) => `/procedimiento/${id}/versiones`,
      providesTags: [{ type: "Proceso", id: "LIST" }],
    }),
    crearNuevaVersion: builder.mutation<Procedimiento, { id: number; data: FormData }>({
      query: ({ id, data }) => ({
        url: `/procedimiento/${id}/nueva-version`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Proceso", id },
        { type: "Proceso", id: "LIST" },
      ],
    }),
    getProcedimiento: builder.query<Procedimiento, number>({
      query: (id) => `/procedimiento/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Proceso", id }],
    }),
    /** Quita un formato del procedimiento (solo superadmin). */
    quitarFormatoProcedimiento: builder.mutation<{ procedimientoId: number; totalFormatos: number }, { id: number; indice: number }>({
      query: ({ id, indice }) => ({ url: `/procedimiento/${id}/formatos/${indice}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Proceso", id }, { type: "Proceso", id: "LIST" }],
    }),
    createProcedimiento: builder.mutation<Procedimiento, CreateProcedimientoDto>({
      query: (data) => ({
        url: "/procedimiento",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Proceso", id: "LIST" }],
    }),
    updateProcedimiento: builder.mutation<Procedimiento, { id: number; data: UpdateProcedimientoDto }>({
      query: ({ id, data }) => ({
        url: `/procedimiento/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Proceso", id },
        { type: "Proceso", id: "LIST" },
      ],
    }),
    reactivarProcedimiento: builder.mutation<void, number>({
      query: (id) => ({
        url: `/procedimiento/${id}/reactivar`,
        method: "PATCH",
      }),
      invalidatesTags: [{ type: "Proceso", id: "LIST" }],
    }),
    deleteProcedimiento: builder.mutation<void, number>({
      query: (id) => ({
        url: `/procedimiento/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Proceso", id: "LIST" }],
    }),
    addPasoProcedimiento: builder.mutation<PasoProcedimiento, { procedimientoId: number; data: CreatePasoProcedimientoDto }>({
      query: ({ procedimientoId, data }) => ({
        url: `/procedimiento/${procedimientoId}/pasos`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { procedimientoId }) => [{ type: "Proceso", id: procedimientoId }],
    }),
    removePasoProcedimiento: builder.mutation<void, { pasoId: number; procedimientoId: number }>({
      query: ({ pasoId }) => ({
        url: `/procedimiento/pasos/${pasoId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { procedimientoId }) => [{ type: "Proceso", id: procedimientoId }],
    }),
    addCronogramaProcedimiento: builder.mutation<CronogramaProcedimiento, { procedimientoId: number; data: CreateCronogramaProcedimientoDto }>({
      query: ({ procedimientoId, data }) => ({
        url: `/procedimiento/${procedimientoId}/cronogramas`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Proceso", id: "LIST" }],
    }),
    addTareaProcedimiento: builder.mutation<TareaProcedimiento, { procedimientoId: number; data: CreateTareaProcedimientoDto }>({
      query: ({ procedimientoId, data }) => ({
        url: `/procedimiento/${procedimientoId}/tareas`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Proceso", id: "LIST" }],
    }),
  }),
});

export const {
  useGetProcedimientosQuery,
  useGetTareasListQuery,
  useGetProcedimientoQuery,
  useGetVersionesProcedimientoQuery,
  useCrearNuevaVersionMutation,
  useCreateProcedimientoMutation,
  useUpdateProcedimientoMutation,
  useDeleteProcedimientoMutation,
  useReactivarProcedimientoMutation,
  useAddPasoProcedimientoMutation,
  useRemovePasoProcedimientoMutation,
  useAddCronogramaProcedimientoMutation,
  useAddTareaProcedimientoMutation,
  useQuitarFormatoProcedimientoMutation,
} = procedimientoApi;

// Backward compatibility exports
export const useGetProcesosQuery = useGetProcedimientosQuery;
export const useGetProcesoQuery = useGetProcedimientoQuery;
export const useCreateProcesoMutation = useCreateProcedimientoMutation;
export const useUpdateProcesoMutation = useUpdateProcedimientoMutation;
export const useDeleteProcesoMutation = useDeleteProcedimientoMutation;
