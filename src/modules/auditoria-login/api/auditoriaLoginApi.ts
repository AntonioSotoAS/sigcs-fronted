import { baseApi } from '@/store/api/baseApi';
import type { PaginatedAuditoriaLogin, AuditoriaLoginQueryParams } from '../types';

export const auditoriaLoginApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAuditoriaLogins: builder.query<PaginatedAuditoriaLogin, AuditoriaLoginQueryParams | void>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append('page', params.page.toString());
        if (params?.limit) queryParams.append('limit', params.limit.toString());
        if (params?.search) queryParams.append('search', params.search);
        if (params?.exitoso !== undefined) queryParams.append('exitoso', params.exitoso.toString());
        if (params?.fechaInicio) queryParams.append('fechaInicio', params.fechaInicio);
        if (params?.fechaFin) queryParams.append('fechaFin', params.fechaFin);

        const queryString = queryParams.toString();
        return `/auditoria-login${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['Usuario'],
    }),
  }),
});

export const { useGetAuditoriaLoginsQuery } = auditoriaLoginApi;
