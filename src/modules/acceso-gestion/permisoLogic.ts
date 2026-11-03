export interface AccesoComprobable {
    usuarioId: number;
    unidadGestionId: number;
    accesoGlobal: boolean;
    permisos: string[];
}
export function accesoCoincide(acceso: AccesoComprobable | undefined, actorId: number | undefined, gestionId: number | null): boolean {
    return Boolean(acceso && actorId && gestionId && acceso.usuarioId === actorId && acceso.unidadGestionId === gestionId);
}
export function accesoPermite(acceso: AccesoComprobable | undefined, actorId: number | undefined, gestionId: number | null, codigo: string): boolean {
    return accesoCoincide(acceso, actorId, gestionId) && (acceso?.accesoGlobal === true || acceso?.permisos.includes(codigo) === true);
}
