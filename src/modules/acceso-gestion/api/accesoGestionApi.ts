import { baseApi } from '@/store/api/baseApi';

export interface VistaNavegacion {
  id: number;
  nombre: string;
  url: string;
  icono: string;
  seccion: string;
  orden: number;
  descripcion?: string | null;
}

export interface PermisosEfectivos {
  unidadGestionId: number;
  usuarioId: number;
  accesoGlobal: boolean;
  roles: {
    id: number;
    codigo: string;
    nombre: string;
  }[];
  permisos: string[];
}

export const accesoGestionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVistasNavegacion: builder.query<
      VistaNavegacion[],
      number | null
    >({
      query: (unidadGestionId) =>
        unidadGestionId === null
          ? '/vista-modulo?soloActivos=true'
          : `/acceso-gestion/gestiones/${unidadGestionId}/mis-vistas`,

      providesTags: ['VistaModulo'],
    }),

    getMisPermisos: builder.query<PermisosEfectivos, number>({
      query: (unidadGestionId) =>
        `/acceso-gestion/gestiones/${unidadGestionId}/mis-permisos`,
      providesTags: ['VistaModulo'],
    }),
  }),
});

export const {
  useGetVistasNavegacionQuery,
  useGetMisPermisosQuery,
} = accesoGestionApi;
