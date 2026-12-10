import { useId, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { TipoDocumentoCombobox } from '@/components/tipo-documento-combobox';
import { useDocEditorProcedimientosQuery, useDocEditorResponsablesQuery } from '@/modules/documento/editor/documentoEditorApi';
import type { DocumentoArea, DocumentoCampos, DocumentoProcedimiento, DocumentoResponsable } from '@/modules/documento/editor/documentoLogic';
import { SelectNativo } from "@/components/ui/select-nativo"
import { DatePicker } from "@/components/ui/date-picker"
const selectClass = 'h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50';
function ProcedimientoSelector({ gestionId, areaId, value, onChange, disabled, puedeLeer, inicial }: {
  gestionId: number;
  areaId?: number;
  value?: number;
  onChange: (id?: number) => void;
  disabled?: boolean;
  puedeLeer: boolean;
  inicial?: DocumentoProcedimiento;
}) {
  const id = useId();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { currentData: datos, isFetching, isError, refetch } = useDocEditorProcedimientosQuery(areaId && puedeLeer ? { unidadGestionId: gestionId, areaId, page, search } : skipToken);
  const opciones = (datos?.items ?? []).filter((item) => item.activo && item.area?.id === areaId && item.unidadGestion?.id === gestionId);
  const fueraDePagina = value !== undefined && !opciones.some((item) => item.id === value);
  return <Field><FieldLabel htmlFor={id}>Procedimiento del área *</FieldLabel>
    <Input aria-label="Buscar procedimiento" placeholder="Buscar por código o nombre…" value={search} disabled={disabled || !areaId || !puedeLeer} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
    <SelectNativo id={id} className={selectClass} value={value ?? ''} disabled={disabled || !areaId || !puedeLeer || isFetching || isError} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : undefined)}>
      <option value="">Selecciona un procedimiento</option>
      {fueraDePagina && <option value={value}>{inicial?.id === value ? `${inicial.codigo} — ${inicial.nombre}` : `Procedimiento seleccionado (#${value})`}</option>}
      {opciones.map((item) => <option key={item.id} value={item.id}>{item.codigo} — {item.nombre}{item.version ? ` · v${item.version}` : ''}</option>)}
    </SelectNativo>
    {!puedeLeer ? <p className="text-xs text-muted-foreground">Para cambiar el procedimiento necesitas procedimientos.leer.</p> : isError ? <button type="button" className="text-sm underline" onClick={() => void refetch()}>No se pudieron cargar los procedimientos. Reintentar</button> : isFetching ? <p className="text-xs text-muted-foreground">Consultando procedimientos…</p> : areaId && !opciones.length && <p className="text-xs text-muted-foreground">No hay coincidencias en esta página.</p>}
    {areaId && puedeLeer && <div className="flex items-center gap-2"><Button type="button" variant="outline" size="sm" disabled={disabled || isFetching || page <= 1} onClick={() => setPage((valor) => valor - 1)}>Anterior</Button><span className="text-xs">Página {page}</span><Button type="button" variant="outline" size="sm" disabled={disabled || isFetching || isError || !datos || page >= datos.totalPages} onClick={() => setPage((valor) => valor + 1)}>Siguiente</Button></div>}
  </Field>;
}
function ResponsableSelector({ gestionId, value, onChange, disabled, inicial }: {
  gestionId: number;
  value?: number;
  onChange: (id?: number) => void;
  disabled?: boolean;
  inicial?: DocumentoResponsable | null;
}) {
  const id = useId();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const queryArg =
    typeof gestionId === 'number' && Number.isSafeInteger(gestionId) && gestionId > 0
      ? { unidadGestionId: gestionId, page, search }
      : skipToken;
  const { currentData: datos, isFetching, isError, refetch } = useDocEditorResponsablesQuery(queryArg);
  const opciones = datos?.items ?? [];
  return <Field><FieldLabel htmlFor={id}>Responsable (opcional)</FieldLabel><Input aria-label="Buscar responsable" placeholder="Buscar miembro de la gestión…" value={search} disabled={disabled} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
    <SelectNativo id={id} className={selectClass} value={value ?? ''} disabled={disabled || isFetching || isError} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : undefined)}><option value="">Sin responsable asignado</option>
      {value !== undefined && !opciones.some((item) => item.id === value) && <option value={value}>{inicial?.id === value ? `${inicial.nombres} ${inicial.apellidoPaterno}` : `Responsable seleccionado (#${value})`}</option>}
      {opciones.map((item) => <option key={item.id} value={item.id}>{item.nombres} {item.apellidoPaterno} ({item.username})</option>)}
    </SelectNativo>
    {isError ? (
      <div className="flex items-center gap-2 text-xs text-destructive">
        <span>No se pudieron cargar los responsables.</span>
        <button type="button" className="font-medium underline hover:text-destructive/80" onClick={() => void refetch()}>
          Reintentar
        </button>
      </div>
    ) : isFetching ? (
      <p className="text-xs text-muted-foreground">Consultando miembros…</p>
    ) : !opciones.length && (
      <p className="text-xs text-muted-foreground">No hay coincidencias para esta búsqueda.</p>
    )}
    <div className="flex items-center gap-2"><Button type="button" variant="outline" size="sm" disabled={disabled || isFetching || page <= 1} onClick={() => setPage((valor) => valor - 1)}>Anterior</Button><span className="text-xs">Página {page}</span><Button type="button" variant="outline" size="sm" disabled={disabled || isFetching || isError || !datos || page >= datos.totalPages} onClick={() => setPage((valor) => valor + 1)}>Siguiente</Button></div>
  </Field>;
}
export function DocumentoCamposPanel({ campos, onChange, areas, gestion, puedeLeerProcedimientos, disabled, editar, procedimientoInicial, responsableInicial }: {
  campos: DocumentoCampos;
  onChange: (campos: DocumentoCampos) => void;
  areas: DocumentoArea[];
  gestion: {
    id: number;
    nombre: string;
  };
  puedeLeerProcedimientos: boolean;
  disabled?: boolean;
  editar?: boolean;
  procedimientoInicial?: DocumentoProcedimiento;
  responsableInicial?: DocumentoResponsable | null;
}) {
  const id = useId();
  return <div className="space-y-5">
    <div className="grid gap-4 md:grid-cols-2"><Field><FieldLabel htmlFor={`${id}-gestion`}>Gestión propietaria</FieldLabel><Input id={`${id}-gestion`} value={gestion.nombre} readOnly /></Field>{editar ? <Field><FieldLabel htmlFor={`${id}-codigo`}>Código *</FieldLabel><Input id={`${id}-codigo`} maxLength={50} required value={campos.codigo} disabled={disabled} onChange={(event) => onChange({ ...campos, codigo: event.target.value })} /></Field> : <Field><FieldLabel>Código</FieldLabel><p className="rounded-md border bg-muted/30 p-2 text-sm">Se genera al registrar el documento.</p></Field>}</div>
    <Field><FieldLabel htmlFor={`${id}-nombre`}>Nombre del documento *</FieldLabel><Input id={`${id}-nombre`} maxLength={255} required value={campos.nombre} disabled={disabled} onChange={(event) => onChange({ ...campos, nombre: event.target.value })} /></Field>
    <div className="grid gap-4 md:grid-cols-2"><Field><FieldLabel htmlFor={`${id}-area`}>Área *</FieldLabel><SelectNativo id={`${id}-area`} className={selectClass} required value={campos.areaId ?? ''} disabled={disabled || !puedeLeerProcedimientos} onChange={(event) => onChange({ ...campos, areaId: event.target.value ? Number(event.target.value) : undefined, procedimientoId: undefined })}><option value="">Selecciona un área</option>{campos.areaId !== undefined && !areas.some((area) => area.id === campos.areaId) && <option value={campos.areaId}>Área anterior no disponible: selecciona otra</option>}{areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}</SelectNativo></Field><Field><FieldLabel>Tipo de documento</FieldLabel><TipoDocumentoCombobox value={campos.tipoDocumentoId} onChange={(tipoDocumentoId) => onChange({ ...campos, tipoDocumentoId })} disabled={disabled} /></Field></div>
    <ProcedimientoSelector key={`${gestion.id}:${campos.areaId}`} gestionId={gestion.id} areaId={campos.areaId} value={campos.procedimientoId} onChange={(procedimientoId) => onChange({ ...campos, procedimientoId })} puedeLeer={puedeLeerProcedimientos} disabled={disabled} inicial={procedimientoInicial} />
    <ResponsableSelector gestionId={gestion.id} value={campos.responsableId} onChange={(responsableId) => onChange({ ...campos, responsableId })} disabled={disabled} inicial={responsableInicial} />
    <Field><FieldLabel htmlFor={`${id}-fecha`}>Fecha del documento</FieldLabel><DatePicker aria-label="Fecha del documento" value={campos.fechaDocumento} disabled={disabled} onChange={(v) => onChange({ ...campos, fechaDocumento: v })} /></Field>
    <Field><FieldLabel htmlFor={`${id}-descripcion`}>Descripción</FieldLabel><Textarea id={`${id}-descripcion`} value={campos.descripcion} disabled={disabled} onChange={(event) => onChange({ ...campos, descripcion: event.target.value })} /></Field>
  </div>;
}
