import { useRef, useState } from 'react';
import type React from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useNavigate } from 'react-router-dom';
import { Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DocumentoCamposPanel } from '@/components/documentos/DocumentoCamposPanel';
import { DocumentoDescargaButton } from '@/components/documentos/DocumentoDescargaButton';
import { useDocumentoContexto } from '@/modules/documento/editor/useDocumentoContexto';
import { useDocEditorRegistroQuery, useDocEditorGuardarMutation } from '@/modules/documento/editor/documentoEditorApi';
import { camposDeDocumento, editarDatosDocumento, errorDocumento, type DocumentoRegistro } from '@/modules/documento/editor/documentoLogic';

interface Props extends React.ComponentProps<'form'> { documentoId: number }

export function EditDocumentoForm({ documentoId, ...props }: Props) {
  const navigate = useNavigate();
  const contexto = useDocumentoContexto(true);
  const { currentData: documento, isFetching, isError, refetch } = useDocEditorRegistroQuery(contexto.puede('documentos.leer') && Number.isSafeInteger(documentoId) && documentoId > 0 ? documentoId : skipToken, { refetchOnMountOrArgChange: true });
  if (!contexto.gestion) return <Card><CardContent className="space-y-3 p-6"><p>Selecciona la gestión del documento.</p><Button type="button" onClick={() => navigate('/seleccionar-unidad')}>Seleccionar gestión</Button></CardContent></Card>;
  if (contexto.cargando) return <p className="p-6">Validando permisos y áreas…</p>;
  if (contexto.error) return <Card><CardContent className="space-y-3 p-6"><p>No se pudo validar el contexto de edición.</p><Button onClick={contexto.actualizar}>Reintentar</Button></CardContent></Card>;
  if (!contexto.puede('documentos.leer') || !contexto.puede('documentos.editar')) return <Card><CardContent className="p-6">Necesitas permisos de lectura y edición de documentos.</CardContent></Card>;
  if (isError) return <Card><CardContent className="space-y-3 p-6"><p>No se pudo consultar el documento o no tienes acceso.</p><Button onClick={() => void refetch()}>Reintentar</Button></CardContent></Card>;
  if (!documento) return <p className="p-6">Consultando documento…</p>;
  if (documento.unidadGestionRel?.id !== contexto.gestion.id) return <Card><CardContent className="space-y-3 p-6"><p>Selecciona la gestión propietaria antes de editar el documento.</p><Button onClick={() => navigate('/seleccionar-unidad')}>Seleccionar gestión</Button></CardContent></Card>;
  return <EditarDocumento key={`${documento.id}:${contexto.gestion.id}`} {...props} documento={documento} contexto={contexto} actualizando={isFetching} />;
}

function EditarDocumento({ documento, contexto, actualizando, className, ...props }: React.ComponentProps<'form'> & { documento: DocumentoRegistro; contexto: ReturnType<typeof useDocumentoContexto>; actualizando: boolean }) {
  const navigate = useNavigate();
  const [campos, setCampos] = useState(() => camposDeDocumento(documento));
  const [guardar, { isLoading }] = useDocEditorGuardarMutation();
  const enviando = useRef(false);
  const registrar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enviando.current || isLoading || actualizando || !contexto.puede('documentos.editar')) return;
    enviando.current = true;
    try {
      const data = editarDatosDocumento(campos, contexto.areas, documento);
      await guardar({ id: documento.id, data }).unwrap();
      toast.success('Datos del documento actualizados. Los archivos se conservaron.');
    } catch (error) { toast.error(errorDocumento(error)); }
    finally { enviando.current = false; }
  };
  const archivos = documento.pathArchivos ?? [];
  return <div className={cn('mx-auto flex w-full max-w-5xl flex-col gap-6', className)}>
    <form {...props} onSubmit={registrar}><Card><CardHeader><CardTitle className="text-base">Datos generales del documento</CardTitle></CardHeader><CardContent className="space-y-5"><DocumentoCamposPanel campos={campos} onChange={setCampos} areas={contexto.areas} gestion={contexto.gestion!} puedeLeerProcedimientos={contexto.puede('procedimientos.leer')} disabled={isLoading || actualizando} editar procedimientoInicial={documento.procedimiento} responsableInicial={documento.responsable} /><div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={isLoading} onClick={() => navigate('/inicio/documentos')}>Volver al listado</Button><Button type="submit" disabled={isLoading || actualizando} className="gap-2 bg-brand-red text-white hover:bg-brand-red-dark">{isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Guardar datos generales</Button></div></CardContent></Card></form>
    <Card><CardHeader><CardTitle className="text-base">Archivos registrados ({archivos.length})</CardTitle></CardHeader><CardContent className="space-y-3"><p className="text-sm text-muted-foreground">Esta edición conserva los archivos. Su reemplazo o eliminación requiere una operación específica que todavía no está habilitada.</p>{!archivos.length && <p className="text-sm">No hay archivos registrados.</p>}{archivos.map((ruta, indice) => <div key={indice} className="flex items-center justify-between gap-3 rounded-lg border p-3"><span className="min-w-0 truncate text-sm">{ruta.split('/').pop() || `Archivo ${indice + 1}`}</span><DocumentoDescargaButton documentoId={documento.id} indice={indice} nombre={ruta.split('/').pop() || `archivo-${indice + 1}`} /></div>)}</CardContent></Card>
  </div>;
}
