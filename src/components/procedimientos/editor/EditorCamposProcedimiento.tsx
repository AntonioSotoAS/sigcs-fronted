import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldLabel } from '@/components/ui/field';
import type { EditorArea, EditorCampos, EditorMiembro } from '@/modules/procedimiento/editor/editorLogic';
import { SelectNativo } from "@/components/ui/select-nativo"

const selectClass = 'h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50';

export function SelectorMiembro({ value, onChange, miembros, disabled, label = 'Responsable (opcional)' }: { value?: number; onChange: (id?: number) => void; miembros: EditorMiembro[]; disabled?: boolean; label?: string }) {
  const id = useId();
  const seleccionadoDisponible = miembros.some((miembro) => miembro.id === value);
  return <Field><FieldLabel htmlFor={id}>{label}</FieldLabel><SelectNativo id={id} className={selectClass} value={value === undefined ? '' : String(value)} disabled={disabled} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : undefined)}>
    <option value="">Sin responsable asignado</option>
    {value !== undefined && !seleccionadoDisponible && <option value={value}>Responsable anterior (#{value}): revisa su membresía</option>}
    {miembros.map((miembro) => <option key={miembro.id} value={miembro.id}>{miembro.nombres} {miembro.apellidoPaterno} {miembro.apellidoMaterno ?? ''}</option>)}
  </SelectNativo></Field>;
}

export function EditorCamposProcedimiento({ value, onChange, areas, miembros, disabled }: { value: EditorCampos; onChange: (value: EditorCampos) => void; areas: EditorArea[]; miembros: EditorMiembro[]; disabled?: boolean }) {
  const id = useId();
  const cambiar = <K extends keyof EditorCampos>(campo: K, dato: EditorCampos[K]) => onChange({ ...value, [campo]: dato });
  return <div className="space-y-5">
    <Field><FieldLabel htmlFor={`${id}-nombre`}>Nombre del procedimiento *</FieldLabel><Textarea id={`${id}-nombre`} required maxLength={300} rows={2} className="min-h-[60px] resize-y" value={value.nombre} disabled={disabled} onChange={(event) => cambiar('nombre', event.target.value)} /><p className="text-right text-[11px] text-muted-foreground">{value.nombre.length}/300</p></Field>
    <div className="grid gap-4 md:grid-cols-2">
      <Field><FieldLabel htmlFor={`${id}-area`}>Área de la gestión *</FieldLabel><SelectNativo id={`${id}-area`} className={selectClass} required value={value.areaId ?? ''} disabled={disabled} onChange={(event) => cambiar('areaId', event.target.value ? Number(event.target.value) : undefined)}>
        <option value="">Selecciona un área</option>
        {value.areaId !== undefined && !areas.some((area) => area.id === value.areaId) && <option value={value.areaId}>Área anterior no disponible: selecciona otra</option>}
        {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
      </SelectNativo></Field>
      <SelectorMiembro value={value.responsableId} miembros={miembros} disabled={disabled} onChange={(dato) => cambiar('responsableId', dato)} />
    </div>
    <Field><FieldLabel htmlFor={`${id}-objetivo`}>Objetivo</FieldLabel><Textarea id={`${id}-objetivo`} value={value.objetivo} disabled={disabled} onChange={(event) => cambiar('objetivo', event.target.value)} /></Field>
    <Field><FieldLabel htmlFor={`${id}-descripcion`}>Descripción</FieldLabel><Textarea id={`${id}-descripcion`} value={value.descripcion} disabled={disabled} onChange={(event) => cambiar('descripcion', event.target.value)} /></Field>
    <Field><FieldLabel htmlFor={`${id}-alcance`}>Alcance</FieldLabel><Textarea id={`${id}-alcance`} value={value.alcance} disabled={disabled} onChange={(event) => cambiar('alcance', event.target.value)} /></Field>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value.esPrincipal} disabled={disabled} onChange={(event) => cambiar('esPrincipal', event.target.checked)} /> Versión principal de este código</label>
  </div>;
}
