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

export const procedimientoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProcedimientos: builder.query<Procedimiento[], void>({
      query: () => "/procedimiento",
      providesTags: (result) =>
        result
          ? [
            ...result.map(({ id }) => ({ type: "Proceso" as const, id })),
            { type: "Proceso", id: "LIST" },
          ]
          : [{ type: "Proceso", id: "LIST" }],
    }),
    getProcedimiento: builder.query<Procedimiento, number>({
      query: (id) => `/procedimiento/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Proceso", id }],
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
  useGetProcedimientoQuery,
  useCreateProcedimientoMutation,
  useUpdateProcedimientoMutation,
  useDeleteProcedimientoMutation,
  useAddPasoProcedimientoMutation,
  useRemovePasoProcedimientoMutation,
  useAddCronogramaProcedimientoMutation,
  useAddTareaProcedimientoMutation,
} = procedimientoApi;

// Backward compatibility exports
export const useGetProcesosQuery = useGetProcedimientosQuery;
export const useGetProcesoQuery = useGetProcedimientoQuery;
export const useCreateProcesoMutation = useCreateProcedimientoMutation;
export const useUpdateProcesoMutation = useUpdateProcedimientoMutation;
export const useDeleteProcesoMutation = useDeleteProcedimientoMutation;
