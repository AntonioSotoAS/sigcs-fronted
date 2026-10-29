import { baseApi } from '@/store/api/baseApi';
import type { Notificacion } from '../types';

export const notificacionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMisNotificaciones: builder.query<Notificacion[], boolean | void>({
      query: (soloNoLeidas) =>
        soloNoLeidas
          ? '/notificaciones/mis-notificaciones?soloNoLeidas=true'
          : '/notificaciones/mis-notificaciones',
      providesTags: ['Notificacion'],
    }),
    getConteoNoLeidas: builder.query<{ conteo: number }, void>({
      query: () => '/notificaciones/conteo-no-leidas',
      providesTags: ['Notificacion'],
    }),
    marcarLeida: builder.mutation<Notificacion, number>({
      query: (id) => ({
        url: `/notificaciones/${id}/leida`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Notificacion'],
    }),
    marcarTodasLeidas: builder.mutation<{ success: boolean }, void>({
      query: () => ({
        url: '/notificaciones/marcar-todas-leidas',
        method: 'PATCH',
      }),
      invalidatesTags: ['Notificacion'],
    }),
  }),
});

export const {
  useGetMisNotificacionesQuery,
  useGetConteoNoLeidasQuery,
  useMarcarLeidaMutation,
  useMarcarTodasLeidasMutation,
} = notificacionApi;

