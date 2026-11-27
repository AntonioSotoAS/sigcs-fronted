import { SelectBuscable } from '@/components/ui/select-buscable';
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
    const opciones = [...mapa.values()]
        .sort((a, b) => `${a.nombres} ${a.apellidoPaterno ?? ''}`.localeCompare(`${b.nombres} ${b.apellidoPaterno ?? ''}`))
        .map(u => ({ value: String(u.id), label: `${u.nombres} ${u.apellidoPaterno ?? ''}`.trim() }));
    if (value && !mapa.has(value))
        opciones.unshift({ value: String(value), label: `Responsable actual · ID ${value}` });
    return <div className="grid gap-1">
        <SelectBuscable value={value ? String(value) : ''} onChange={v => onChange(v ? Number(v) : undefined)} opciones={opciones}
            disabled={disabled} cargando={busy} limpiable buscadorDesde={1} placeholder="Sin responsable seleccionado" placeholderBusqueda="Buscar por nombre…" textoVacio="No hay usuarios disponibles." />
        {(miembros.isError || estructura.isError || usuarios.isError) && <p className="text-xs text-destructive" role="alert">No se pudo cargar el catálogo de responsables.</p>}
    </div>;
}
