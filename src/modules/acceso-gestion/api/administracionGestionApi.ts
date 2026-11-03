import { baseApi } from '@/store/api/baseApi';
export interface OpcionAcceso {
    id: number;
    codigo?: string;
    nombre: string;
    activo?: boolean;
    modulo?: string;
    url?: string;
}
export interface RolGestion extends OpcionAcceso {
    codigo: string;
    descripcion?: string;
    unidadGestionId: number;
    permisos: OpcionAcceso[];
}
export interface MiembroGestion {
    membresiaId: number;
    activo: boolean;
    usuario: {
        id: number;
        nombres: string;
        apellidoPaterno: string;
        apellidoMaterno: string;
        username: string;
        activo: boolean;
    };
    roles: OpcionAcceso[];
}
type Contexto = {
    gestionId: number;
    rolId: number;
};
const base = (id: number) => `/acceso-gestion/gestiones/${id}`;
export const administracionGestionApi = baseApi.injectEndpoints({ endpoints: b => ({
        adminRolesGestion: b.query<RolGestion[], number>({ query: id => `${base(id)}/roles`, providesTags: ['VistaModulo'] }),
        adminPermisosDisponibles: b.query<OpcionAcceso[], number>({ query: id => `${base(id)}/permisos-disponibles`, providesTags: ['VistaModulo'] }),
        adminVistasDisponibles: b.query<OpcionAcceso[], number>({ query: id => `${base(id)}/vistas-disponibles`, providesTags: ['VistaModulo'] }),
        adminVistasRol: b.query<{
            vistaIds: number[];
        }, Contexto>({ query: ({ gestionId, rolId }) => `${base(gestionId)}/roles/${rolId}/vistas`, providesTags: ['VistaModulo'] }),
        adminCrearRol: b.mutation<unknown, {
            gestionId: number;
            codigo: string;
            nombre: string;
            descripcion: string;
        }>({ query: ({ gestionId, ...body }) => ({ url: `${base(gestionId)}/roles`, method: 'POST', body }), invalidatesTags: ['VistaModulo'] }),
        adminEditarRol: b.mutation<unknown, Contexto & {
            nombre: string;
            descripcion: string;
        }>({ query: ({ gestionId, rolId, ...body }) => ({ url: `${base(gestionId)}/roles/${rolId}`, method: 'PATCH', body }), invalidatesTags: ['VistaModulo'] }),
        adminDesactivarRol: b.mutation<unknown, Contexto>({ query: ({ gestionId, rolId }) => ({ url: `${base(gestionId)}/roles/${rolId}/desactivar`, method: 'PATCH' }), invalidatesTags: ['VistaModulo'] }),
        adminAsignarPermisos: b.mutation<unknown, Contexto & {
            permisoIds: number[];
        }>({ query: ({ gestionId, rolId, permisoIds }) => ({ url: `${base(gestionId)}/roles/${rolId}/permisos`, method: 'PUT', body: { permisoIds } }), invalidatesTags: ['VistaModulo'] }),
        adminAsignarVistas: b.mutation<unknown, Contexto & {
            vistaIds: number[];
        }>({ query: ({ gestionId, rolId, vistaIds }) => ({ url: `${base(gestionId)}/roles/${rolId}/vistas`, method: 'PUT', body: { vistaIds } }), invalidatesTags: ['VistaModulo'] }),
        adminMiembros: b.query<MiembroGestion[], number>({ query: id => `/membresias-gestion/gestion/${id}`, providesTags: ['VistaModulo'] }),
        adminAgregarMiembro: b.mutation<unknown, {
            unidadGestionId: number;
            usuarioId: number;
        }>({ query: body => ({ url: '/membresias-gestion', method: 'POST', body }), invalidatesTags: ['VistaModulo', 'UnidadGestion'] }),
        adminDesactivarMiembro: b.mutation<unknown, {
            gestionId: number;
            usuarioId: number;
        }>({ query: ({ gestionId, usuarioId }) => ({ url: `/membresias-gestion/gestion/${gestionId}/usuarios/${usuarioId}/desactivar`, method: 'PATCH' }), invalidatesTags: ['VistaModulo', 'UnidadGestion'] }),
        adminRolesMiembro: b.mutation<unknown, {
            gestionId: number;
            usuarioId: number;
            rolIds: number[];
        }>({ query: ({ gestionId, usuarioId, rolIds }) => ({ url: `/membresias-gestion/gestion/${gestionId}/usuarios/${usuarioId}/roles`, method: 'PUT', body: { rolIds } }), invalidatesTags: ['VistaModulo'] }),
    }) });
export const { useAdminRolesGestionQuery, useAdminPermisosDisponiblesQuery, useAdminVistasDisponiblesQuery, useAdminVistasRolQuery, useAdminCrearRolMutation, useAdminEditarRolMutation, useAdminDesactivarRolMutation, useAdminAsignarPermisosMutation, useAdminAsignarVistasMutation, useAdminMiembrosQuery, useAdminAgregarMiembroMutation, useAdminDesactivarMiembroMutation, useAdminRolesMiembroMutation } = administracionGestionApi;
