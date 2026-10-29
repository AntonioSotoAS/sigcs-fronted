import { baseApi } from '@/store/api/baseApi';
import type {
  VistaModulo,
  CreateVistaModuloDto,
  UpdateVistaModuloDto,
  AssignVistasDto,
} from '../types';

export const vistaModuloApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVistas: builder.query<VistaModulo[], boolean | void>({
      query: (soloActivos) =>
        soloActivos ? '/vista-modulo?soloActivos=true' : '/vista-modulo',
      providesTags: ['VistaModulo'],
    }),
    getMisVistas: builder.query<VistaModulo[], void>({
      query: () => '/vista-modulo/mis-vistas',
      providesTags: ['VistaModulo'],
    }),
    getVista: builder.query<VistaModulo, number>({
      query: (id) => `/vista-modulo/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'VistaModulo', id }],
    }),
    createVista: builder.mutation<VistaModulo, CreateVistaModuloDto>({
      query: (body) => ({
        url: '/vista-modulo',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['VistaModulo'],
    }),
    updateVista: builder.mutation<
      VistaModulo,
      { id: number; data: UpdateVistaModuloDto }
    >({
      query: ({ id, data }) => ({
        url: `/vista-modulo/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['VistaModulo'],
    }),
    deleteVista: builder.mutation<void, number>({
      query: (id) => ({
        url: `/vista-modulo/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['VistaModulo'],
    }),
    getRolVistas: builder.query<VistaModulo[], number>({
      query: (rolId) => `/rol/${rolId}/vistas`,
      providesTags: ['Rol', 'VistaModulo'],
    }),
    assignRolVistas: builder.mutation<
      VistaModulo[],
      { rolId: number; data: AssignVistasDto }
    >({
      query: ({ rolId, data }) => ({
        url: `/rol/${rolId}/vistas`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Rol', 'VistaModulo'],
    }),
  }),
});

export const {
  useGetVistasQuery,
  useGetMisVistasQuery,
  useGetVistaQuery,
  useCreateVistaMutation,
  useUpdateVistaMutation,
  useDeleteVistaMutation,
  useGetRolVistasQuery,
  useAssignRolVistasMutation,
} = vistaModuloApi;

