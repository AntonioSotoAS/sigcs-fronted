export interface EditorMiembro {
  id: number;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
}

export interface EditorArea {
  id: number;
  nombre: string;
  activo: boolean;
  trabajadores?: EditorMiembro[];
}

export interface EditorCampos {
  nombre: string;
  areaId?: number;
  responsableId?: number;
  objetivo: string;
  descripcion: string;
  alcance: string;
  esPrincipal: boolean;
}

export interface EditorPaso {
  id?: number;
  orden: number;
  nombre: string;
  descripcion?: string;
  responsableId?: number;
  responsable?: EditorMiembro | null;
  activo?: boolean;
}

export interface EditorProcedimiento {
  id: number;
  codigo: string;
  version: string;
  nombre: string;
  objetivo?: string | null;
  descripcion?: string | null;
  alcance?: string | null;
  esPrincipal: boolean;
  activo: boolean;
  area: { id: number; nombre: string };
  responsable?: EditorMiembro | null;
  unidadGestion?: { id: number; nombre?: string } | null;
  pasos?: EditorPaso[];
  pathPdf?: string | null;
  pathFormatos?: string[] | null;
}

export const CAMPOS_INICIALES: EditorCampos = {
  nombre: '', objetivo: '', descripcion: '', alcance: '', esPrincipal: true,
};

export function leerGestionActiva(raw: string | null): { id: number; nombre: string } | null {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (typeof value !== 'object' || value === null || !('id' in value)) return null;
    if (typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0) return null;
    return { id: value.id, nombre: 'nombre' in value && typeof value.nombre === 'string' ? value.nombre : `Gestión #${value.id}` };
  } catch { return null; }
}

export function miembrosDeEstructura(areas: EditorArea[]): EditorMiembro[] {
  const miembros = new Map<number, EditorMiembro>();
  for (const area of areas.filter((item) => item.activo)) {
    for (const usuario of area.trabajadores ?? []) miembros.set(usuario.id, usuario);
  }
  return [...miembros.values()].sort((a, b) => `${a.apellidoPaterno} ${a.nombres}`.localeCompare(`${b.apellidoPaterno} ${b.nombres}`));
}

export function datosEdicion(campos: EditorCampos, areas: EditorArea[], miembros: EditorMiembro[]) {
  if (!campos.nombre.trim() || campos.nombre.trim().length > 300) throw new Error('El nombre es obligatorio y admite hasta 300 caracteres.');
  if (!areas.some((area) => area.activo && area.id === campos.areaId)) throw new Error('Selecciona un área activa de esta gestión.');
  if (campos.responsableId !== undefined && !miembros.some((usuario) => usuario.id === campos.responsableId)) throw new Error('Selecciona un responsable disponible en la gestión.');
  return {
    nombre: campos.nombre.trim(), areaId: campos.areaId!, responsableId: campos.responsableId,
    objetivo: campos.objetivo.trim(), descripcion: campos.descripcion.trim(), alcance: campos.alcance.trim(), esPrincipal: campos.esPrincipal,
  };
}

export function datosCreacion(campos: EditorCampos, gestionId: number, areas: EditorArea[], miembros: EditorMiembro[], pasos: EditorPaso[]) {
  if (!Number.isSafeInteger(gestionId) || gestionId <= 0) throw new Error('Selecciona una gestión válida.');
  return {
    ...datosEdicion(campos, areas, miembros), unidadGestionId: gestionId, version: '1.0', activo: true,
    pasos: pasos.map((paso, indice) => {
      if (!paso.nombre.trim() || paso.nombre.trim().length > 150) throw new Error('Cada actividad debe tener un nombre de hasta 150 caracteres.');
      if (paso.responsableId !== undefined && !miembros.some((usuario) => usuario.id === paso.responsableId)) throw new Error('Revisa el responsable de las actividades.');
      return { orden: indice + 1, nombre: paso.nombre.trim(), descripcion: paso.descripcion?.trim() || undefined, responsableId: paso.responsableId };
    }),
  };
}

export function validarArchivos(files: ArrayLike<{ name: string; size: number }>, tipo: 'pdf' | 'formatos'): void {
  if (files.length < 1 || files.length > (tipo === 'pdf' ? 1 : 10)) throw new Error(tipo === 'pdf' ? 'Selecciona un PDF.' : 'Selecciona entre 1 y 10 formatos.');
  for (const file of Array.from(files)) {
    if (!file.size || file.size > 10 * 1024 * 1024) throw new Error('Cada archivo debe tener contenido y pesar como máximo 10 MB.');
    if (!(tipo === 'pdf' ? /\.pdf$/i : /\.(pdf|docx|xlsx)$/i).test(file.name)) throw new Error(tipo === 'pdf' ? 'Selecciona un archivo PDF.' : 'Formatos admitidos: PDF, DOCX y XLSX.');
  }
}

export function mensajeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'object' && data !== null && 'message' in data) {
      if (typeof data.message === 'string') return data.message;
      if (Array.isArray(data.message)) return data.message.filter((item) => typeof item === 'string').join(', ');
    }
  }
  return 'No se pudo completar la operación. Revisa el mensaje del servidor y vuelve a consultar los datos.';
}
