import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { RootState } from '..';
import { logout } from '../../modules/auth/store/authSlice';

const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    return `http://${host}:3007/api`;
  }
  return import.meta.env.VITE_API_URL || 'http://localhost:3007/api';
};

const baseQuery = fetchBaseQuery({
  baseUrl: getApiBaseUrl(),
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth?.token || localStorage.getItem('token');
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }

    const activeUnidadRaw = localStorage.getItem('active_unidad_gestion');
    if (activeUnidadRaw) {
      try {
        const activeUnidad = JSON.parse(activeUnidadRaw);
        if (activeUnidad && activeUnidad.id) {
          headers.set('x-unidad-gestion-id', String(activeUnidad.id));
        }
      } catch (e) {
        console.error('Error parsing active_unidad_gestion', e);
      }
    }

    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    api.dispatch(logout());
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Rol',
    'Usuario',
    'Area',
    'UnidadGestion',
    'UnidadGestionArea',
    'Proceso',
    'TipoDocumento',
    'Documento',
    'VistaModulo',
    'Solicitud',
    'Notificacion',
    'ExpedienteSij',
  ],
  endpoints: () => ({}),
});
