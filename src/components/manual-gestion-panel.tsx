import { useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useGetUnidadGestionQuery } from '@/modules/unidad-gestion/api/unidadGestionApi';
import { useSubirManualGestionMutation } from '@/modules/archivos/archivosApi';
import { useArchivoAutorizado } from '@/modules/archivos/useArchivoAutorizado';
import { validarArchivos, errorMensaje } from '@/modules/archivos/archivoLogic';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';
export function ManualGestionPanel() {
    const { gestionId, tienePermiso } = usePermisosGestion();
    const puedeLeer = tienePermiso('gestion.leer_manual');
    const puedeSubir = tienePermiso('gestion.gestionar_manual');
    const q = useGetUnidadGestionQuery(gestionId && (puedeLeer || puedeSubir) ? gestionId : skipToken);
    const [subir, { isLoading }] = useSubirManualGestionMutation();
    const [file, setFile] = useState<File | null>(null);
    const { descargar } = useArchivoAutorizado();
    if (!gestionId || (!puedeLeer && !puedeSubir))
        return null;
    return <section className="border rounded-xl p-4 space-y-3"><h2 className="font-semibold">Manual de la gestión</h2>
 {q.isError ? <button onClick={() => void q.refetch()}>No se pudo consultar el manual. Reintentar</button> : !q.currentData ? <p>Cargando…</p> : q.currentData.pathManual ? <><p>Manual registrado. Se conserva el documento existente.</p>{puedeLeer && <Button variant="outline" onClick={() => void descargar(`/unidades-gestion/${gestionId}/manual`, 'manual-gestion.pdf', true)}>Ver manual PDF</Button>}</> : <><p>No hay manual registrado.</p>{puedeSubir && <div className="flex flex-wrap gap-2"><input type="file" accept=".pdf" disabled={isLoading} onChange={e => setFile(e.target.files?.[0] || null)}/><Button disabled={!file || isLoading} onClick={async () => { if (!file)
        return; const error = validarArchivos([file], true); if (error) {
        toast.error(error);
        return;
    } try {
        await subir({ id: gestionId, file }).unwrap();
        setFile(null);
        toast.success('Manual registrado');
    }
    catch (e) {
        toast.error(errorMensaje(e));
    } }}>Registrar manual</Button></div>}</>}
 </section>;
}
