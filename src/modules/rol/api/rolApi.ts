import { baseApi } from '@/store/api/baseApi';
import type { Rol, CreateRolDto, UpdateRolDto } from '../types';

export const rolApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query<Rol[], void>({
      query: () => '/rol',
      providesTags: ['Rol'],
    }),
    getRol: builder.query<Rol, number>({
      query: (id) => `/rol/${id}`,
      providesTags: (result, error, id) => [{ type: 'Rol', id }],
    }),
    createRol: builder.mutation<Rol, CreateRolDto>({
      query: (newRol) => ({
        url: '/rol',
        method: 'POST',
        body: newRol,
      }),
      invalidatesTags: ['Rol'],
    }),
    updateRol: builder.mutation<Rol, { id: number; data: UpdateRolDto }>({
      query: ({ id, data }) => ({
        url: `/rol/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Rol'],
    }),
    deleteRol: builder.mutation<void, number>({
      query: (id) => ({
        url: `/rol/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Rol'],
    }),
  }),
});

export const {
  useGetRolesQuery,
  useGetRolQuery,
  useCreateRolMutation,
  useUpdateRolMutation,
  useDeleteRolMutation,
} = rolApi;

