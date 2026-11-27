import { baseApi } from '@/store/api/baseApi';

/** Servicio que un trabajador puede pedir a un área de apoyo (formulario estándar). */
export interface ServicioApoyo {
  id: number;
  nombre: string;
  descripcion: string | null;
  codigoProcedimiento: string | null;
  orden: number;
  activo: boolean;
  area: { id: number; nombre: string };
  procedimientoSugerido: { id: number; codigo: string; nombre: string; version: string } | null;
}

export interface ServicioApoyoBody {
  unidadGestionId?: number;
  areaId?: number;
  nombre?: string;
  descripcion?: string | null;
  codigoProcedimiento?: string | null;
  orden?: number;
  activo?: boolean;
}

export const servicioApoyoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getServiciosApoyo: builder.query<ServicioApoyo[], { unidadGestionId: number; areaId?: number; incluirInactivos?: boolean }>({
      query: (params) => ({ url: '/servicios-apoyo', params }),
      providesTags: ['ServicioApoyo'],
    }),
    crearServicioApoyo: builder.mutation<ServicioApoyo, ServicioApoyoBody>({
      query: (body) => ({ url: '/servicios-apoyo', method: 'POST', body }),
      invalidatesTags: ['ServicioApoyo'],
    }),
    actualizarServicioApoyo: builder.mutation<ServicioApoyo, { id: number; data: ServicioApoyoBody }>({
      query: ({ id, data }) => ({ url: `/servicios-apoyo/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: ['ServicioApoyo'],
    }),
  }),
});

export const {
  useGetServiciosApoyoQuery,
  useCrearServicioApoyoMutation,
  useActualizarServicioApoyoMutation,
} = servicioApoyoApi;
