import { baseApi } from '@/store/api/baseApi';
import type {
  UnidadGestion,
  UnidadGestionArea,
  CreateUnidadGestionDto,
  UpdateUnidadGestionDto,
  AsignarAreaDto
} from '../types';

export const unidadGestionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUnidadesGestion: builder.query<UnidadGestion[], void>({
      query: () => '/unidades-gestion',
      providesTags: ['UnidadGestion'],
    }),
    getMisUnidadesGestion: builder.query<UnidadGestion[], void>({
      query: () => '/unidades-gestion/mis-unidades',
      providesTags: ['UnidadGestion'],
    }),
    getUnidadGestion: builder.query<UnidadGestion, number>({
      query: (id) => `/unidades-gestion/${id}`,
      providesTags: (result, error, id) => [{ type: 'UnidadGestion', id }],
    }),
    createUnidadGestion: builder.mutation<UnidadGestion, CreateUnidadGestionDto>({
      query: (newUnidad) => ({
        url: '/unidades-gestion',
        method: 'POST',
        body: newUnidad,
      }),
      invalidatesTags: ['UnidadGestion'],
    }),
    updateUnidadGestion: builder.mutation<UnidadGestion, { id: number; data: UpdateUnidadGestionDto }>({
      query: ({ id, data }) => ({
        url: `/unidades-gestion/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['UnidadGestion'],
    }),
    deleteUnidadGestion: builder.mutation<void, number>({
      query: (id) => ({
        url: `/unidades-gestion/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['UnidadGestion'],
    }),
    // Endpoints para asignar áreas
    asignarArea: builder.mutation<UnidadGestionArea, { id: number; data: AsignarAreaDto }>({
      query: ({ id, data }) => ({
        url: `/unidades-gestion/${id}/areas`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'UnidadGestionArea', id }],
    }),
    listarAreasAsignadas: builder.query<UnidadGestionArea[], number>({
      query: (id) => `/unidades-gestion/${id}/areas`,
      providesTags: (result, error, id) => [{ type: 'UnidadGestionArea', id }],
    }),
    removerArea: builder.mutation<void, { id: number; areaId: number }>({
      query: ({ id, areaId }) => ({
        url: `/unidades-gestion/${id}/areas/${areaId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'UnidadGestionArea', id }],
    }),
  }),
});

export const {
  useGetUnidadesGestionQuery,
  useGetMisUnidadesGestionQuery,
  useGetUnidadGestionQuery,
  useCreateUnidadGestionMutation,
  useUpdateUnidadGestionMutation,
  useDeleteUnidadGestionMutation,
  useAsignarAreaMutation,
  useListarAreasAsignadasQuery,
  useRemoverAreaMutation,
} = unidadGestionApi;

