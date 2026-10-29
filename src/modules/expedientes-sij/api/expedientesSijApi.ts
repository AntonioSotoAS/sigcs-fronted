import { baseApi } from '@/store/api/baseApi';

export interface ExpedienteSij {
  n_unico: string | number;
  juz_origen: string;
  juz_actual: string;
  tipo: 'ELECTRONICO' | 'FISICO';
  nro_exp: string;
  x_desc_proceso: string;
  f_ingreso: string | null;
  f_califica: string | null;
  t_califica: number | null;
  n_bit_sentecia: number | null;
  f_sentecia: string | null;
  acto_procesal: string | null;
  f_concesorio: string | null;
  f_retorno: string | null;
  t_dur_sentencia: number | null;
  t_dur_sala: number | null;
}

export interface ExpedientesSijKpis {
  totalExpedientes: number;
  totalElectronicos: number;
  totalFisicos: number;
  promedioCalificaDias: number;
  promedioDuracionSalaDias: number;
  conSentencia: number;
  pendientesSentencia: number;
}

export interface ExpedientesSijResponse {
  success: boolean;
  message: string;
  data: ExpedienteSij[];
  total: number;
  kpis: ExpedientesSijKpis;
}

export interface GetExpedientesSijParams {
  fechaInicio?: string;
  fechaFin?: string;
  limit?: number;
  search?: string;
  tipo?: string;
  instancias?: string;
  c_proceso?: string;
}

export const expedientesSijApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getExpedientesSij: builder.query<ExpedientesSijResponse, GetExpedientesSijParams | void>({
      query: (params) => ({
        url: '/expedientes-sij',
        params: params || undefined,
      }),
      providesTags: ['ExpedienteSij'],
    }),
  }),
});

export const { useGetExpedientesSijQuery } = expedientesSijApi;
