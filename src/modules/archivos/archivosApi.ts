import { baseApi } from '@/store/api/baseApi';
import { endpointArchivoValido } from './archivoLogic';
export const archivosApi = baseApi.injectEndpoints({
    endpoints: b => ({
        archivoProtegido: b.mutation<string, {
            url: string;
            gestionId: number | null;
            pdf?: boolean;
        }>({
            async queryFn({ url, gestionId, pdf }, _api, _extra, query) {
                if (!endpointArchivoValido(url))
                    return { error: { status: 400, data: { message: 'Referencia de archivo inválida.' } } };
                const r = await query({ url, headers: gestionId ? { 'x-unidad-gestion-id': String(gestionId) } : undefined,
                    responseHandler: async (response) => response.ok ? response.blob() : response.json().catch(() => ({ message: 'No se pudo descargar el archivo.' })) });
                if (r.error)
                    return { error: r.error };
                if (!(r.data instanceof Blob))
                    return { error: { status: 502, data: { message: 'El servidor no devolvió un archivo.' } } };
                const blob = r.data;
                const esPdf = pdf || (await blob.slice(0, 5).text()).startsWith('%PDF-');
                return { data: URL.createObjectURL(esPdf ? new Blob([blob], { type: 'application/pdf' }) : blob) };
            },
        }),
        subirManualGestion: b.mutation<unknown, {
            id: number;
            file: File;
        }>({
            query: ({ id, file }) => { const body = new FormData(); body.append('file', file); return { url: `/unidades-gestion/${id}/manual`, method: 'POST', body }; },
            invalidatesTags: ['UnidadGestion'],
        }),
        subirEvidenciaTarea: b.mutation<unknown, {
            id: number;
            gestionId: number;
            files: File[];
        }>({
            query: ({ id, gestionId, files }) => { const body = new FormData(); files.forEach(f => body.append('files', f)); return { url: `/procedimiento/tareas/${id}/evidencia`, method: 'POST', headers: { 'x-unidad-gestion-id': String(gestionId) }, body }; },
            invalidatesTags: ['Proceso'],
        }),
    }),
});
export const { useArchivoProtegidoMutation, useSubirManualGestionMutation, useSubirEvidenciaTareaMutation } = archivosApi;
