import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Printer,
  Download,
  ShieldCheck,
  Award,
  CheckCircle2,
  FileCheck2,
  Building,
  Calendar,
  Layers,
  Clock,
} from 'lucide-react';
import type { Solicitud } from '@/modules/solicitud/types';

interface SolicitudPdfModalProps {
  solicitud: Solicitud | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SolicitudPdfModal({
  solicitud,
  open,
  onOpenChange,
}: SolicitudPdfModalProps) {
  if (!solicitud) return null;

  const handlePrint = () => {
    window.print();
  };


  /** dd/mm/aaaa hh:mm (24 h) */
  const fechaHora = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  /** Duración legible entre dos fechas: "2 h 15 min", "1 d 3 h", "25 min". */
  const duracion = (desde?: string | null, hasta?: string | null) => {
    if (!desde || !hasta) return '—';
    const min = Math.max(0, Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 60000));
    const d = Math.floor(min / 1440);
    const h = Math.floor((min % 1440) / 60);
    const m = min % 60;
    if (d) return `${d} d ${h} h`;
    if (h) return `${h} h ${m} min`;
    return `${m} min`;
  };

  const formatShortDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const isClosed = solicitud.estado === 'CERRADA' || solicitud.estado === 'CONFORME';
  // Quien atendió: responsable de la etapa de atención (al cerrarse ya nadie "tiene" la solicitud).
  const ingeniero =
    solicitud.etapas?.find((e) => e.tipoPaso === 'EJECUCION')?.responsable ??
    (['ASIGNADA', 'EN_ATENCION'].includes(solicitud.estado) ? solicitud.asignadoA : null);
  const nombreIngeniero = ingeniero ? `${ingeniero.nombres} ${ingeniero.apellidoPaterno}` : null;
  const etapaAtencion = solicitud.etapas?.find((e) => e.tipoPaso === 'EJECUCION');
  const inicioAtencion = etapaAtencion?.fechaInicio ?? null;
  const finAtencion = etapaAtencion?.estado === 'COMPLETADO' ? etapaAtencion.fechaFinalizacion ?? null : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-4xl sm:max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 print:p-0 print:max-w-none print:sm:max-w-none print:w-full print:shadow-none print:border-none print:bg-white">
        <DialogHeader className="print:hidden pb-3 pr-10 border-b flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 shrink-0 text-brand-red" />
              <span className="min-w-0 break-all">Expediente oficial de solicitud · {solicitud.codigo}</span>
            </DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Resumen de la solicitud para impresión o exportación a PDF. Los anexos firmados con Firma PJ se descargan desde «Formatos del procedimiento».
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={handlePrint}
              size="sm"
              className=" font-bold gap-1.5 shadow-sm"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir / Guardar en PDF</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Printable Area with standard official letterhead */}
        <div
          id="solicitud-print-area"
          className="bg-white text-slate-900 p-6 sm:p-8 rounded-lg border border-slate-200 font-sans print:border-none print:p-0 print:m-0"
        >
          {/* Institutional Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-red-800 text-white flex items-center justify-center font-serif text-xl font-black shadow-xs shrink-0">
                  PJ
                </div>
                <div>
                  <h1 className="text-sm font-black uppercase tracking-wider text-slate-950 leading-tight">
                    PODER JUDICIAL DEL PERÚ
                  </h1>
                  <h2 className="text-xs font-bold text-slate-700 leading-tight">
                    CORTE SUPERIOR DE JUSTICIA DEL SANTA
                  </h2>
                  <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                    Sistema Integrado de Gestión de Calidad Jurisdiccional (SIGCS) • ISO 9001:2015
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="inline-block px-3 py-1 bg-slate-950 text-white rounded font-mono font-black text-xs tracking-wider">
                  {solicitud.codigo}
                </div>
                <p className="text-[10px] text-slate-500 mt-1 font-semibold">
                  ESTADO: <span className="text-slate-900 uppercase font-bold">{solicitud.estado.replace(/_/g, ' ')}</span>
                </p>
              </div>
            </div>

            <div className="mt-4 text-center">
              <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900 border-t border-b border-slate-200 py-1.5">
                HOJA DE ATENCIÓN Y CONFORMIDAD DE REQUERIMIENTO
              </h3>
            </div>
          </div>

          {/* Section 1: Datos Generales */}
          <div className="mb-5">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-900 bg-slate-100 px-2 py-1 mb-2 border-l-4 border-red-700">
              1. Datos Generales de la Solicitud
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px] border border-slate-200 rounded p-2.5 bg-slate-50/50">
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Área Solicitante:</span>
                <span className="font-semibold text-slate-900">{solicitud.areaSolicitante?.nombre || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Usuario Solicitante:</span>
                <span className="font-semibold text-slate-900">
                  {solicitud.solicitante ? `${solicitud.solicitante.nombres} ${solicitud.solicitante.apellidoPaterno}` : '—'}
                </span>
                {solicitud.solicitante?.dni && (
                  <span className="text-[10px] text-slate-600 block font-mono">DNI: {solicitud.solicitante.dni}</span>
                )}
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Unidad de Gestión:</span>
                <span className="font-semibold text-slate-900">{solicitud.unidadGestion?.nombre || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Área Destino:</span>
                <span className="font-semibold text-slate-900">{solicitud.areaDestino?.nombre || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Procedimiento SGC:</span>
                <span className="font-semibold text-slate-900">
                  {solicitud.procedimientoDestino?.nombre || 'Flujo Institucional SGC'} (
                  {solicitud.procedimientoDestino?.codigo || 'PR-001'})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Prioridad:</span>
                <span className="font-semibold text-slate-900">{solicitud.prioridad}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Fecha y hora de solicitud:</span>
                <span className="font-mono text-slate-800">{fechaHora(solicitud.fechaSolicitud)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Fecha y hora de cierre:</span>
                <span className="font-mono text-slate-800">{fechaHora(solicitud.fechaCierre)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Personal Asignado:</span>
                <span className="font-semibold text-slate-900">
                  {nombreIngeniero ?? 'Pendiente de derivación'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Inicio de la atención:</span>
                <span className="font-mono text-slate-800">{fechaHora(inicioAtencion)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Fin de la atención:</span>
                <span className="font-mono text-slate-800">{fechaHora(finAtencion)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Tiempos:</span>
                <span className="text-slate-800">
                  Atención: <strong>{duracion(inicioAtencion, finAtencion)}</strong>
                  <br />
                  Total (solicitud → cierre): <strong>{duracion(solicitud.fechaSolicitud, solicitud.fechaCierre)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Requerimiento */}
          <div className="mb-5">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-900 bg-slate-100 px-2 py-1 mb-2 border-l-4 border-red-700">
              2. Detalle y Justificación del Requerimiento
            </h4>
            <div className="border border-slate-200 rounded p-3 text-[11px] space-y-2">
              <div>
                <strong className="text-slate-700 text-[10px] uppercase block">Asunto:</strong>
                <p className="font-bold text-slate-950 text-xs">{solicitud.asunto}</p>
              </div>
              {solicitud.servicio && (
                <div>
                  <strong className="text-slate-700 text-[10px] uppercase block">Servicio solicitado:</strong>
                  <p className="text-slate-800">{solicitud.servicio.nombre}</p>
                </div>
              )}
              {solicitud.descripcion?.trim() && (
                <div>
                  <strong className="text-slate-700 text-[10px] uppercase block">Descripción / Sustento:</strong>
                  <p className="text-slate-800 whitespace-pre-line leading-relaxed">{solicitud.descripcion}</p>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Trazabilidad de Etapas */}
          {solicitud.etapas && solicitud.etapas.length > 0 && (
            <div className="mb-5">
              <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-900 bg-slate-100 px-2 py-1 mb-2 border-l-4 border-red-700">
                3. Trazabilidad del Ciclo de Vida SGC ISO 9001
              </h4>
              <div className="border border-slate-200 rounded overflow-hidden">
                <table className="w-full text-left text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase">
                      <th className="p-1.5 w-8 text-center">N°</th>
                      <th className="p-1.5">Etapa / Procedimiento</th>
                      <th className="p-1.5">Responsable</th>
                      <th className="p-1.5 text-center">Estado</th>
                      <th className="p-1.5">Fecha ejecución</th>
                      <th className="p-1.5">Detalle / Observación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {solicitud.etapas.map((etapa) => (
                      <tr key={etapa.id} className="hover:bg-slate-50/50">
                        <td className="p-1.5 text-center font-bold text-slate-500">{etapa.orden}</td>
                        <td className="p-1.5 font-semibold text-slate-900">{etapa.nombre}</td>
                        <td className="p-1.5 text-slate-700">
                          {etapa.responsable
                            ? `${etapa.responsable.nombres} ${etapa.responsable.apellidoPaterno}`
                            : '—'}
                        </td>
                        <td className="p-1.5 text-center">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              etapa.estado === 'COMPLETADO'
                                ? 'bg-emerald-100 text-emerald-800'
                                : etapa.estado === 'EN_PROCESO'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {etapa.estado}
                          </span>
                        </td>
                        <td className="p-1.5 font-mono text-slate-600">
                          {etapa.fechaFinalizacion
                            ? formatShortDate(etapa.fechaFinalizacion)
                            : etapa.fechaInicio
                            ? formatShortDate(etapa.fechaInicio)
                            : '—'}
                        </td>
                        <td className="p-1.5 text-slate-600 italic truncate max-w-xs" title={etapa.observacion || ''}>
                          {etapa.observacion || 'Conforme'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <section className="border-t py-3 space-y-2 text-xs">
            <h3 className="font-bold">4. Registro de atención y cierre</h3>
            <p>Atendido por: {nombreIngeniero ?? 'Pendiente de derivación'}</p>
            <p>Solicitante: {solicitud.solicitante.nombres} {solicitud.solicitante.apellidoPaterno}</p>
            <p>Estado registrado: {solicitud.estado}</p>
            <p>Atención: {fechaHora(inicioAtencion)} → {fechaHora(finAtencion)} ({duracion(inicioAtencion, finAtencion)})</p>
            <p>Fecha y hora de cierre: {fechaHora(solicitud.fechaCierre)}</p>
            <p>La conformidad y las evidencias se consultan en la trazabilidad de la solicitud.</p>
          </section>

          {/* Legal disclaimer */}
          <div className="border-t border-slate-200 pt-3 text-[9px] text-slate-500 text-center leading-tight">
            <p>Resumen generado por SIGCS. Las firmas digitales (Firma PJ) constan en los anexos firmados del procedimiento, descargables desde la solicitud.</p>
            <p className="font-mono text-[8px] text-slate-400 mt-1">
              Registro Único de Trazabilidad: SGC-DOC-{solicitud.codigo}-{solicitud.id} • Generado:{' '}
              {new Date().toLocaleString('es-PE')}
            </p>
          </div>
        </div>

        <DialogFooter className="print:hidden pt-3 border-t flex flex-row items-center justify-between">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button
            type="button"
            onClick={handlePrint}
            size="sm"
            className=" font-bold gap-1.5 shadow-sm"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir / Guardar en PDF</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

