export interface DocumentoCampos {
    codigo: string;
    nombre: string;
    areaId?: number;
    procedimientoId?: number;
    tipoDocumentoId?: number;
    responsableId?: number;
    descripcion: string;
    fechaDocumento: string;
}
export interface DocumentoArea {
    id: number;
    nombre: string;
    activo: boolean;
}
export interface DocumentoResponsable {
    id: number;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno?: string;
    username: string;
}
export interface DocumentoProcedimiento {
    id: number;
    codigo: string;
    nombre: string;
    version?: string;
    activo: boolean;
    area?: {
        id: number;
    };
    unidadGestion?: {
        id: number;
    };
}
export interface DocumentoRegistro {
    id: number;
    codigo: string;
    nombre: string;
    descripcion?: string | null;
    fechaDocumento?: string | null;
    activo: boolean;
    unidadGestionRel?: {
        id: number;
        nombre: string;
    } | null;
    area: {
        id: number;
        nombre: string;
    };
    procedimiento: DocumentoProcedimiento;
    responsable?: DocumentoResponsable | null;
    tipoDocumento?: {
        id: number;
        nombre: string;
    } | null;
    pathArchivos?: string[] | null;
}
export function gestionDocumentoActiva(raw: string | null): {
    id: number;
    nombre: string;
} | null {
    try {
        const value: unknown = raw ? JSON.parse(raw) : null;
        if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0)
            return null;
        return { id: value.id, nombre: 'nombre' in value && typeof value.nombre === 'string' ? value.nombre : `Gestión #${value.id}` };
    }
    catch {
        return null;
    }
}
export function validarDatosDocumento(campos: DocumentoCampos, areas: DocumentoArea[]) {
    if (!campos.nombre.trim() || campos.nombre.trim().length > 255)
        throw new Error('El nombre es obligatorio y admite hasta 255 caracteres.');
    if (!areas.some((area) => area.id === campos.areaId && area.activo))
        throw new Error('Selecciona un área activa de esta gestión.');
    for (const id of [campos.procedimientoId, campos.tipoDocumentoId, campos.responsableId])
        if (id !== undefined && (!Number.isSafeInteger(id) || id <= 0))
            throw new Error('Los identificadores seleccionados no son válidos.');
    if (campos.procedimientoId === undefined)
        throw new Error('Selecciona un procedimiento del área.');
    if (campos.fechaDocumento && (!/^\d{4}-\d{2}-\d{2}$/.test(campos.fechaDocumento) || Number.isNaN(Date.parse(campos.fechaDocumento)) || new Date(`${campos.fechaDocumento}T00:00:00Z`).toISOString().slice(0, 10) !== campos.fechaDocumento))
        throw new Error('Selecciona una fecha válida.');
    return { nombre: campos.nombre.trim(), areaId: campos.areaId!, procedimientoId: campos.procedimientoId, tipoDocumentoId: campos.tipoDocumentoId, responsableId: campos.responsableId, descripcion: campos.descripcion.trim(), fechaDocumento: campos.fechaDocumento || undefined };
}
export function validarArchivosDocumento(files: ArrayLike<{
    name: string;
    size: number;
}>) {
    if (files.length < 1 || files.length > 10)
        throw new Error('Adjunta entre 1 y 10 archivos.');
    for (const file of Array.from(files)) {
        if (!file.size || file.size > 10 * 1024 * 1024)
            throw new Error('Cada archivo debe tener contenido y pesar como máximo 10 MB.');
        if (!/\.(pdf|docx|xlsx|png|jpe?g)$/i.test(file.name))
            throw new Error('Tipos admitidos: PDF, DOCX, XLSX, PNG y JPEG.');
    }
}
export function crearBodyDocumento(campos: DocumentoCampos, areas: DocumentoArea[], gestionId: number, files: File[]): FormData {
    if (!Number.isSafeInteger(gestionId) || gestionId <= 0)
        throw new Error('Selecciona una gestión válida.');
    const datos = validarDatosDocumento(campos, areas);
    validarArchivosDocumento(files);
    const body = new FormData();
    body.append('unidadGestionId', String(gestionId));
    for (const [key, value] of Object.entries(datos))
        if (value !== undefined)
            body.append(key, String(value));
    files.forEach((file) => body.append('files', file));
    return body;
}
export function editarDatosDocumento(campos: DocumentoCampos, areas: DocumentoArea[], original: DocumentoRegistro) {
    const datos = validarDatosDocumento(campos, areas);
    if (!campos.codigo.trim() || campos.codigo.trim().length > 50)
        throw new Error('El código es obligatorio y admite hasta 50 caracteres.');
    if (original.responsable && datos.responsableId === undefined)
        throw new Error('Conserva o selecciona otro responsable. El backend todavía no permite quitar esta asignación.');
    if (original.tipoDocumento && datos.tipoDocumentoId === undefined)
        throw new Error('Conserva o selecciona otro tipo de documento.');
    if (original.fechaDocumento && !datos.fechaDocumento)
        throw new Error('Conserva o selecciona una fecha.');
    return { ...datos, codigo: campos.codigo.trim() };
}
export function camposDeDocumento(documento: DocumentoRegistro): DocumentoCampos {
    let fechaDocumento = '';
    if (documento.fechaDocumento) {
        const date = new Date(documento.fechaDocumento);
        if (!Number.isNaN(date.getTime()))
            fechaDocumento = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }
    return { codigo: documento.codigo, nombre: documento.nombre, areaId: documento.area.id, procedimientoId: documento.procedimiento?.id, tipoDocumentoId: documento.tipoDocumento?.id, responsableId: documento.responsable?.id, descripcion: documento.descripcion ?? '', fechaDocumento };
}
export function errorDocumento(error: unknown): string {
    if (error instanceof Error)
        return error.message;
    if (error && typeof error === 'object' && 'data' in error && error.data && typeof error.data === 'object' && 'message' in error.data) {
        const message = error.data.message;
        if (typeof message === 'string')
            return message;
        if (Array.isArray(message))
            return message.filter((item) => typeof item === 'string').join(', ');
    }
    return 'No se pudo completar la operación. Comprueba tu conexión y los permisos.';
}
