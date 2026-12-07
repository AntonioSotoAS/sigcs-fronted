import { baseApi } from '@/store/api/baseApi';

export interface EstadoCorreo { configurado: boolean; ok?: boolean; remitente?: string }

export const correoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEstadoCorreo: builder.query<EstadoCorreo, void>({
      query: () => '/correo/estado',
      keepUnusedDataFor: 0,
    }),
    enviarCorreoPrueba: builder.mutation<{ ok: boolean }, { para: string }>({
      query: (body) => ({ url: '/correo/prueba', method: 'POST', body }),
    }),
  }),
});

export const { useGetEstadoCorreoQuery, useEnviarCorreoPruebaMutation } = correoApi;
