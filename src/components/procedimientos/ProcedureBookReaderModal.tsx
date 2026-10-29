import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Download,
  ExternalLink,
  BookOpen,
  X,
  Maximize2,
  Minimize2,
  Building2,
  User,
  Target,
  ListChecks,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Paperclip,
} from 'lucide-react';
import type { Procedimiento } from '@/modules/procedimiento/types';
import toast from 'react-hot-toast';

export interface ProcedureBookReaderModalProps {
  procedimiento: Procedimiento | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allProcedimientos?: Procedimiento[];
  onNavigateProcedimiento?: (p: Procedimiento) => void;
}

export const ProcedureBookReaderModal: React.FC<ProcedureBookReaderModalProps> = ({
  procedimiento,
  open,
  onOpenChange,
  allProcedimientos = [],
  onNavigateProcedimiento,
}) => {
  const [activeTab, setActiveTab] = useState<'pdf' | 'ficha'>('pdf');
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  if (!procedimiento) return null;

  // Resolver URL del archivo PDF real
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
  const areaNombre = (procedimiento.area?.nombre || 'GESTIÓN INSTITUCIONAL').toUpperCase();

  // Índice para navegación entre archivadores del estante
  const currentIndex = allProcedimientos.findIndex((p) => p.id === procedimiento.id);
  const prevProcedimiento = currentIndex > 0 ? allProcedimientos[currentIndex - 1] : null;
  const nextProcedimiento =
    currentIndex >= 0 && currentIndex < allProcedimientos.length - 1
      ? allProcedimientos[currentIndex + 1]
      : null;

  const handleDownloadPdf = async () => {
    if (!pdfUrl) {
      toast.error('Este procedimiento aún no tiene un archivo PDF adjunto');
      return;
    }
    const fileName = `${procedimiento.codigo}_${procedimiento.nombre.replace(/\s+/g, '_')}.pdf`;
    try {
      toast.loading('Descargando documento PDF...', { id: 'pdf-dl' });
      const res = await fetch(pdfUrl);
      if (!res.ok) throw new Error('Error al descargar');
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Descarga completada', { id: 'pdf-dl' });
    } catch {
      window.open(pdfUrl, '_blank');
      toast.success('Abriendo en pestaña nueva', { id: 'pdf-dl' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`
          p-0 overflow-hidden border-0 bg-transparent shadow-none transition-all duration-300
          ${
            isFullScreen
              ? 'max-w-[98vw] h-[96vh]'
              : 'max-w-5xl h-[88vh] md:h-[90vh]'
          }
        `}
      >
        {/* ESTRUCTURA VISUAL DE ARCHIVADOR / LIBRO ABIERTO */}
        <div className="relative w-full h-full flex flex-col rounded-2xl overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.85)] border-4 border-amber-950/80 bg-[#160b06]">
          {/* LOMOS EXTERIORES DE CUERO / TAPA DURA DEL LIBRO */}
          <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#291309] via-amber-700/40 to-[#291309]" />
          <div className="absolute inset-x-0 bottom-0 h-2 bg-gradient-to-r from-[#291309] via-amber-700/40 to-[#291309]" />

          {/* CABECERA INSTITUCIONAL DEL LIBRO ABIERTO */}
          <div className="relative z-10 px-5 py-3.5 bg-gradient-to-r from-[#1e0e07] via-[#2d160b] to-[#1e0e07] border-b border-amber-600/30 flex items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-lg bg-red-700/80 text-white shadow-md border border-red-500/30 shrink-0">
                <BookOpen className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-red-600 text-white tracking-wider">
                    {procedimiento.codigo}
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] uppercase font-bold text-amber-300 border-amber-500/40 bg-black/30"
                  >
                    {areaNombre}
                  </Badge>
                  <span className="text-xs text-amber-200/70 font-mono">
                    v{procedimiento.version || '1.0'}
                  </span>
                </div>
                <h2 className="text-sm md:text-base font-bold text-white truncate max-w-xl mt-0.5">
                  {procedimiento.nombre}
                </h2>
              </div>
            </div>

            {/* BOTONES DE CONTROL DE LECTURA */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Selector de Pestaña: Visor PDF vs Ficha Técnica */}
              <div className="flex items-center border border-amber-500/30 rounded-lg p-0.5 bg-black/40 mr-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('pdf')}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-all gap-1.5 inline-flex items-center ${
                    activeTab === 'pdf'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-200/80 hover:text-white'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Documento PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ficha')}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-all gap-1.5 inline-flex items-center ${
                    activeTab === 'ficha'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-200/80 hover:text-white'
                  }`}
                >
                  <ListChecks className="h-3.5 w-3.5" />
                  <span>Ficha & Pasos</span>
                </button>
              </div>

              {pdfUrl && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleDownloadPdf}
                    className="h-8 text-xs text-amber-200 hover:text-white hover:bg-white/10 gap-1.5 hidden sm:inline-flex"
                    title="Descargar PDF"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Descargar</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => window.open(pdfUrl, '_blank')}
                    className="h-8 text-xs text-amber-200 hover:text-white hover:bg-white/10 gap-1.5 hidden md:inline-flex"
                    title="Abrir en pestaña nueva"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}

              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="h-8 w-8 p-0 text-amber-200 hover:text-white hover:bg-white/10"
                title={isFullScreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              >
                {isFullScreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 p-0 text-amber-200 hover:text-white hover:bg-white/10 rounded-full"
                title="Cerrar libro"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* CUERPO DEL LIBRO: PÁGINAS DEL DOCUMENTO REAL */}
          <div className="relative flex-1 bg-[#201008] p-2 md:p-3 overflow-hidden flex flex-col">
            {/* ANILLAS CENTRALES O PLIEGUE DEL LOMO (Efecto Archivador Abierto) */}
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-4 bg-gradient-to-r from-black/40 via-amber-900/30 to-black/40 pointer-events-none z-20 hidden lg:block" />

            {activeTab === 'pdf' ? (
              /* MODO VISOR PDF INCORPORADO COMO LIBRO */
              <div className="relative w-full h-full rounded-xl overflow-hidden bg-white shadow-2xl flex flex-col border border-amber-950">
                {pdfUrl ? (
                  <iframe
                    src={`${pdfUrl}#toolbar=1&navpanes=0&scrollbar=1`}
                    title={`Documento ${procedimiento.codigo}`}
                    className="w-full h-full border-0 bg-zinc-100"
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-600 bg-zinc-50">
                    <FileText className="h-16 w-16 text-zinc-300 mb-3" />
                    <h3 className="text-lg font-bold text-zinc-800">
                      Documento PDF en proceso de digitalización
                    </h3>
                    <p className="text-xs text-zinc-500 max-w-md mt-1">
                      El procedimiento <strong>{procedimiento.codigo}</strong> está registrado
                      formalmente en el Sistema de Gestión de Calidad, pero su archivo PDF aún
                      no ha sido indexado en el repositorio de medios.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('ficha')}
                      className="mt-4 gap-2 text-xs"
                    >
                      <ListChecks className="h-4 w-4" />
                      Ver Ficha Técnica y Pasos
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              /* MODO FICHA TÉCNICA Y PASOS DEL PROCEDIMIENTO */
              <div className="w-full h-full rounded-xl bg-card border shadow-xl p-6 overflow-y-auto space-y-6 text-foreground">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Objetivo</p>
                    <p className="text-sm font-medium leading-relaxed">
                      {procedimiento.objetivo ||
                        'Estandarizar las actividades operativas asegurando el cumplimiento de la norma ISO 9001:2015.'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Alcance</p>
                    <p className="text-sm font-medium leading-relaxed">
                      {procedimiento.alcance || 'Aplica a todas las dependencias del Distrito Judicial.'}
                    </p>
                  </div>
                </div>

                {/* PASOS DEL PROCEDIMIENTO */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-red-600" />
                    <span>Pasos Estandarizados del Flujo</span>
                  </h4>
                  {procedimiento.pasos && procedimiento.pasos.length > 0 ? (
                    <div className="space-y-2">
                      {procedimiento.pasos.map((paso, idx) => (
                        <div
                          key={paso.id || idx}
                          className="flex items-start gap-3 p-3 rounded-lg border bg-muted/20"
                        >
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-red-700 text-white font-bold text-xs shrink-0">
                            {paso.orden || idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-foreground">{paso.nombre}</p>
                            {paso.descripcion && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {paso.descripcion}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      No hay pasos secuenciales registrados específicamente para este procedimiento.
                    </p>
                  )}
                </div>

                {/* FORMATOS ADJUNTOS */}
                {procedimiento.pathFormatos && procedimiento.pathFormatos.length > 0 && (
                  <div className="space-y-3 pt-3 border-t">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <Paperclip className="h-4 w-4 text-emerald-600" />
                      <span>Formatos y Plantillas Vinculadas</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {procedimiento.pathFormatos.map((formato, idx) => {
                        const name = formato.split('/').pop() || `Formato_${idx + 1}`;
                        const baseUrl = (
                          import.meta.env.VITE_API_URL || 'http://localhost:3007/api'
                        )
                          .replace(/\/api\/?$/, '')
                          .replace(/\/+$/, '');
                        const full = formato.startsWith('http')
                          ? formato
                          : `${baseUrl}${formato.startsWith('/') ? formato : `/${formato}`}`;
                        return (
                          <a
                            key={idx}
                            href={full}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/10 hover:bg-muted/30 transition-colors text-xs font-medium"
                          >
                            <span className="truncate pr-2">{name}</span>
                            <Download className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* BARRA INFERIOR DE NAVEGACIÓN ENTRE ARCHIVADORES */}
          <div className="relative z-10 px-4 py-2.5 bg-gradient-to-r from-[#1a0a04] via-[#241107] to-[#1a0a04] border-t border-amber-600/30 flex items-center justify-between text-xs text-amber-200/80">
            <div>
              {prevProcedimiento && (
                <button
                  type="button"
                  onClick={() => onNavigateProcedimiento?.(prevProcedimiento)}
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline font-mono font-bold">
                    {prevProcedimiento.codigo}
                  </span>
                  <span className="truncate max-w-[150px] hidden md:inline">
                    • {prevProcedimiento.nombre}
                  </span>
                </button>
              )}
            </div>

            <div className="text-center font-mono font-semibold">
              Archivador {currentIndex >= 0 ? currentIndex + 1 : 1} de {allProcedimientos.length}
            </div>

            <div>
              {nextProcedimiento && (
                <button
                  type="button"
                  onClick={() => onNavigateProcedimiento?.(nextProcedimiento)}
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <span className="truncate max-w-[150px] hidden md:inline">
                    {nextProcedimiento.nombre} •
                  </span>
                  <span className="hidden sm:inline font-mono font-bold">
                    {nextProcedimiento.codigo}
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
export default ProcedureBookReaderModal;

