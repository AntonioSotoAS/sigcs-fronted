import { baseApi } from '@/store/api/baseApi';
import type { Area, CreateAreaDto, UpdateAreaDto } from '../types';

export const areaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAreas: builder.query<Area[], void>({
      query: () => '/area',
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
  useGetAreaQuery,
  useCreateAreaMutation,
  useUpdateAreaMutation,
  useDeleteAreaMutation,
} = areaApi;

