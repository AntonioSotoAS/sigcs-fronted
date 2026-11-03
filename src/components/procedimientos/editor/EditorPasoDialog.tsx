import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldLabel } from '@/components/ui/field';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { SelectorMiembro } from './EditorCamposProcedimiento';
import type { EditorMiembro, EditorPaso } from '@/modules/procedimiento/editor/editorLogic';

export function EditorPasoDialog({ open, onOpenChange, initial, miembros, busy, persistente, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; initial?: EditorPaso; miembros: EditorMiembro[]; busy?: boolean; persistente?: boolean; onSave: (paso: Pick<EditorPaso, 'nombre' | 'descripcion' | 'responsableId'>) => boolean | Promise<boolean> }) {
  const id = useId();
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [responsableId, setResponsableId] = useState<number | undefined>();
  useEffect(() => {
    if (!open) return;
    setNombre(initial?.nombre ?? ''); setDescripcion(initial?.descripcion ?? ''); setResponsableId(initial?.responsableId ?? initial?.responsable?.id);
  }, [open, initial]);
  const guardar = async () => {
    if (busy || !nombre.trim() || nombre.trim().length > 150) return;
    const ok = await onSave({ nombre: nombre.trim(), descripcion: descripcion.trim() || undefined, responsableId });
    if (ok) onOpenChange(false);
  };
  return <Dialog open={open} onOpenChange={(value) => { if (!busy) onOpenChange(value); }}><DialogContent>
    <DialogHeader><DialogTitle>{initial ? 'Editar actividad en borrador' : 'Agregar actividad'}</DialogTitle><DialogDescription>{persistente ? 'La actividad se guardará al confirmar este diálogo.' : 'La actividad se guardará al registrar el procedimiento.'}</DialogDescription></DialogHeader>
    <div className="space-y-4"><Field><FieldLabel htmlFor={`${id}-nombre`}>Nombre *</FieldLabel><Input id={`${id}-nombre`} maxLength={150} value={nombre} disabled={busy} onChange={(event) => setNombre(event.target.value)} /></Field>
      <SelectorMiembro value={responsableId} onChange={setResponsableId} miembros={miembros} disabled={busy} />
      <Field><FieldLabel htmlFor={`${id}-descripcion`}>Descripción</FieldLabel><Textarea id={`${id}-descripcion`} value={descripcion} disabled={busy} onChange={(event) => setDescripcion(event.target.value)} /></Field>
    </div>
    <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="button" disabled={busy || !nombre.trim()} onClick={() => void guardar()}>{busy ? 'Guardando…' : 'Confirmar actividad'}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
