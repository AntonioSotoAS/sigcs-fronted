import { baseApi } from '@/store/api/baseApi';
import type { Area, AreaEstructura, CreateAreaDto, UpdateAreaDto } from '../types';

export interface AreaGestion {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipo: string;
  tipoGestion: 'ESTRATEGICO' | 'OPERATIVO' | 'APOYO';
  orden: number;
  activo: boolean;
  responsable?: Area['responsable'];
}

export const areaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAreas: builder.query<Area[], number | void>({
      query: (unidadGestionId) => ({url:'/area',params:unidadGestionId ? {unidadGestionId} : undefined}),
      providesTags: ['Area'],
    }),
    getAreasGestion: builder.query<AreaGestion[], number>({
      query: (unidadGestionId) => ({
        url: '/area',
        params: { unidadGestionId },
      }),
      providesTags: ['Area'],
    }),
    getEstructuraAreas: builder.query<AreaEstructura[], number | void>({
      query: (ugId) => `/area/estructura${ugId ? `?unidadGestionId=${ugId}` : ''}`,
      providesTags: ['Area'],
    }),
    getArea: builder.query<Area, number>({
      query: (id) => `/area/${id}`,
      providesTags: (result, error, id) => [{ type: 'Area', id }],
    }),
    createArea: builder.mutation<Area, CreateAreaDto>({
      query: (newArea) => ({
        url: '/area',
        method: 'POST',
        body: newArea,
      }),
      invalidatesTags: ['Area'],
    }),
    updateArea: builder.mutation<Area, { id: number; data: UpdateAreaDto }>({
      query: ({ id, data }) => ({
        url: `/area/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Area'],
    }),
    deleteArea: builder.mutation<void, number>({
      query: (id) => ({
        url: `/area/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Area'],
    }),
  }),
});

export const {
  useGetAreasQuery,
  useGetAreasGestionQuery,
  useGetEstructuraAreasQuery,
  useGetAreaQuery,
  useLazyGetAreaQuery,
  useCreateAreaMutation,
  useUpdateAreaMutation,
  useDeleteAreaMutation,
} = areaApi;
