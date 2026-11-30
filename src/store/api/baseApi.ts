import {gestionActivaId} from '@/modules/archivos/archivoLogic';
import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { RootState } from '..';
import { logout } from '../../modules/auth/store/authSlice';

export const getApiBaseUrl = (): string => {
  const configuredUrl =
    import.meta.env.VITE_API_URL?.trim();

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  const hostname =
    typeof window !== 'undefined'
      ? window.location.hostname
      : 'localhost';

  return `http://${hostname}:3007/api`;
};

const baseQuery = fetchBaseQuery({
  baseUrl: getApiBaseUrl(),
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth?.token || localStorage.getItem('token');
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }

    const gestionId=gestionActivaId();
    if(gestionId) headers.set('x-unidad-gestion-id',String(gestionId));

    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  // Un 401 del propio login es "credenciales inválidas", no una sesión vencida:
  // cerrar sesión ahí reinicia la API y se pierde el mensaje real del servidor.
  const url = typeof args === 'string' ? args : args.url;
  const esLogin = /\/auth\/login\b/.test(url);
  if (result.error && result.error.status === 401 && !esLogin) {
    api.dispatch(logout());
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'ServicioApoyo',
    'AsignacionAtencion',
    'OpcionServicio',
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
    'FormatoDigital',
  ],
  endpoints: () => ({}),
});
