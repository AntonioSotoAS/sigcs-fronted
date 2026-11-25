import { useRef, useState } from 'react';
import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Save, Trash2, ArrowLeft, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DocumentoCamposPanel } from '@/components/documentos/DocumentoCamposPanel';
import { useDocumentoContexto } from '@/modules/documento/editor/useDocumentoContexto';
import { useDocEditorCrearMutation } from '@/modules/documento/editor/documentoEditorApi';
import { crearBodyDocumento, validarDatosDocumento, validarArchivosDocumento, errorDocumento, type DocumentoCampos } from '@/modules/documento/editor/documentoLogic';

export function CreateDocumentoForm(props: React.ComponentProps<'form'>) {
  const navigate = useNavigate();
  const contexto = useDocumentoContexto(true);
  if (!contexto.gestion) return <Card><CardContent className="space-y-3 p-6"><p>Selecciona una gestión para registrar documentos.</p><Button type="button" onClick={() => navigate('/seleccionar-unidad')}>Seleccionar gestión</Button></CardContent></Card>;
  if (contexto.cargando) return <p className="p-6">Consultando permisos y áreas de la gestión…</p>;
  if (contexto.error) return <Card><CardContent className="space-y-3 p-6"><p>No se pudo consultar la gestión y sus áreas.</p><Button type="button" onClick={contexto.actualizar}>Reintentar</Button></CardContent></Card>;
  if (!contexto.puede('documentos.crear')) return <Card><CardContent className="p-6">No tienes permiso para crear documentos en esta gestión.</CardContent></Card>;
  if (!contexto.puede('procedimientos.leer')) return <Card><CardContent className="p-6">Necesitas procedimientos.leer para seleccionar el procedimiento al que se asociará el documento.</CardContent></Card>;
  return <CrearDocumento key={contexto.gestion.id} {...props} contexto={contexto} />;
}

function CrearDocumento({ contexto, className, ...props }: React.ComponentProps<'form'> & { contexto: ReturnType<typeof useDocumentoContexto> }) {
  const navigate = useNavigate();
  const [crear, { isLoading }] = useDocEditorCrearMutation();
  const enviando = useRef(false);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [campos, setCampos] = useState<DocumentoCampos>(() => {
    const hoy = new Date();
    return { codigo: '', nombre: '', descripcion: '', fechaDocumento: `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}` };
  });
  const [files, setFiles] = useState<File[]>([]);
  const siguiente = () => {
    try { validarDatosDocumento(campos, contexto.areas); setPaso(2); }
    catch (error) { toast.error(errorDocumento(error)); }
  };
  const seleccionarArchivos = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nuevos = [...files, ...Array.from(event.target.files ?? [])]; event.target.value = '';
    try { validarArchivosDocumento(nuevos); setFiles(nuevos); }
    catch (error) { toast.error(errorDocumento(error)); }
  };
  const registrar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (paso === 1) { siguiente(); return; }
    if (enviando.current || isLoading || !contexto.gestion || !contexto.puede('documentos.crear')) return;
    enviando.current = true;
    try {
      const body = crearBodyDocumento(campos, contexto.areas, contexto.gestion.id, files);
      await crear(body).unwrap();
      toast.success('Documento y archivos registrados.');
      navigate('/inicio/documentos', { replace: true });
    } catch (error) { toast.error(errorDocumento(error)); }
    finally { enviando.current = false; }
  };
  return <form {...props} onSubmit={registrar} className={cn('mx-auto flex w-full max-w-5xl flex-col gap-6', className)}>
    <Card><CardContent className="flex items-center gap-3 p-4 text-sm"><span className={paso === 1 ? 'font-bold text-brand-red' : 'text-muted-foreground'}>1. Datos del documento</span><ArrowRight className="h-4 w-4" /><span className={paso === 2 ? 'font-bold text-brand-red' : 'text-muted-foreground'}>2. Archivos y registro</span></CardContent></Card>
    {paso === 1 ? <Card><CardHeader><CardTitle className="text-base">Información del documento</CardTitle></CardHeader><CardContent><DocumentoCamposPanel campos={campos} onChange={setCampos} areas={contexto.areas} gestion={contexto.gestion!} puedeLeerProcedimientos={contexto.puede('procedimientos.leer')} disabled={isLoading} /></CardContent></Card> : <>
      <Card><CardHeader><CardTitle className="text-base">Archivos adjuntos</CardTitle></CardHeader><CardContent className="space-y-4"><p className="text-sm">{campos.nombre} · {contexto.gestion!.nombre}</p><Input type="file" multiple accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg" aria-label="Seleccionar archivos del documento" disabled={isLoading} onChange={seleccionarArchivos} /><p className="text-xs text-muted-foreground">PDF, DOCX, XLSX, PNG o JPEG. Entre 1 y 10 archivos, de hasta 10 MB cada uno.</p>
        {files.map((file, indice) => <div key={indice} className="flex items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{file.name}</p><p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p></div><Button type="button" variant="ghost" size="icon" disabled={isLoading} aria-label={`Quitar ${file.name}`} onClick={() => setFiles((actuales) => actuales.filter((_, posicion) => posicion !== indice))}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)}
        {!files.length && <p className="text-sm text-muted-foreground">Selecciona al menos un archivo para registrar el documento.</p>}
      </CardContent></Card>
    </>}
    <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={isLoading} onClick={() => navigate('/inicio/documentos')}>Cancelar</Button>{paso === 2 && <Button type="button" variant="outline" disabled={isLoading} onClick={() => setPaso(1)}><ArrowLeft className="mr-1 h-4 w-4" />Volver a datos</Button>}{paso === 1 ? <Button type="button" onClick={siguiente} disabled={isLoading || !contexto.areas.length}>Continuar<ArrowRight className="ml-1 h-4 w-4" /></Button> : <Button type="submit" disabled={isLoading || !files.length} className="gap-2 bg-brand-red text-white hover:bg-brand-red-dark">{isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{isLoading ? 'Registrando…' : 'Registrar documento'}</Button>}</div>
  </form>;
}
