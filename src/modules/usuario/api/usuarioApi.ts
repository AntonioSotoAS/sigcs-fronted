import { baseApi } from '@/store/api/baseApi';
import type { Usuario, CreateUsuarioDto, UpdateUsuarioDto, ResultadoImportacionUsuarios, FiltrosUsuarios } from '../types';

export const usuarioApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsuarios: builder.query<Usuario[], FiltrosUsuarios | void>({
      query: (filtros) => {
        const params: Record<string, string> = {};
        if (filtros) {
          if (filtros.q?.trim()) params.q = filtros.q.trim();
          if (filtros.areaId !== undefined) params.areaId = String(filtros.areaId);
          if (filtros.rolId !== undefined) params.rolId = String(filtros.rolId);
          if (filtros.activo !== undefined) params.activo = String(filtros.activo);
        }
        return { url: '/usuario', params };
      },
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
    enviarAccesoCorreo: builder.mutation<{ ok: boolean; para: string }, number>({
      query: (id) => ({ url: `/correo/acceso/${id}`, method: 'POST' }),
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
    importarUsuarios: builder.mutation<ResultadoImportacionUsuarios, File>({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);
        return { url: '/usuario/importacion', method: 'POST', body };
      },
      invalidatesTags: ['Usuario'],
    }),
    subirFotoUsuario: builder.mutation<{ fotoUrl: string }, { id: number; file: File }>({
      query: ({ id, file }) => {
        const body = new FormData();
        body.append('foto', file);
        return { url: `/usuario/${id}/foto`, method: 'POST', body };
      },
      invalidatesTags: (r, e, { id }) => ['Usuario', { type: 'Usuario', id }],
    }),
    eliminarFotoUsuario: builder.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/usuario/${id}/foto`, method: 'DELETE' }),
      invalidatesTags: (r, e, id) => ['Usuario', { type: 'Usuario', id }],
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
  useEnviarAccesoCorreoMutation,
  useCambiarPasswordMutation,
  useDeleteUsuarioMutation,
  useImportarUsuariosMutation,
  useSubirFotoUsuarioMutation,
  useEliminarFotoUsuarioMutation,
} = usuarioApi;
