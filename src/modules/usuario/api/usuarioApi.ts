import { baseApi } from '@/store/api/baseApi';
import type { Usuario, CreateUsuarioDto, UpdateUsuarioDto } from '../types';

export const usuarioApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsuarios: builder.query<Usuario[], void>({
      query: () => '/usuario',
      providesTags: ['Usuario'],
    }),
    getUsuario: builder.query<Usuario, number>({
      query: (id) => `/usuario/${id}`,
      providesTags: (result, error, id) => [{ type: 'Usuario', id }],
    }),
    createUsuario: builder.mutation<Usuario, CreateUsuarioDto>({
      query: (newUsuario) => ({
        url: '/usuario',
        method: 'POST',
        body: newUsuario,
      }),
      invalidatesTags: ['Usuario'],
    }),
    updateUsuario: builder.mutation<Usuario, { id: number; data: UpdateUsuarioDto }>({
      query: ({ id, data }) => ({
        url: `/usuario/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Usuario', 'VistaModulo'],
    }),
    resetPasswordUsuario: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/usuario/${id}/reset-password`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Usuario'],
    }),
    cambiarPassword: builder.mutation<{ message: string }, { passwordActual: string; nuevoPassword: string }>({
      query: (data) => ({
        url: '/usuario/cambiar-password',
        method: 'POST',
        body: data,
      }),
    }),
    deleteUsuario: builder.mutation<void, number>({
      query: (id) => ({
        url: `/usuario/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Usuario'],
    }),
  }),
});

export const {
  useGetUsuariosQuery,
  useGetUsuarioQuery,
  useCreateUsuarioMutation,
  useUpdateUsuarioMutation,
  useResetPasswordUsuarioMutation,
  useCambiarPasswordMutation,
  useDeleteUsuarioMutation,
} = usuarioApi;
