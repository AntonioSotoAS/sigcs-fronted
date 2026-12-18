import { RegistrosProcedimientoPanel } from '@/components/procedimientos/RegistrosProcedimientoPanel';
import { FormatosHistoricosPanel } from '@/components/procedimientos/FormatosHistoricosPanel';
import { PdfIndicadores } from '@/components/procedimientos/PdfIndicadores';
import { useGetHistoricosQuery, useGetIndicadoresQuery } from '@/modules/formato/api/formatoApi';
import { Archive, ChartColumn, Trash2, Upload, Loader2 } from 'lucide-react';
import { useGetPermisosHistoricoQuery } from '@/modules/formato/api/formatoApi';
import { useEditorAgregarFormatosMutation } from '@/modules/procedimiento/editor/editorApi';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { mensajeError } from '@/lib/notify';
import { useQuitarFormatoProcedimientoMutation } from '@/modules/procedimiento/api/procedimientoApi';

/** Nombre legible del formato: sin el identificador que se antepone al guardar (uuid_). */
const nombreFormato = (ruta: string, i: number) =>
  (ruta.split('/').pop() || `Formato ${i + 1}`)
    .replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_/i, '')
    .replace(/_/g, ' ');
import { useGetSolicitudesProcedimientoQuery } from '@/modules/solicitud/api/solicitudApi';
import { FlipbookPdf } from '@/components/procedimientos/FlipbookPdf';
import { HistorialVersiones } from '@/components/procedimientos/VersionesProcedimiento';
import {useArchivoAutorizado, usePdfProcedimiento} from '@/modules/archivos/useArchivoAutorizado';
import React, { useEffect, useState } from 'react';
import { PaginasPdf } from '@/components/sala/PaginasPdf';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAppSelector } from '@/store/hooks';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import {
  Download,
  BookOpen,
  ArrowLeft,
  FileText,
  Paperclip,
  Clock,
  History,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Building2,
  User,
  CheckCircle2,
  ExternalLink,
  Layers,
  ListChecks,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Procedimiento } from '@/modules/procedimiento/types';
import toast from 'react-hot-toast';

export interface ProcedureOpenBookViewProps {
  procedimiento: Procedimiento;
  onBackToCover: () => void;
  onBackToLibrary: () => void;
}

export const ProcedureOpenBookView: React.FC<ProcedureOpenBookViewProps> = ({
  procedimiento,
  onBackToCover,
  onBackToLibrary,
}) => {
  const {descargar}=useArchivoAutorizado();
  // Solo el Coordinador del SGC (y el superadmin) pueden descargar o imprimir el PDF
  const usuario = useAppSelector((state) => state.auth.user);
  // Eliminar formatos vinculados: solo el superadmin
  const [quitarFormato, { isLoading: quitandoFormato }] = useQuitarFormatoProcedimientoMutation();
  const [formatoPorQuitar, setFormatoPorQuitar] = useState<{ indice: number; nombre: string } | null>(null);
  // Subir formatos: superadmin, quien administra procedimientos o el jefe del área
  const { data: permisosArchivos } = useGetPermisosHistoricoQuery(procedimiento.id);
  const puedeSubirFormatos = esSuperadmin(usuario) || !!permisosArchivos?.puedeSubir;
  const [agregarFormatos, { isLoading: subiendoFormatos }] = useEditorAgregarFormatosMutation();
  const inputFormatos = React.useRef<HTMLInputElement>(null);
  const subirFormatos = async (lista: FileList | null) => {
    const files = Array.from(lista ?? []);
    if (!files.length) return;
    if (files.length > 10) { toast.error('Máximo 10 formatos por carga.'); return; }
    const malo = files.find((f) => !/\.(pdf|docx|xlsx)$/i.test(f.name) || f.size > 10 * 1024 * 1024);
    if (malo) { toast.error(`«${malo.name}»: solo PDF, DOCX o XLSX de hasta 10 MB.`); return; }
    try {
      await agregarFormatos({ id: procedimiento.id, files }).unwrap();
      toast.success(files.length === 1 ? 'Formato agregado.' : `${files.length} formatos agregados.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  };
  const confirmarQuitarFormato = async () => {
    if (!formatoPorQuitar) return;
    try {
      await quitarFormato({ id: procedimiento.id, indice: formatoPorQuitar.indice }).unwrap();
      toast.success('Formato eliminado del procedimiento.');
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setFormatoPorQuitar(null);
    }
  };
  const { acceso } = usePermisosGestion();
  // En celular el navegador no muestra PDF dentro de un iframe: se usan páginas como imágenes
  const esMovil = useIsMobile();
  const puedeDescargar = esSuperadmin(usuario) || !!acceso?.roles.some((r) => r.codigo === 'COORDINADOR_SGC');
  useEffect(() => {
    if (puedeDescargar) return;
    const teclas = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'p')) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('keydown', teclas, true);
    document.body.classList.add('sala-sin-impresion');
    return () => {
      window.removeEventListener('keydown', teclas, true);
      document.body.classList.remove('sala-sin-impresion');
    };
  }, [puedeDescargar]);
  const {pdfUrl,pdfError}=usePdfProcedimiento(procedimiento?.id, Boolean(procedimiento.pathPdf));
  const [activeTab, setActiveTab] = useState<'procedimiento' | 'formatos' | 'registros' | 'indicadores' | 'historicos' | 'historial'>('procedimiento');
  const { data: historicos = [] } = useGetHistoricosQuery(procedimiento.id);
  const { data: indicadores = [] } = useGetIndicadoresQuery(procedimiento.id);
  // Cantidad de solicitudes cerradas con este procedimiento (si el usuario puede verlas)
  const { data: registrosCerrados } = useGetSolicitudesProcedimientoQuery({ procedimientoId: procedimiento.id, estado: 'CERRADAS' });
  const cantidadRegistros = registrosCerrados?.length;
  const [viewMode, setViewMode] = useState<'pdf' | 'libro' | 'ficha'>('pdf');
  const [currentPageSpread, setCurrentPageSpread] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  const areaNombre = (procedimiento.area?.nombre || 'Sin área').toUpperCase();

  const responsableName = procedimiento.responsable
    ? `${procedimiento.responsable.nombres || ''} ${
        procedimiento.responsable.apellidoPaterno || ''
      }`.trim()
    : 'Sin responsable asignado';

  const formatosCount = procedimiento.pathFormatos?.length || 0;
  const fechaAprobacion = procedimiento.createdAt
    ? new Date(procedimiento.createdAt).getFullYear()
    : '—';

  const handleDownloadPdf = () => descargar(`/procedimiento/${procedimiento.id}/pdf`, `${procedimiento.codigo}.pdf`);

  // Pasos secuenciales reales o predeterminados del procedimiento
  const pasos = procedimiento.pasos || [];

  return (
    <div
      className={`w-full max-w-6xl mx-auto space-y-4 animate-in fade-in-50 duration-300 pb-12 ${
        isFullScreen ? 'fixed inset-0 z-50 bg-background p-4 max-w-full h-full overflow-y-auto' : ''
      }`}
    >
      {pdfError && <p role="alert" className="p-3 text-sm text-brand-red bg-background">{pdfError}</p>}
      {/* 1. BARRA SUPERIOR: BOTONES DE NAVEGACIÓN Y DESCARGA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onBackToCover}
            className="gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Ver carátula</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToLibrary}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Biblioteca
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border bg-card p-0.5" role="group" aria-label="Modo de vista">
            {([
              { id: 'pdf', label: 'PDF', icon: FileText },
              { id: 'libro', label: 'Libro', icon: BookOpen },
              { id: 'ficha', label: 'Ficha', icon: ListChecks },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => { setViewMode(id); setActiveTab('procedimiento'); }}
                aria-pressed={viewMode === id}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all ${
                  viewMode === id ? 'bg-red-600 text-white shadow-sm' : 'text-muted-foreground hover:bg-muted/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {puedeDescargar ? (
            <Button
              onClick={handleDownloadPdf}
              size="sm"
              className="gap-2 font-bold text-xs shadow-md"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Descargar PDF</span>
            </Button>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" />
              Solo lectura
            </span>
          )}
        </div>
      </div>

      {/* 2. PESTAÑAS SUPERIORES (Procedimiento, Formatos, Registros, Historial) */}
      <div className="flex items-center gap-2 border-b border-border pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('procedimiento')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'procedimiento'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted/60'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Procedimiento</span>
        </button>

        <button
          onClick={() => setActiveTab('formatos')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'formatos'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted/60'
          }`}
        >
          <Paperclip className="h-3.5 w-3.5" />
          <span>Formatos ({formatosCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('registros')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'registros'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted/60'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Registros{cantidadRegistros !== undefined ? ` (${cantidadRegistros})` : ''}</span>
        </button>

        <button
          onClick={() => setActiveTab('indicadores')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'indicadores'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted/60'
          }`}
        >
          <ChartColumn className="h-3.5 w-3.5" />
          <span>Indicadores ({indicadores.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('historicos')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'historicos'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted/60'
          }`}
        >
          <Archive className="h-3.5 w-3.5" />
          <span>Históricos ({historicos.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('historial')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'historial'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted/60'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>Historial</span>
        </button>
      </div>

      {/* 3. VISUALIZACIÓN: FORMATO LIBRO ABIERTO DE 2 PÁGINAS */}
      {activeTab === 'procedimiento' ? (
        viewMode === 'ficha' ? (
          <div className="space-y-3">
            {/* CONTENEDOR ESCRITORIO CON EFECTO LIBRO ABIERTO */}
            <div className="relative rounded-2xl bg-[#1b1c22] dark:bg-[#121316] p-3 sm:p-5 shadow-2xl border border-zinc-800">
              {/* LIBRO ABIERTO DE DOBLE PÁGINA */}
              <div className="relative flex flex-col md:flex-row rounded-lg overflow-hidden shadow-2xl bg-white text-zinc-900 border border-zinc-300">
                {/* PLIEGUE CENTRAL DEL LOMO DEL LIBRO (Efecto Sombra y Espina) */}
                <div className="hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-6 bg-gradient-to-r from-zinc-300/40 via-zinc-400/80 to-zinc-300/40 pointer-events-none z-20 shadow-[inset_0_0_10px_rgba(0,0,0,0.15)]" />

                {/* PÁGINA IZQUIERDA (Página 1: Objetivo, Alcance, Responsabilidades) */}
                <div className="flex-1 p-6 md:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-200 min-h-[500px] relative">
                  <div className="space-y-5">
                    {/* Encabezado de Página */}
                    <div className="flex items-center justify-between border-b border-zinc-200 pb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-[10px]">
                          <Landmark className="h-3 w-3" />
                        </div>
                        <span className="font-extrabold text-brand-red tracking-tight text-xs">SIGCS</span>
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500 text-right leading-tight">
                        <span className="font-bold text-zinc-800">Versión {procedimiento.version || '1.0'}</span>
                      </div>
                    </div>

                    {/* 1. Objetivo */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-red-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                          1
                        </span>
                        <h3 className="font-extrabold text-xs uppercase tracking-wide text-zinc-900">Objetivo</h3>
                      </div>
                      <p className="text-[11px] leading-relaxed text-zinc-700 pl-7">
                        {procedimiento.objetivo || 'Objetivo no registrado.'}
                      </p>
                    </div>

                    {/* 2. Alcance */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-red-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                          2
                        </span>
                        <h3 className="font-extrabold text-xs uppercase tracking-wide text-zinc-900">Alcance</h3>
                      </div>
                      <p className="text-[11px] leading-relaxed text-zinc-700 pl-7">
                        {procedimiento.alcance || 'Alcance no registrado.'}
                      </p>
                    </div>

                    {/* 3. Responsabilidades */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-red-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                          3
                        </span>
                        <h3 className="font-extrabold text-xs uppercase tracking-wide text-zinc-900">Responsabilidades</h3>
                      </div>
                      <ul className="text-[11px] leading-relaxed text-zinc-700 pl-7 space-y-1 list-disc list-inside">
                        <li><strong>Área de {areaNombre}:</strong> Ejecutar y supervisar el mantenimiento técnico oficial.</li>
                        <li><strong>Usuarios:</strong> Reportar oportunamente las fallas, incidencias o requerimientos.</li>
                        <li><strong>Coordinación:</strong> Brindar facilidades para la ejecución programada.</li>
                        <li><strong>Unidad de Calidad:</strong> Verificar el cumplimiento de la norma ISO 9001.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Pie de Página Izquierda */}
                  <div className="pt-4 mt-6 border-t border-zinc-200 flex items-center justify-between text-[9px] text-zinc-400 font-mono">
                    <span>CORTE SUPERIOR DE JUSTICIA DEL SANTA</span>
                    <span>Página 1</span>
                  </div>
                </div>

                {/* PÁGINA DERECHA (Página 2: Desarrollo y Pasos Secuenciales) */}
                <div className="flex-1 p-6 md:p-8 flex flex-col justify-between min-h-[500px] relative">
                  <div className="space-y-5">
                    {/* Encabezado de Página Derecha */}
                    <div className="flex items-center justify-between border-b border-zinc-200 pb-3 text-xs">
                      <div className="text-[10px] font-bold text-zinc-700 truncate max-w-[200px]">
                        {procedimiento.nombre}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500">
                        Pág. 2 de 2
                      </div>
                    </div>

                    {/* 4. Desarrollo de Pasos */}
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-red-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                          4
                        </span>
                        <h3 className="font-extrabold text-xs uppercase tracking-wide text-zinc-900">Desarrollo del Flujo</h3>
                      </div>

                      <div className="pl-2 space-y-2">
                        <p className="text-[10px] font-bold text-brand-red uppercase tracking-wider">
                          4.1 Actividades Operativas Estandarizadas
                        </p>

                        <div className="space-y-2">
                          {pasos.map((paso: any, idx: number) => (
                            <div key={idx} className="flex items-start gap-2.5 text-[11px] leading-tight text-zinc-700">
                              <span className="w-4 h-4 rounded-full bg-red-100 text-brand-red font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                {paso.orden || idx + 1}
                              </span>
                              <div className="flex-1">
                                <p className="font-medium">{paso.nombre}</p>
                                {paso.descripcion && (
                                  <p className="text-[10px] text-zinc-500 mt-0.5">{paso.descripcion}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pie de Página Derecha */}
                  <div className="pt-4 mt-6 border-t border-zinc-200 flex items-center justify-between text-[9px] text-zinc-400 font-mono">
                    <span>{procedimiento.unidadGestion?.nombre || 'Gestión de calidad'}</span>
                    <span>Página 2</span>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs text-zinc-300">Ficha de datos registrados en el sistema. El archivo PDF se consulta en el visor.</p>

            </div>
          </div>
        ) : (
          /* MODO PDF (visor normal) o LIBRO (flipbook) */
          pdfUrl ? (
            <div
              onContextMenu={(e) => { if (!puedeDescargar) e.preventDefault(); }}
              onDragStart={(e) => { if (!puedeDescargar) e.preventDefault(); }}
              onCopy={(e) => { if (!puedeDescargar) e.preventDefault(); }}
              className={puedeDescargar ? '' : 'select-none'}
            >
              {viewMode === 'pdf' ? (
                puedeDescargar && !esMovil ? (
                  /* Coordinador del SGC: visor del navegador (con descarga e impresión) */
                  <div className="w-full h-[80vh] min-h-[650px] rounded-xl overflow-hidden border shadow-lg bg-zinc-100">
                    <iframe src={pdfUrl} title={procedimiento.nombre} className="w-full h-full border-0" />
                  </div>
                ) : (
                  /* Demás usuarios: páginas como imágenes, sin descarga ni impresión */
                  <div className="relative w-full h-[80vh] min-h-[650px] rounded-xl overflow-hidden border shadow-lg bg-zinc-900">
                    <div className="absolute inset-0"><PaginasPdf key={pdfUrl} url={pdfUrl} /></div>
                  </div>
                )
              ) : (
                <FlipbookPdf pdfUrl={pdfUrl} titulo={procedimiento.nombre} onDescargar={puedeDescargar ? handleDownloadPdf : undefined} />
              )}
            </div>
          ) : (
            <div className="w-full h-[650px] rounded-xl overflow-hidden border shadow-lg bg-zinc-100">
              <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 text-zinc-500">
                <FileText className="h-12 w-12 text-zinc-300 mb-2" />
                <p className="font-bold text-zinc-700">{pdfError || (procedimiento.pathPdf ? 'Cargando PDF autorizado…' : 'Sin PDF registrado')}</p>
                <p className="text-xs text-zinc-400 mt-1">Puedes consultar los datos registrados en la ficha del procedimiento.</p>
              </div>
            </div>
          )
        )
      ) : activeTab === 'formatos' ? (
        /* PESTAÑA FORMATOS ASOCIADOS */
        <div className="p-6 border rounded-xl bg-card space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-red-600" />
            <span>Formatos y Plantillas Vinculadas</span>
          </h3>
          {puedeSubirFormatos && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <input ref={inputFormatos} type="file" multiple accept=".pdf,.docx,.xlsx" className="hidden"
                onChange={(e) => { void subirFormatos(e.target.files); e.target.value = ''; }} />
              <button type="button" disabled={subiendoFormatos} onClick={() => inputFormatos.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-red-700 disabled:opacity-60">
                {subiendoFormatos ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {subiendoFormatos ? 'Subiendo…' : 'Subir formatos'}
              </button>
              <span className="text-[11px] text-muted-foreground">PDF, DOCX o XLSX · hasta 10 archivos de 10 MB.</span>
            </div>
          )}
          {procedimiento.pathFormatos && procedimiento.pathFormatos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {procedimiento.pathFormatos.map((f, i) => {
                const name = nombreFormato(f, i);
                return (
                  <div key={`${i}-${f}`} className="flex items-center gap-1 rounded-lg border bg-muted/20 pr-1 transition-colors hover:bg-muted/40">
                    <button
                      type="button" onClick={() => void descargar(`/procedimiento/${procedimiento.id}/formatos/${i}`, f.split('/').pop() || name)}
                      className="flex min-w-0 flex-1 items-center justify-between p-3 text-left text-xs font-semibold"
                      title={`Descargar ${name}`}
                    >
                      <span className="truncate pr-2">{name}</span>
                      <Download className="h-3.5 w-3.5 text-red-600 shrink-0" />
                    </button>
                    {esSuperadmin(usuario) && (
                      <button type="button" aria-label={`Eliminar ${name}`} title="Eliminar formato"
                        disabled={quitandoFormato}
                        onClick={() => setFormatoPorQuitar({ indice: i, nombre: name })}
                        className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic">No hay formatos vinculados.</p>
          )}
          <ConfirmDialog
            open={formatoPorQuitar !== null}
            onOpenChange={(o) => { if (!o) setFormatoPorQuitar(null); }}
            title="¿Eliminar este formato?"
            description={`«${formatoPorQuitar?.nombre ?? ''}» dejará de estar vinculado al procedimiento. El archivo se conserva en el servidor.`}
            confirmText="Eliminar"
            onConfirm={() => void confirmarQuitarFormato()}
            isDangerous
            isLoading={quitandoFormato}
          />
        </div>
      ) : activeTab === 'registros' ? (
        /* PESTAÑA REGISTROS: solicitudes atendidas con este procedimiento */
        <RegistrosProcedimientoPanel procedimientoId={procedimiento.id} />
      ) : activeTab === 'indicadores' ? (
        /* PESTAÑA INDICADORES: suben el jefe del área y quien administra procedimientos */
        <div className="rounded-xl border bg-white p-4"><PdfIndicadores procedimiento={procedimiento} /></div>
      ) : activeTab === 'historicos' ? (
        /* PESTAÑA HISTÓRICOS: PDF escaneados; suben el jefe del área y quien administra */
        <FormatosHistoricosPanel procedimiento={procedimiento} puedeSubir={false} />
      ) : (
        /* PESTAÑA HISTORIAL DE VERSIONES */
        <HistorialVersiones procedimiento={procedimiento} />
      )}

      {/* 4. SECCIÓN INFERIOR: INFORMACIÓN DEL PROCEDIMIENTO (METADATOS IDÉNTICOS AL MOCKUP) */}
      <div className="border rounded-xl bg-card p-4 shadow-2xs space-y-2">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Información del Procedimiento
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1 text-xs">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Versión</span>
            <span className="font-bold text-foreground font-mono">v{procedimiento.version || '1.0'}</span>
          </div>

          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Área</span>
            <Badge className="bg-red-50 text-brand-red border-red-200 text-[10px] font-bold mt-0.5">
              {areaNombre}
            </Badge>
          </div>

          <div className="sm:col-span-1 lg:col-span-1">
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Responsable</span>
            <span className="font-semibold text-foreground truncate block" title={responsableName}>
              {responsableName}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Registro</span>
            <span className="font-bold text-foreground font-mono">{fechaAprobacion}</span>
          </div>

          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Estado</span>
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold mt-0.5">
              Activo
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProcedureOpenBookView;

