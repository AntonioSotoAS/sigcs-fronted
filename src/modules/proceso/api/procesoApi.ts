import { baseApi } from '@/store/api/baseApi';
import type {
  Proceso,
  CreateProcesoDto,
  UpdateProcesoDto,
  PasoProceso,
} from '../types';

export const procesoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProcesos: builder.query<Proceso[], void>({
      query: () => '/proceso',
      providesTags: ['Proceso'],
    }),
    getProceso: builder.query<Proceso, number>({
      query: (id) => `/proceso/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Proceso', id }],
    }),
    createProceso: builder.mutation<Proceso, CreateProcesoDto>({
      query: (newProceso) => ({
        url: '/proceso',
        method: 'POST',
        body: newProceso,
      }),
      invalidatesTags: ['Proceso'],
    }),
    updateProceso: builder.mutation<Proceso, { id: number; data: UpdateProcesoDto }>({
      query: ({ id, data }) => ({
        url: `/proceso/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Proceso'],
    }),
    deleteProceso: builder.mutation<void, number>({
      query: (id) => ({
        url: `/proceso/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Proceso'],
    }),
    addPasoProceso: builder.mutation<PasoProceso, { procesoId: number; paso: Partial<PasoProceso> }>({
      query: ({ procesoId, paso }) => ({
        url: `/proceso/${procesoId}/pasos`,
        method: 'POST',
        body: paso,
      }),
      invalidatesTags: ['Proceso'],
    }),
    deletePasoProceso: builder.mutation<void, number>({
      query: (pasoId) => ({
        url: `/proceso/pasos/${pasoId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Proceso'],
    }),
  }),
});

export const {
  useGetProcesosQuery,
  useGetProcesoQuery,
  useCreateProcesoMutation,
  useUpdateProcesoMutation,
  useDeleteProcesoMutation,
  useAddPasoProcesoMutation,
  useDeletePasoProcesoMutation,
} = procesoApi;
