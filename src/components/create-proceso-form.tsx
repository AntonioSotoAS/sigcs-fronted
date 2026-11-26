import { useRef, useState } from 'react';
import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Save, Loader2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { EditorCamposProcedimiento } from '@/components/procedimientos/editor/EditorCamposProcedimiento';
import { EditorPasoDialog } from '@/components/procedimientos/editor/EditorPasoDialog';
import { useEditorGestion } from '@/modules/procedimiento/editor/useEditorGestion';
import { useEditorCrearMutation } from '@/modules/procedimiento/editor/editorApi';
import { CAMPOS_INICIALES, datosCreacion, mensajeError, type EditorCampos, type EditorPaso } from '@/modules/procedimiento/editor/editorLogic';

export function CreateProcesoForm({ className, ...props }: React.ComponentProps<'form'>) {
  const navigate = useNavigate();
  const contexto = useEditorGestion();
  const [crear, { isLoading }] = useEditorCrearMutation();
  const enviando = useRef(false);
  const [campos, setCampos] = useState<EditorCampos>({ ...CAMPOS_INICIALES });
  const [pasos, setPasos] = useState<EditorPaso[]>([]);
  const [modal, setModal] = useState(false);
  const [indiceEditado, setIndiceEditado] = useState<number | null>(null);
  const puedeCrear = contexto.puede('procedimientos.crear') && contexto.puede('procedimientos.leer');
  const puedeAgregarPasos = contexto.puede('pasos.crear');
  const guardarPaso = (paso: Pick<EditorPaso, 'nombre' | 'descripcion' | 'responsableId'>) => {
    if (!puedeAgregarPasos || isLoading) return false;
    if (paso.responsableId !== undefined && !contexto.miembros.some((miembro) => miembro.id === paso.responsableId)) { toast.error('Selecciona un responsable disponible en esta gestión.'); return false; }
    setPasos((actuales) => indiceEditado === null ? [...actuales, { ...paso, orden: actuales.length + 1 }] : actuales.map((actual, indice) => indice === indiceEditado ? { ...paso, orden: indice + 1 } : actual));
    return true;
  };
  const registrar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enviando.current || isLoading) return;
    if (!puedeCrear || !contexto.gestion || contexto.error) { toast.error('Comprueba la gestión seleccionada y tus permisos.'); return; }
    if (pasos.length && !puedeAgregarPasos) { toast.error('Necesitas pasos.crear para registrar las actividades en borrador.'); return; }
    enviando.current = true;
    try {
      const data = datosCreacion(campos, contexto.gestion.id, contexto.areas, contexto.miembros, pasos);
      const creado = await crear(data).unwrap();
      toast.success('Procedimiento registrado. Los archivos se cargan sobre el registro creado.');
      navigate(contexto.puede('procedimientos.editar') ? `/inicio/procesos/editar/${creado.id}` : `/inicio/procesos/detalle/${creado.id}`, { replace: true });
    } catch (error) { toast.error(mensajeError(error)); }
    finally { enviando.current = false; }
  };

  if (!contexto.gestion) return <Card><CardContent className="space-y-3 p-6"><p>Selecciona una gestión para registrar un procedimiento.</p><Button type="button" onClick={() => navigate('/seleccionar-unidad')}>Seleccionar gestión</Button></CardContent></Card>;
  if (contexto.cargando) return <p className="flex items-center gap-2 p-6"><Loader2 className="h-4 w-4 animate-spin" />Consultando permisos y áreas…</p>;
  if (contexto.error) return <Card><CardContent className="space-y-3 p-6"><p>No se pudo validar la gestión o consultar su estructura.</p><Button type="button" variant="outline" onClick={contexto.actualizar}>Reintentar</Button></CardContent></Card>;
  if (!puedeCrear) return <Card><CardContent className="p-6">Necesitas permisos de lectura y creación de procedimientos en esta gestión.</CardContent></Card>;
  return <>
    <form {...props} onSubmit={registrar} className={cn('mx-auto flex w-full max-w-5xl flex-col gap-6', className)}>
      <Card><CardHeader className="border-b"><CardTitle className="text-base">1. Información general</CardTitle></CardHeader><CardContent className="space-y-5 pt-5">
        <div className="grid gap-4 md:grid-cols-2"><Field><FieldLabel>Gestión seleccionada</FieldLabel><Input aria-label="Gestión seleccionada" value={contexto.gestion.nombre} readOnly /></Field><Field><FieldLabel>Código del sistema</FieldLabel><div className="flex items-center gap-2 rounded-md border bg-muted/30 p-2 text-sm"><Sparkles className="h-4 w-4 text-brand-red" />Se genera al guardar</div></Field></div>
        <EditorCamposProcedimiento value={campos} onChange={setCampos} areas={contexto.areas} miembros={contexto.miembros} disabled={isLoading} />
        {contexto.areas.length === 0 && <p className="text-sm text-destructive">La gestión no tiene áreas activas asociadas. Configúralas antes de continuar.</p>}
      </CardContent></Card>
      <Card><CardHeader className="flex flex-row items-center justify-between gap-3"><div><CardTitle className="text-base">2. Actividades en borrador</CardTitle><p className="mt-1 text-xs text-muted-foreground">Se guardan junto con el procedimiento. Los responsables pertenecen a la estructura de esta gestión.</p></div>{puedeAgregarPasos && <Button type="button" disabled={isLoading} onClick={() => { setIndiceEditado(null); setModal(true); }}><Plus className="mr-1 h-4 w-4" />Agregar</Button>}</CardHeader><CardContent className="space-y-2">
        {!pasos.length && <p className="text-sm text-muted-foreground">No hay actividades en borrador.</p>}
        {pasos.map((paso, indice) => <div key={indice} className="flex items-center justify-between gap-3 rounded-lg border p-3"><div><p className="text-sm font-medium">{indice + 1}. {paso.nombre}</p><p className="text-xs text-muted-foreground">{contexto.miembros.find((miembro) => miembro.id === paso.responsableId)?.nombres ?? 'Sin responsable fijo'}</p></div>{puedeAgregarPasos && <div className="flex gap-1"><Button type="button" variant="ghost" size="icon" disabled={isLoading} aria-label={`Editar ${paso.nombre}`} onClick={() => { setIndiceEditado(indice); setModal(true); }}><Pencil className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" disabled={isLoading} aria-label={`Quitar ${paso.nombre} del borrador`} onClick={() => setPasos((actuales) => actuales.filter((_, posicion) => posicion !== indice).map((actual, posicion) => ({ ...actual, orden: posicion + 1 })))}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>}</div>)}
      </CardContent></Card>
      <Card><CardContent className="p-5 text-sm text-muted-foreground">El PDF y los formatos se cargan después de registrar el procedimiento, mediante sus operaciones específicas. Los archivos no se envían como rutas dentro de los datos generales.</CardContent></Card>
      <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={isLoading} onClick={() => navigate('/inicio/configuracion/procedimientos')}>Cancelar</Button><Button type="submit" disabled={isLoading || !contexto.areas.length} className="gap-2 bg-brand-red text-white hover:bg-brand-red-dark">{isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Registrar procedimiento</Button></div>
    </form>
    <EditorPasoDialog open={modal} onOpenChange={setModal} initial={indiceEditado === null ? undefined : pasos[indiceEditado]} miembros={contexto.miembros} busy={isLoading} onSave={guardarPaso} />
  </>;
}
