import { useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useGetProcedimientosQuery, useGetProcedimientoQuery } from '@/modules/procedimiento/api/procedimientoApi';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Procedimiento } from '@/modules/procedimiento/types';
import { SelectNativo } from "@/components/ui/select-nativo"
interface Props {
    value?: number;
    onChange?: (value?: number) => void;
    disabled?: boolean;
    className?: string;
    placeholder?: string;
    areaId?: number;
    onlyPrincipal?: boolean;
}
export function ProcedimientoCombobox({ value, onChange, disabled, className, placeholder = 'Seleccionar procedimiento…', areaId, onlyPrincipal = false }: Props) {
    const { gestionId, tienePermiso } = usePermisosGestion();
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const puede = tienePermiso('procedimientos.leer');
    const q = useGetProcedimientosQuery(gestionId && puede ? { unidadGestionId: gestionId, soloPrincipales: true, areaId, search: search.trim() || undefined, page, limit: 20 } : skipToken);
    const selected = useGetProcedimientoQuery(value && puede ? value : skipToken);
    const items: Procedimiento[] = q.currentData?.items || [];
    const elegido = selected.currentData && selected.currentData.unidadGestion?.id === gestionId ? selected.currentData : undefined;
    const opciones = items.filter(p => !onlyPrincipal || p.esPrincipal);
    if (elegido && !opciones.some(p => p.id === elegido.id) && (!areaId || elegido.area?.id === areaId))
        opciones.unshift(elegido);
    return <div className={className}><Input aria-label="Buscar procedimiento" disabled={disabled || !puede} placeholder="Buscar por código o nombre" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/>
 <SelectNativo aria-label="Procedimiento" className="w-full border rounded bg-background p-2 mt-2 text-sm" disabled={disabled || !puede || q.isFetching} value={value || ''} onChange={e => onChange?.(Number(e.target.value) || undefined)}><option value="">{placeholder}</option>{opciones.map(p => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}</SelectNativo>
 {q.isError ? <button type="button" onClick={() => void q.refetch()}>Error al consultar. Reintentar</button> : <div className="flex gap-2 items-center text-xs mt-2"><Button type="button" variant="outline" size="sm" disabled={disabled || page <= 1 || q.isFetching} onClick={() => setPage(p => p - 1)}>Anterior</Button><span>{page} / {q.currentData?.totalPages || 1}</span><Button type="button" variant="outline" size="sm" disabled={disabled || page >= (q.currentData?.totalPages || 1) || q.isFetching} onClick={() => setPage(p => p + 1)}>Siguiente</Button></div>}
 {!puede && <p className="text-xs">Necesitas acceso de lectura a procedimientos.</p>}</div>;
}
export const ProcesoCombobox = ProcedimientoCombobox;
