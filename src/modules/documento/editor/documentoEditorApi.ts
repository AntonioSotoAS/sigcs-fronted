import { baseApi } from '@/store/api/baseApi';
import type { DocumentoArea, DocumentoRegistro, DocumentoResponsable, DocumentoProcedimiento, editarDatosDocumento } from './documentoLogic';
interface Pagina<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
interface Acceso {
    unidadGestionId: number;
    usuarioId: number;
    accesoGlobal: boolean;
    permisos: string[];
}
export const documentoEditorApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        docEditorAcceso: builder.query<Acceso, number>({ query: (id) => `/acceso-gestion/gestiones/${id}/mis-permisos`, providesTags: ['Rol', 'Usuario', 'UnidadGestion', 'VistaModulo'] }),
        docEditorAreas: builder.query<DocumentoArea[], number>({ query: (unidadGestionId) => ({ url: '/area', params: { unidadGestionId } }), providesTags: ['Area', 'UnidadGestionArea'] }),
        docEditorProcedimientos: builder.query<Pagina<DocumentoProcedimiento>, {
            unidadGestionId: number;
            areaId: number;
            page: number;
            search: string;
        }>({ query: (params) => ({ url: '/procedimiento', params: { ...params, limit: 20 } }), providesTags: ['Proceso'] }),
        docEditorResponsables: builder.query<Pagina<DocumentoResponsable>, {
            unidadGestionId: number;
            page: number;
            search: string;
        }>({ query: (params) => ({ url: '/documentos/opciones/responsables', params: { ...params, limit: 20 } }), providesTags: ['Usuario', 'UnidadGestion'] }),
        docEditorRegistro: builder.query<DocumentoRegistro, number>({ query: (id) => `/documentos/${id}`, providesTags: (_r, _e, id) => [{ type: 'Documento', id }] }),
        docEditorCrear: builder.mutation<DocumentoRegistro, FormData>({
            query: (body) => {
                const ugId = body.get('unidadGestionId');
                return {
                    url: '/documentos',
                    method: 'POST',
                    body,
                    params: ugId ? { unidadGestionId: String(ugId) } : undefined,
                };
            },
            invalidatesTags: ['Documento'],
        }),
        docEditorGuardar: builder.mutation<DocumentoRegistro, {
            id: number;
            data: ReturnType<typeof editarDatosDocumento>;
        }>({ query: ({ id, data }) => ({ url: `/documentos/${id}`, method: 'PATCH', body: data }), invalidatesTags: ['Documento'] }),
        docEditorDescargar: builder.mutation<{
            url: string;
        }, {
            id: number;
            indice: number;
        }>({
            async queryFn({ id, indice }, _api, _options, fetchWithBQ) {
                if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(indice) || indice < 0)
                    return { error: { status: 'CUSTOM_ERROR', error: 'El archivo seleccionado no es válido.' } };
                const resultado = await fetchWithBQ({ url: `/documentos/${id}/archivos/${indice}`, responseHandler: (response) => response.ok ? response.blob() : response.text() });
                if (resultado.error)
                    return { error: resultado.error };
                if (!(resultado.data instanceof Blob))
                    return { error: { status: 'CUSTOM_ERROR', error: 'No se recibió un archivo.' } };
                return { data: { url: URL.createObjectURL(resultado.data) } };
            },
        }),
    }),
});
export const { useDocEditorAccesoQuery, useDocEditorAreasQuery, useDocEditorProcedimientosQuery, useDocEditorResponsablesQuery, useDocEditorRegistroQuery, useDocEditorCrearMutation, useDocEditorGuardarMutation, useDocEditorDescargarMutation } = documentoEditorApi;
