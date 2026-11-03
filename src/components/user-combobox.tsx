import { useGetUsuariosQuery } from '@/modules/usuario/api/usuarioApi';
import { useEditorEstructuraQuery } from '@/modules/procedimiento/editor/editorApi';
import { useAdminMiembrosQuery } from '@/modules/acceso-gestion/api/administracionGestionApi';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { useAppSelector } from '@/store/hooks';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { skipToken } from '@reduxjs/toolkit/query';
export function UserCombobox({ value, onChange, disabled, globalCatalog = false }: {
    value: number | undefined;
    onChange: (id: number | undefined) => void;
    disabled?: boolean;
    globalCatalog?: boolean;
}) {
    const { gestionId, tienePermiso } = usePermisosGestion();
    const user = useAppSelector(s => s.auth.user);
    const global = esSuperadmin(user) && (globalCatalog || !gestionId);
    const usuarios = useGetUsuariosQuery(undefined, { skip: !global });
    const miembros = useAdminMiembrosQuery(gestionId && tienePermiso('gestion.miembros.administrar') ? gestionId : skipToken);
    const estructura = useEditorEstructuraQuery(gestionId && tienePermiso('procedimientos.leer') ? gestionId : skipToken);
    const mapa = new Map<number, {
        id: number;
        nombres: string;
        apellidoPaterno?: string;
    }>();
    if (global)
        for (const u of usuarios.currentData || [])
            if (u.activo)
                mapa.set(u.id, u);
    for (const m of miembros.currentData || [])
        if (m.activo && m.usuario.activo)
            mapa.set(m.usuario.id, m.usuario);
    for (const area of estructura.currentData || [])
        for (const u of area.trabajadores || [])
            mapa.set(u.id, u);
    const busy = usuarios.isFetching || miembros.isFetching || estructura.isFetching;
    return <div><select className="border rounded bg-background p-2 w-full text-sm" aria-label="Responsable" disabled={disabled || busy} value={value || ''} onChange={e => onChange(Number(e.target.value) || undefined)}><option value="">Sin responsable seleccionado</option>{value && !mapa.has(value) && <option value={value}>Responsable actual · ID {value}</option>}{[...mapa.values()].map(u => <option key={u.id} value={u.id}>{u.nombres} {u.apellidoPaterno}</option>)}</select>{(miembros.isError || estructura.isError || usuarios.isError) && <p className="text-xs" role="alert">No se pudo cargar el catálogo de responsables.</p>}</div>;
}
