import { useRef, useState } from 'react';
import type React from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { EditorCamposProcedimiento } from '@/components/procedimientos/editor/EditorCamposProcedimiento';
import { EditorPasoDialog } from '@/components/procedimientos/editor/EditorPasoDialog';
import { EditorArchivosProcedimiento } from '@/components/procedimientos/editor/EditorArchivosProcedimiento';
import { NuevaVersionButton, HistorialVersiones, AvisoVersionHistorica } from '@/components/procedimientos/VersionesProcedimiento';
import { FormatosDigitalesPanel } from '@/components/procedimientos/FormatosDigitalesPanel';
import { FormatosHistoricosPanel } from '@/components/procedimientos/FormatosHistoricosPanel';
import { useEditorGestion } from '@/modules/procedimiento/editor/useEditorGestion';
import { useEditorProcedimientoQuery, useEditorGuardarMutation, useEditorAgregarPasoMutation, useEditorDesactivarPasoMutation } from '@/modules/procedimiento/editor/editorApi';
import { datosEdicion, mensajeError, type EditorCampos, type EditorPaso, type EditorProcedimiento } from '@/modules/procedimiento/editor/editorLogic';

interface EditProcesoFormProps extends React.ComponentProps<'form'> { procesoId: number }

export function EditProcesoForm({ procesoId, ...props }: EditProcesoFormProps) {
  const navigate = useNavigate();
  const contexto = useEditorGestion();
  const { currentData: proceso, isFetching, isError, refetch } = useEditorProcedimientoQuery(contexto.puede('procedimientos.leer') && Number.isSafeInteger(procesoId) && procesoId > 0 ? procesoId : skipToken, { refetchOnMountOrArgChange: true });
  if (!contexto.gestion) return <Card><CardContent className="space-y-3 p-6"><p>Selecciona la gestión propietaria del procedimiento.</p><Button onClick={() => navigate('/seleccionar-unidad')}>Seleccionar gestión</Button></CardContent></Card>;
  if (contexto.cargando) return <p className="p-6">Validando gestión y permisos…</p>;
  if (contexto.error) return <Card><CardContent className="space-y-3 p-6"><p>No se pudo consultar el contexto de edición.</p><Button onClick={contexto.actualizar}>Reintentar</Button></CardContent></Card>;
  if (!contexto.puede('procedimientos.leer') || !contexto.puede('procedimientos.editar')) return <Card><CardContent className="p-6">Necesitas permisos de lectura y edición en esta gestión.</CardContent></Card>;
  if (isError) return <Card><CardContent className="space-y-3 p-6"><p>No se pudo consultar el procedimiento o no tienes acceso.</p><Button onClick={() => void refetch()}>Reintentar</Button></CardContent></Card>;
  if (!proceso) return <p className="p-6">Cargando procedimiento…</p>;
  if (proceso.unidadGestion?.id !== contexto.gestion.id) return <Card><CardContent className="space-y-3 p-6"><p>Este procedimiento pertenece a otra gestión. Selecciona su gestión antes de editarlo.</p><Button onClick={() => navigate('/seleccionar-unidad')}>Seleccionar gestión</Button></CardContent></Card>;
  return <EditorCargado key={`${proceso.id}:${contexto.gestion.id}`} {...props} proceso={proceso} contexto={contexto} actualizando={isFetching} />;
}

function EditorCargado({ proceso, contexto, actualizando, className, ...props }: React.ComponentProps<'form'> & { proceso: EditorProcedimiento; contexto: ReturnType<typeof useEditorGestion>; actualizando: boolean }) {
  const navigate = useNavigate();
  const [campos, setCampos] = useState<EditorCampos>(() => ({ nombre: proceso.nombre, areaId: proceso.area.id, responsableId: proceso.responsable?.id, objetivo: proceso.objetivo ?? '', descripcion: proceso.descripcion ?? '', alcance: proceso.alcance ?? '', esPrincipal: proceso.esPrincipal }));
  const [guardar, guardadoState] = useEditorGuardarMutation();
  const [agregarPaso, agregadoState] = useEditorAgregarPasoMutation();
  const [desactivarPaso, desactivadoState] = useEditorDesactivarPasoMutation();
  const [modal, setModal] = useState(false);
  const enviando = useRef(false);
  const busy = guardadoState.isLoading || agregadoState.isLoading || desactivadoState.isLoading || actualizando;
  const pasos = [...(proceso.pasos ?? [])].filter((paso) => paso.activo !== false).sort((a, b) => a.orden - b.orden);
  const registrarDatos = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enviando.current || busy || !contexto.puede('procedimientos.editar')) return;
    enviando.current = true;
    try {
      if (proceso.responsable && campos.responsableId === undefined) throw new Error('Selecciona un responsable. Quitar una asignación todavía no está habilitado por el backend.');
      const data = datosEdicion(campos, contexto.areas, contexto.miembros);
      await guardar({ id: proceso.id, data }).unwrap();
      toast.success('Datos generales guardados.');
    } catch (error) { toast.error(mensajeError(error)); }
    finally { enviando.current = false; }
  };
  const registrarPaso = async (paso: Pick<EditorPaso, 'nombre' | 'descripcion' | 'responsableId'>) => {
    if (busy || !contexto.puede('pasos.crear')) return false;
    try {
      if (paso.responsableId !== undefined && !contexto.miembros.some((miembro) => miembro.id === paso.responsableId)) throw new Error('Selecciona un responsable de esta gestión.');
      const orden = Math.max(0, ...pasos.map((actual) => actual.orden)) + 1;
      await agregarPaso({ id: proceso.id, paso: { ...paso, orden } }).unwrap();
      toast.success('Actividad registrada.'); return true;
    } catch (error) { toast.error(mensajeError(error)); return false; }
  };
  const quitarPaso = async (paso: EditorPaso) => {
    if (!paso.id || busy || !contexto.puede('pasos.desactivar')) return;
    if (!window.confirm(`¿Desactivar la actividad «${paso.nombre}»? Se conservará su registro histórico.`)) return;
    try { await desactivarPaso({ id: proceso.id, pasoId: paso.id }).unwrap(); toast.success('Actividad desactivada.'); }
    catch (error) { toast.error(mensajeError(error)); }
  };
  return <div className={cn('mx-auto flex w-full max-w-5xl flex-col gap-6', className)}>
    <AvisoVersionHistorica procedimiento={proceso} modo="editar" />
    <form {...props} onSubmit={registrarDatos}>
      <Card><CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b"><div><CardTitle className="text-base">Información general del procedimiento</CardTitle><p className="mt-1 text-xs text-muted-foreground">Versión <strong className="font-mono text-foreground">{proceso.version}</strong> · {proceso.esPrincipal === false ? 'histórica' : 'vigente'}. Si el procedimiento cambió, crea una nueva versión para conservar el PDF y los formatos actuales.</p></div><NuevaVersionButton procedimiento={proceso} /></CardHeader><CardContent className="space-y-5 pt-5">
        <div className="grid gap-4 md:grid-cols-3"><div><label className="text-sm font-medium">Código</label><Input aria-label="Código del procedimiento" value={proceso.codigo} readOnly /></div><div><label className="text-sm font-medium">Versión</label><Input aria-label="Versión del procedimiento" value={proceso.version} readOnly /></div><div><label className="text-sm font-medium">Gestión propietaria</label><Input aria-label="Gestión propietaria" value={contexto.gestion!.nombre} readOnly /></div></div>
        <EditorCamposProcedimiento value={campos} onChange={setCampos} areas={contexto.areas} miembros={contexto.miembros} disabled={busy} />
        <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={busy} onClick={() => navigate('/inicio/configuracion/procedimientos')}>Volver a procedimientos</Button><Button type="submit" disabled={busy} className="gap-2 bg-brand-red text-white hover:bg-brand-red-dark">{guardadoState.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Guardar datos generales</Button></div>
      </CardContent></Card>
    </form>
    <Card><CardHeader className="flex flex-row items-center justify-between gap-3"><div><CardTitle className="text-base">Actividades registradas ({pasos.length})</CardTitle><p className="mt-1 text-xs text-muted-foreground">Agregar o desactivar una actividad se guarda inmediatamente. Los cambios no renumeran el historial.</p></div>{contexto.puede('pasos.crear') && <Button type="button" disabled={busy} onClick={() => setModal(true)}><Plus className="mr-1 h-4 w-4" />Agregar actividad</Button>}</CardHeader><CardContent className="space-y-2">
      {!pasos.length && <p className="text-sm text-muted-foreground">No hay actividades activas.</p>}
      {pasos.map((paso) => <div key={paso.id ?? paso.orden} className="flex items-center justify-between gap-3 rounded-lg border p-3"><div><p className="text-sm font-medium">{paso.orden}. {paso.nombre}</p><p className="text-xs text-muted-foreground">{paso.responsable ? `${paso.responsable.nombres} ${paso.responsable.apellidoPaterno}` : 'Sin responsable fijo'}</p>{paso.descripcion && <p className="mt-1 text-xs text-muted-foreground">{paso.descripcion}</p>}</div>{contexto.puede('pasos.desactivar') && <Button type="button" variant="ghost" size="icon" disabled={busy} aria-label={`Desactivar ${paso.nombre}`} onClick={() => void quitarPaso(paso)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}</div>)}
    </CardContent></Card>
    <EditorPasoDialog open={modal} onOpenChange={setModal} miembros={contexto.miembros} busy={busy} persistente onSave={registrarPaso} />
    <EditorArchivosProcedimiento procedimiento={proceso} puedeGestionar={contexto.puede('procedimientos.gestionar_archivos')} disabled={busy} />
    <FormatosDigitalesPanel procedimiento={proceso} puedeEditar={contexto.puede('procedimientos.editar')} />
    <FormatosHistoricosPanel procedimiento={proceso} puedeSubir={contexto.puede('procedimientos.editar')} />
    <HistorialVersiones procedimiento={proceso} modo="editar" />
  </div>;
}
