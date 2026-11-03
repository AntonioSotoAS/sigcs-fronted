import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TareaFormModal } from '@/components/tarea-form-modal';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { useTrabajoEditarTareaMutation, useTrabajoDesactivarTareaMutation, useTrabajoDesactivarCronogramaMutation } from '@/modules/procedimiento/api/trabajoApi';
import type { TareaProcedimiento } from '@/modules/procedimiento/types';
import { errorMensaje } from '@/modules/archivos/archivoLogic';
import toast from 'react-hot-toast';
export function TareaAcciones({ tarea }: {
    tarea: TareaProcedimiento;
}) {
    const { tienePermiso } = usePermisosGestion();
    const [open, setOpen] = useState(false);
    const [edit, { isLoading: editing }] = useTrabajoEditarTareaMutation();
    const [deactivate, { isLoading: deleting }] = useTrabajoDesactivarTareaMutation();
    return <><Button size="sm" variant="outline" disabled={!tienePermiso('tareas.editar') || editing || deleting} onClick={() => setOpen(true)}>Editar</Button><Button size="sm" variant="outline" disabled={!tienePermiso('tareas.desactivar') || editing || deleting} onClick={async () => { if (!window.confirm('¿Desactivar esta tarea? Sus evidencias se conservan.'))
        return; try {
        await deactivate(tarea.id).unwrap();
        toast.success('Tarea desactivada');
    }
    catch (e) {
        toast.error(errorMensaje(e));
    } }}>Desactivar</Button><TareaFormModal open={open} onOpenChange={setOpen} initialData={{ ...tarea, responsableId: tarea.responsable?.id || tarea.responsableId }} onSave={async (d) => { await edit({ id: tarea.id, data: { nombre: d.nombre, descripcion: d.descripcion, fechaInicio: d.fechaInicio, fechaLimite: d.fechaLimite, responsableId: d.responsableId } }).unwrap(); toast.success('Tarea actualizada'); }}/></>;
}
export function CronogramaDesactivarButton({ id }: {
    id: number;
}) {
    const { tienePermiso } = usePermisosGestion();
    const [remove, { isLoading }] = useTrabajoDesactivarCronogramaMutation();
    return <Button variant="outline" size="sm" disabled={isLoading || !tienePermiso('cronogramas.desactivar') || !tienePermiso('tareas.desactivar')} onClick={async () => { if (!window.confirm('¿Desactivar este cronograma y sus tareas?'))
        return; try {
        await remove(id).unwrap();
        toast.success('Cronograma desactivado');
    }
    catch (e) {
        toast.error(errorMensaje(e));
    } }}>Desactivar cronograma</Button>;
}
