import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useEditorRegistrarPdfMutation, useEditorAgregarFormatosMutation, useEditorDescargarMutation } from '@/modules/procedimiento/editor/editorApi';
import { mensajeError, validarArchivos, type EditorProcedimiento } from '@/modules/procedimiento/editor/editorLogic';
import { PdfIndicadores } from '@/components/procedimientos/PdfIndicadores';

export function EditorArchivosProcedimiento({ procedimiento, puedeGestionar, disabled }: { procedimiento: EditorProcedimiento; puedeGestionar: boolean; disabled?: boolean }) {
  const [pdf, setPdf] = useState<File | null>(null);
  const [formatos, setFormatos] = useState<File[]>([]);
  const [pdfRevision, setPdfRevision] = useState(0);
  const [formatosRevision, setFormatosRevision] = useState(0);
  const [subirPdf, pdfState] = useEditorRegistrarPdfMutation();
  const [subirFormatos, formatosState] = useEditorAgregarFormatosMutation();
  const [descargar, descargaState] = useEditorDescargarMutation();
  const busy = Boolean(disabled || pdfState.isLoading || formatosState.isLoading);
  // El PDF se registra apenas se elige (antes había que pulsar un segundo botón y era fácil olvidarlo).
  const registrarPdf = async (archivo: File | null = pdf) => {
    if (!puedeGestionar || busy || procedimiento.pathPdf || !archivo) return;
    try {
      validarArchivos([archivo], 'pdf');
      await subirPdf({ id: procedimiento.id, file: archivo }).unwrap();
      setPdf(null); setPdfRevision((valor) => valor + 1); toast.success('PDF del procedimiento registrado.');
    } catch (error) { toast.error(mensajeError(error)); setPdf(archivo); }
  };
  const registrarFormatos = async () => {
    if (!puedeGestionar || busy) return;
    try {
      validarArchivos(formatos, 'formatos');
      await subirFormatos({ id: procedimiento.id, files: formatos }).unwrap();
      setFormatos([]); setFormatosRevision((valor) => valor + 1); toast.success('Formatos agregados.');
    } catch (error) { toast.error(mensajeError(error)); }
  };
  const bajar = async (nombre: string, indice?: number) => {
    if (descargaState.isLoading) return;
    try {
      const { url } = await descargar({ id: procedimiento.id, indice }).unwrap();
      try { const enlace = document.createElement('a'); enlace.href = url; enlace.download = nombre; document.body.appendChild(enlace); enlace.click(); enlace.remove(); }
      finally { window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
    } catch (error) { toast.error(mensajeError(error)); }
  };
  return <Card><CardHeader><CardTitle className="text-base">PDF, indicadores y formatos de esta versión</CardTitle></CardHeader><CardContent className="space-y-6">
    <section className="space-y-3"><h3 className="font-semibold text-sm">PDF del procedimiento</h3>
      {procedimiento.pathPdf ? <div className="flex items-center justify-between gap-3 rounded-lg border p-3"><span className="text-sm">PDF registrado · versión {procedimiento.version}</span><Button type="button" variant="outline" disabled={descargaState.isLoading} onClick={() => void bajar(`${procedimiento.codigo}_${procedimiento.version}.pdf`)}>Descargar PDF</Button></div> : <p className="text-sm text-muted-foreground">Todavía no hay un PDF registrado.</p>}
      {puedeGestionar && !procedimiento.pathPdf && <><Input key={pdfRevision} type="file" aria-label="Seleccionar PDF de la versión" accept=".pdf" disabled={busy} onChange={(event) => void registrarPdf(event.target.files?.[0] ?? null)} />{pdfState.isLoading ? <p className="text-xs text-muted-foreground">Subiendo PDF…</p> : pdf ? <Button type="button" variant="outline" disabled={busy} onClick={() => void registrarPdf()}>Reintentar subida</Button> : <p className="text-xs text-muted-foreground">El PDF se sube al elegirlo. Máximo 10 MB.</p>}</>}
      <p className="text-xs text-muted-foreground">El PDF ya registrado no se sobrescribe desde esta pantalla.</p>
    </section>
    <PdfIndicadores procedimiento={procedimiento} puedeSubir={puedeGestionar} />
    <section className="space-y-3 border-t pt-4"><h3 className="font-semibold text-sm">Formatos registrados ({procedimiento.pathFormatos?.length ?? 0})</h3>
      {(procedimiento.pathFormatos ?? []).map((ruta, indice) => <div key={indice} className="flex items-center justify-between gap-3 rounded-lg border p-3"><span className="truncate text-sm">{ruta.split('/').pop() || `Formato ${indice + 1}`}</span><Button type="button" variant="outline" disabled={descargaState.isLoading} onClick={() => void bajar(ruta.split('/').pop() || `formato-${indice + 1}`, indice)}>Descargar</Button></div>)}
      {puedeGestionar && <><Input key={formatosRevision} type="file" multiple aria-label="Seleccionar nuevos formatos" accept=".pdf,.docx,.xlsx" disabled={busy} onChange={(event) => setFormatos(Array.from(event.target.files ?? []))} /><p className="text-xs text-muted-foreground">PDF, DOCX o XLSX. Máximo 10 archivos por carga y 10 MB por archivo. Seleccionados: {formatos.length}.</p><Button type="button" disabled={busy || !formatos.length} onClick={() => void registrarFormatos()}>{formatosState.isLoading ? 'Agregando…' : 'Agregar formatos'}</Button></>}
      <p className="text-xs text-muted-foreground">Los formatos nuevos se agregan a los actuales; no se elimina su historial.</p>
    </section>
  </CardContent></Card>;
}
