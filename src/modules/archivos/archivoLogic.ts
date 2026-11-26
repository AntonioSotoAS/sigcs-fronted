export function gestionActivaId(): number | null {
    try {
        const id: unknown = JSON.parse(localStorage.getItem('active_unidad_gestion') || 'null')?.id;
        return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
    }
    catch {
        return null;
    }
}
export function errorMensaje(error: unknown): string {
    const e = error as {
        data?: {
            message?: unknown;
        };
        message?: string;
    };
    const message = e?.data?.message;
    return Array.isArray(message) ? message.join('. ') : typeof message === 'string' ? message : e?.message || 'No se pudo completar la operación. Revisa tu acceso y vuelve a intentar.';
}
export function validarArchivos(files: File[], pdf = false): string | null {
    if (!files.length || files.length > (pdf ? 1 : 10))
        return pdf ? 'Selecciona un PDF.' : 'Selecciona entre 1 y 10 archivos.';
    if (files.some(f => !f.size || f.size > 10 * 1024 * 1024))
        return 'Cada archivo debe tener contenido y pesar hasta 10 MB.';
    const ext = pdf ? /\.pdf$/i : /\.(pdf|docx|xlsx|png|jpe?g)$/i;
    return files.some(f => !ext.test(f.name)) ? 'Formato no admitido.' : null;
}
export function endpointArchivoValido(url: string): boolean {
    return /^\/procedimiento\/(?:[1-9]\d*\/(?:pdf|formatos\/\d+)|tareas\/[1-9]\d*\/evidencias\/\d+)$/.test(url)
        || /^\/unidades-gestion\/[1-9]\d*\/manual$/.test(url)
        || /^\/documentos\/[1-9]\d*\/archivos\/\d+$/.test(url)
        // PDF firmado digitalmente de un formato (Firma PJ)
        || /^\/formatos-digitales\/registros\/[1-9]\d*\/pdf$/.test(url)
        || /^\/formatos-historicos\/[1-9]\d*\/pdf$/.test(url);
}
