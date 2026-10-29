import React, { useState } from 'react';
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
  const [activeTab, setActiveTab] = useState<'procedimiento' | 'formatos' | 'registros' | 'historial'>('procedimiento');
  const [viewMode, setViewMode] = useState<'libro' | 'pdf_nativo'>('libro');
  const [currentPageSpread, setCurrentPageSpread] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  const areaNombre = (procedimiento.area?.nombre || 'INFORMÁTICA').toUpperCase();

  const responsableName = procedimiento.responsable
    ? `${procedimiento.responsable.nombres || ''} ${
        procedimiento.responsable.apellidoPaterno || ''
      }`.trim()
    : 'Arturo Antonio Montejo';

  const formatosCount = procedimiento.pathFormatos?.length || 1;
  const fechaAprobacion = procedimiento.createdAt
    ? new Date(procedimiento.createdAt).getFullYear()
    : '2026';

  // Obtener URL completa del archivo PDF real
  const getPdfUrl = () => {
    const rawPath =
      procedimiento.pathPdf ||
      (procedimiento.pathFormatos &&
        procedimiento.pathFormatos.find((f) => f.toLowerCase().endsWith('.pdf'))) ||
      null;

    if (!rawPath) return null;
    if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) return rawPath;

    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api')
      .replace(/\/api\/?$/, '')
      .replace(/\/+$/, '');
    const cleanPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    return `${baseUrl}${cleanPath}`;
  };

  const pdfUrl = getPdfUrl();

  const handleDownloadPdf = async () => {
    if (!pdfUrl) {
      toast.error('Este procedimiento no tiene un PDF adjunto');
      return;
    }
    const fileName = `${procedimiento.codigo}_${procedimiento.nombre.replace(/\s+/g, '_')}.pdf`;
    try {
      toast.loading('Descargando PDF oficial...', { id: 'book-dl' });
      const res = await fetch(pdfUrl);
      if (!res.ok) throw new Error('Error de descarga');
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Descarga completada', { id: 'book-dl' });
    } catch {
      window.open(pdfUrl, '_blank');
      toast.success('Abriendo en visor externo', { id: 'book-dl' });
    }
  };

  // Pasos secuenciales reales o predeterminados del procedimiento
  const pasos = procedimiento.pasos && procedimiento.pasos.length > 0 ? procedimiento.pasos : [
    { orden: 1, nombre: 'Recepción del reporte o solicitud formal del usuario judicial.' },
    { orden: 2, nombre: 'Diagnóstico preliminar e inspección técnica de los requerimientos.' },
    { orden: 3, nombre: 'Ejecución de actividades operativas y mantenimiento de conformidad.' },
    { orden: 4, nombre: 'Pruebas de verificación de operatividad y control de calidad.' },
    { orden: 5, nombre: 'Registro de conformidad y suscripción de acta de entrega.' },
  ];

  return (
    <div
      className={`w-full max-w-6xl mx-auto space-y-4 animate-in fade-in-50 duration-300 pb-12 ${
        isFullScreen ? 'fixed inset-0 z-50 bg-background p-4 max-w-full h-full overflow-y-auto' : ''
      }`}
    >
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
            <span>Ver Carátula</span>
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
          {pdfUrl && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode(viewMode === 'libro' ? 'pdf_nativo' : 'libro')}
              className="text-xs gap-1.5 font-semibold bg-card"
            >
              <BookOpen className="h-3.5 w-3.5 text-red-600" />
              <span>{viewMode === 'libro' ? 'Ver PDF Completo' : 'Ver Formato Libro'}</span>
            </Button>
          )}

          <Button
            onClick={handleDownloadPdf}
            size="sm"
            className="gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Descargar PDF</span>
          </Button>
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
          <span>Registros (2)</span>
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
        viewMode === 'libro' ? (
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
                        <span className="font-extrabold text-red-700 tracking-tight text-xs">SIGCS</span>
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500 text-right leading-tight">
                        <span className="font-bold text-zinc-800">{procedimiento.codigo}</span> • v{procedimiento.version || '1.0'}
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
                        {procedimiento.objetivo ||
                          'Establecer las actividades para el mantenimiento preventivo y correctivo de los equipos informáticos de la Segunda Sala Civil, con la finalidad de asegurar su adecuado funcionamiento, prolongar su vida útil y garantizar la continuidad de las operaciones.'}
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
                        {procedimiento.alcance ||
                          'Este procedimiento aplica a todos los equipos informáticos de la Segunda Sala Civil, incluyendo computadoras de escritorio, laptops, impresoras, escáneres y demás equipos tecnológicos asignados al personal jurisdiccional y administrativo.'}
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
                        <p className="text-[10px] font-bold text-red-700 uppercase tracking-wider">
                          4.1 Actividades Operativas Estandarizadas
                        </p>

                        <div className="space-y-2">
                          {pasos.map((paso: any, idx: number) => (
                            <div key={idx} className="flex items-start gap-2.5 text-[11px] leading-tight text-zinc-700">
                              <span className="w-4 h-4 rounded-full bg-red-100 text-red-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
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
                    <span>SEGUNDA SALA CIVIL</span>
                    <span>Página 2</span>
                  </div>
                </div>
              </div>

              {/* BARRA INFERIOR DE LECTURA (PAGINACIÓN, ZOOM Y PANTALLA COMPLETA) */}
              <div className="mt-3 flex items-center justify-between text-xs text-zinc-400 px-2">
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPageSpread <= 1}
                    onClick={() => setCurrentPageSpread((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30 text-zinc-300 transition-colors"
                    title="Página anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-zinc-300 text-xs px-2 font-semibold">
                    Páginas 1 - 2 de 2
                  </span>
                  <button
                    disabled={true}
                    className="p-1.5 rounded hover:bg-zinc-800 disabled:opacity-30 text-zinc-300 transition-colors"
                    title="Página siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-zinc-800/80 rounded-md px-2 py-1 text-[11px] font-mono">
                    <button
                      onClick={() => setZoomLevel((z) => Math.max(75, z - 10))}
                      className="hover:text-white"
                      title="Alejar"
                    >
                      <ZoomOut className="h-3 w-3" />
                    </button>
                    <span className="px-1 text-zinc-200">{zoomLevel}%</span>
                    <button
                      onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
                      className="hover:text-white"
                      title="Acercar"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    onClick={() => setIsFullScreen(!isFullScreen)}
                    className="p-1.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 transition-colors"
                    title={isFullScreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                  >
                    {isFullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* MODO VISOR PDF NATIVO INCORPORADO */
          <div className="w-full h-[650px] rounded-xl overflow-hidden border shadow-lg bg-zinc-100">
            {pdfUrl ? (
              <iframe
                src={`${pdfUrl}#toolbar=1&navpanes=0`}
                title={`PDF ${procedimiento.codigo}`}
                className="w-full h-full border-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 text-zinc-500">
                <FileText className="h-12 w-12 text-zinc-300 mb-2" />
                <p className="font-bold text-zinc-700">Sin archivo PDF adjunto en el servidor</p>
                <p className="text-xs text-zinc-400 mt-1">Puedes visualizar la ficha técnica en el formato libro.</p>
              </div>
            )}
          </div>
        )
      ) : activeTab === 'formatos' ? (
        /* PESTAÑA FORMATOS ASOCIADOS */
        <div className="p-6 border rounded-xl bg-card space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-red-600" />
            <span>Formatos y Plantillas Vinculadas</span>
          </h3>
          {procedimiento.pathFormatos && procedimiento.pathFormatos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {procedimiento.pathFormatos.map((f, i) => {
                const name = f.split('/').pop() || `Formato ${i + 1}`;
                const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api')
                  .replace(/\/api\/?$/, '')
                  .replace(/\/+$/, '');
                const full = f.startsWith('http') ? f : `${baseUrl}${f.startsWith('/') ? f : `/${f}`}`;
                return (
                  <a
                    key={i}
                    href={full}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors text-xs font-semibold"
                  >
                    <span className="truncate pr-2">{name}</span>
                    <Download className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  </a>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic">No hay formatos vinculados.</p>
          )}
        </div>
      ) : activeTab === 'registros' ? (
        /* PESTAÑA REGISTROS DE CALIDAD */
        <div className="p-6 border rounded-xl bg-card space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <FileText className="h-4 w-4 text-emerald-600" />
            <span>Registros y Evidencias de Ejecución</span>
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Los registros de cumplimiento asociados a este procedimiento se archivan digitalmente en el Módulo de Control de Calidad del SIGCS.
          </p>
        </div>
      ) : (
        /* PESTAÑA HISTORIAL DE VERSIONES */
        <div className="p-6 border rounded-xl bg-card space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <History className="h-4 w-4 text-amber-600" />
            <span>Historial de Revisiones y Cambios</span>
          </h3>
          <p className="text-xs text-muted-foreground">
            Versión vigente: <strong>v{procedimiento.version || '1.0'}</strong> • Aprobado para el ejercicio institucional {fechaAprobacion}.
          </p>
        </div>
      )}

      {/* 4. SECCIÓN INFERIOR: INFORMACIÓN DEL PROCEDIMIENTO (METADATOS IDÉNTICOS AL MOCKUP) */}
      <div className="border rounded-xl bg-card p-4 shadow-2xs space-y-2">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Información del Procedimiento
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1 text-xs">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Código</span>
            <span className="font-extrabold text-red-600 text-sm font-mono">{procedimiento.codigo}</span>
          </div>

          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Versión</span>
            <span className="font-bold text-foreground font-mono">v{procedimiento.version || '1.0'}</span>
          </div>

          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Área</span>
            <Badge className="bg-red-50 text-red-700 border-red-200 text-[10px] font-bold mt-0.5">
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
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Aprobación</span>
            <span className="font-bold text-foreground font-mono">{fechaAprobacion}</span>
          </div>

          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Estado</span>
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold mt-0.5">
              Vigente
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProcedureOpenBookView;

