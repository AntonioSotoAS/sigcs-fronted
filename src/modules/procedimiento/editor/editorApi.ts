import { baseApi } from '@/store/api/baseApi';
import type { EditorArea, EditorCampos, EditorPaso, EditorProcedimiento } from './editorLogic';

interface AccesoEditor { unidadGestionId: number; usuarioId: number; accesoGlobal: boolean; permisos: string[] }
interface DatosGenerales extends Omit<EditorCampos, 'areaId'> { areaId: number }
interface DatosNuevos extends DatosGenerales { unidadGestionId: number; version: string; activo: boolean; pasos: EditorPaso[] }

// Nombres propios de este bloque: no reemplazan endpoints añadidos anteriormente.
export const procedimientoEditorApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    editorAcceso: builder.query<AccesoEditor, number>({
      query: (id) => `/acceso-gestion/gestiones/${id}/mis-permisos`,
      providesTags: ['Rol', 'Usuario', 'UnidadGestion', 'VistaModulo'],
    }),
    editorEstructura: builder.query<EditorArea[], number>({
      query: (unidadGestionId) => ({ url: '/area/estructura', params: { unidadGestionId } }),
      providesTags: ['Area', 'Usuario', 'UnidadGestionArea'],
    }),
    editorProcedimiento: builder.query<EditorProcedimiento, number>({
      query: (id) => `/procedimiento/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Proceso', id }],
    }),
    editorCrear: builder.mutation<EditorProcedimiento, DatosNuevos>({
      query: (body) => ({ url: '/procedimiento', method: 'POST', body }),
      invalidatesTags: [{ type: 'Proceso', id: 'LIST' }],
    }),
    editorGuardar: builder.mutation<EditorProcedimiento, { id: number; data: DatosGenerales }>({
      query: ({ id, data }) => ({ url: `/procedimiento/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Proceso', id }, { type: 'Proceso', id: 'LIST' }],
    }),
    editorAgregarPaso: builder.mutation<EditorPaso, { id: number; paso: EditorPaso }>({
      query: ({ id, paso }) => ({ url: `/procedimiento/${id}/pasos`, method: 'POST', body: paso }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Proceso', id }, { type: 'Proceso', id: 'LIST' }],
    }),
    editorDesactivarPaso: builder.mutation<unknown, { id: number; pasoId: number }>({
      query: ({ pasoId }) => ({ url: `/procedimiento/pasos/${pasoId}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Proceso', id }, { type: 'Proceso', id: 'LIST' }],
    }),
    editorRegistrarPdf: builder.mutation<{ procedimientoId: number; registrado: boolean }, { id: number; file: File; reemplazar?: boolean }>({
      query: ({ id, file, reemplazar }) => { const body = new FormData(); body.append('file', file); return { url: `/procedimiento/${id}/pdf`, method: 'POST', body, params: reemplazar ? { reemplazar: 'true' } : undefined }; },
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Proceso', id }, { type: 'Proceso', id: 'LIST' }],
    }),
    editorAgregarFormatos: builder.mutation<{ procedimientoId: number; totalFormatos: number }, { id: number; files: File[] }>({
      query: ({ id, files }) => { const body = new FormData(); files.forEach((file) => body.append('files', file)); return { url: `/procedimiento/${id}/formatos`, method: 'POST', body }; },
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Proceso', id }, { type: 'Proceso', id: 'LIST' }],
    }),
    editorReemplazarFormato: builder.mutation<{ procedimientoId: number; indice: number }, { id: number; indice: number; file: File }>({
      query: ({ id, indice, file }) => { const body = new FormData(); body.append('file', file); return { url: `/procedimiento/${id}/formatos/${indice}`, method: 'POST', body }; },
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Proceso', id }, { type: 'Proceso', id: 'LIST' }],
    }),
    editorDescargar: builder.mutation<{ url: string }, { id: number; indice?: number }>({
      async queryFn({ id, indice }, _api, _options, fetchWithBQ) {
        const result = await fetchWithBQ({ url: indice === undefined ? `/procedimiento/${id}/pdf` : `/procedimiento/${id}/formatos/${indice}`, responseHandler: (response) => response.ok ? response.blob() : response.text() });
        if (result.error) return { error: result.error };
        if (!(result.data instanceof Blob)) return { error: { status: 'CUSTOM_ERROR', error: 'No se recibió un archivo.' } };
        return { data: { url: URL.createObjectURL(result.data) } };
      },
    }),
  }),
});

export const { useEditorAccesoQuery, useEditorEstructuraQuery, useEditorProcedimientoQuery, useEditorCrearMutation, useEditorGuardarMutation, useEditorAgregarPasoMutation, useEditorDesactivarPasoMutation, useEditorRegistrarPdfMutation, useEditorAgregarFormatosMutation, useEditorReemplazarFormatoMutation, useEditorDescargarMutation } = procedimientoEditorApi;
