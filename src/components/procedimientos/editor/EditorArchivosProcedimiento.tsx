import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { DownloadIcon, FileTextIcon, LoaderCircleIcon, RefreshCwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useEditorRegistrarPdfMutation, useEditorAgregarFormatosMutation, useEditorReemplazarFormatoMutation, useEditorDescargarMutation } from '@/modules/procedimiento/editor/editorApi';
import { mensajeError, validarArchivos, type EditorProcedimiento } from '@/modules/procedimiento/editor/editorLogic';
import { PdfIndicadores } from '@/components/procedimientos/PdfIndicadores';

/** Nombre legible: sin el identificador que se antepone al guardar (uuid_). */
const nombreArchivo = (ruta: string, respaldo: string) =>
  (ruta.split('/').pop() || respaldo).replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_/i, '').replace(/_/g, ' ');

type Reemplazo = { tipo: 'pdf' } | { tipo: 'formato'; indice: number; actual: string };

export function EditorArchivosProcedimiento({ procedimiento, puedeGestionar, disabled }: { procedimiento: EditorProcedimiento; puedeGestionar: boolean; disabled?: boolean }) {
  const [pdf, setPdf] = useState<File | null>(null);
  const [formatos, setFormatos] = useState<File[]>([]);
  const [pdfRevision, setPdfRevision] = useState(0);
  const [formatosRevision, setFormatosRevision] = useState(0);
  const [subirPdf, pdfState] = useEditorRegistrarPdfMutation();
  const [subirFormatos, formatosState] = useEditorAgregarFormatosMutation();
  const [reemplazarFormato, reemplazoState] = useEditorReemplazarFormatoMutation();
  const [descargar, descargaState] = useEditorDescargarMutation();
  const busy = Boolean(disabled || pdfState.isLoading || formatosState.isLoading || reemplazoState.isLoading);

  // Reemplazo: se elige el archivo y luego se confirma
  const archivoRef = useRef<HTMLInputElement>(null);
  const [destino, setDestino] = useState<Reemplazo | null>(null);
  const [nuevo, setNuevo] = useState<File | null>(null);
  const elegirReemplazo = (r: Reemplazo) => {
    setDestino(r);
    if (archivoRef.current) {
      archivoRef.current.accept = r.tipo === 'pdf' ? '.pdf' : '.pdf,.docx,.xlsx';
      archivoRef.current.value = '';
      archivoRef.current.click();
    }
  };
  const confirmarReemplazo = async () => {
    if (!destino || !nuevo) return;
    try {
      validarArchivos([nuevo], destino.tipo === 'pdf' ? 'pdf' : 'formatos');
      if (destino.tipo === 'pdf') {
        await subirPdf({ id: procedimiento.id, file: nuevo, reemplazar: true }).unwrap();
        toast.success('PDF del procedimiento reemplazado.');
      } else {
        await reemplazarFormato({ id: procedimiento.id, indice: destino.indice, file: nuevo }).unwrap();
        toast.success('Formato reemplazado.');
      }
      setDestino(null);
      setNuevo(null);
    } catch (error) { toast.error(mensajeError(error)); }
  };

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
    <input ref={archivoRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f) setNuevo(f); else setDestino(null); }} />

    <section className="space-y-3"><h3 className="font-semibold text-sm">PDF del procedimiento</h3>
      {procedimiento.pathPdf ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <span className="flex items-center gap-2 text-sm"><FileTextIcon className="h-4 w-4 text-brand-red" />PDF registrado · versión {procedimiento.version}</span>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="gap-1.5" disabled={descargaState.isLoading} onClick={() => void bajar(`${procedimiento.codigo}_${procedimiento.version}.pdf`)}><DownloadIcon className="h-4 w-4" />Descargar PDF</Button>
            {puedeGestionar && <Button type="button" className="gap-1.5" disabled={busy} onClick={() => elegirReemplazo({ tipo: 'pdf' })}><RefreshCwIcon className="h-4 w-4" />Reemplazar PDF</Button>}
          </div>
        </div>
      ) : <p className="text-sm text-muted-foreground">Todavía no hay un PDF registrado.</p>}
      {puedeGestionar && !procedimiento.pathPdf && <><Input key={pdfRevision} type="file" aria-label="Seleccionar PDF de la versión" accept=".pdf" disabled={busy} onChange={(event) => void registrarPdf(event.target.files?.[0] ?? null)} />{pdfState.isLoading ? <p className="text-xs text-muted-foreground">Subiendo PDF…</p> : pdf ? <Button type="button" variant="outline" disabled={busy} onClick={() => void registrarPdf()}>Reintentar subida</Button> : <p className="text-xs text-muted-foreground">El PDF se sube al elegirlo. Máximo 10 MB.</p>}</>}
      {procedimiento.pathPdf && puedeGestionar && <p className="text-xs text-muted-foreground">Al reemplazarlo, el PDF anterior se conserva en el servidor. Si el procedimiento cambió de versión, usa mejor «Nueva versión».</p>}
    </section>

    <PdfIndicadores procedimiento={procedimiento} />

    <section className="space-y-3 border-t pt-4"><h3 className="font-semibold text-sm">Formatos registrados ({procedimiento.pathFormatos?.length ?? 0})</h3>
      {(procedimiento.pathFormatos ?? []).map((ruta, indice) => {
        const nombre = nombreArchivo(ruta, `Formato ${indice + 1}`);
        return <div key={indice} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <span className="flex min-w-0 items-center gap-2 text-sm"><FileTextIcon className="h-4 w-4 shrink-0 text-brand-red" /><span className="truncate" title={nombre}>{nombre}</span></span>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={descargaState.isLoading} onClick={() => void bajar(ruta.split('/').pop() || `formato-${indice + 1}`, indice)}><DownloadIcon className="h-3.5 w-3.5" />Descargar</Button>
            {puedeGestionar && <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => elegirReemplazo({ tipo: 'formato', indice, actual: nombre })}><RefreshCwIcon className="h-3.5 w-3.5" />Reemplazar</Button>}
          </div>
        </div>;
      })}
      {puedeGestionar && <><Input key={formatosRevision} type="file" multiple aria-label="Seleccionar nuevos formatos" accept=".pdf,.docx,.xlsx" disabled={busy} onChange={(event) => setFormatos(Array.from(event.target.files ?? []))} /><p className="text-xs text-muted-foreground">PDF, DOCX o XLSX. Máximo 10 archivos por carga y 10 MB por archivo. Seleccionados: {formatos.length}.</p><Button type="button" disabled={busy || !formatos.length} onClick={() => void registrarFormatos()}>{formatosState.isLoading ? 'Agregando…' : 'Agregar formatos'}</Button></>}
      <p className="text-xs text-muted-foreground">Los formatos nuevos se agregan a los actuales. Al reemplazar uno, el archivo anterior se conserva en el servidor.</p>
    </section>

    <ConfirmDialog
      open={!!destino && !!nuevo}
      onOpenChange={(o) => { if (!o && !busy) { setDestino(null); setNuevo(null); } }}
      title={destino?.tipo === 'pdf' ? '¿Reemplazar el PDF del procedimiento?' : '¿Reemplazar este formato?'}
      description={destino?.tipo === 'pdf'
        ? `Se reemplazará el PDF de la versión ${procedimiento.version} por «${nuevo?.name ?? ''}». El anterior se conserva en el servidor.`
        : `Se reemplazará «${destino?.tipo === 'formato' ? destino.actual : ''}» por «${nuevo?.name ?? ''}». El anterior se conserva en el servidor.`}
      confirmText={busy ? 'Reemplazando…' : 'Reemplazar'}
      onConfirm={confirmarReemplazo}
      isLoading={busy}
    />
    {busy && reemplazoState.isLoading && <p className="flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" />Reemplazando…</p>}
  </CardContent></Card>;
}
