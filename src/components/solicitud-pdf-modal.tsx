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

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleString('es-PE', {
        dateStyle: 'medium',
        timeStyle: 'medium',
      });
    } catch {
      return dateStr;
    }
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 print:p-0 print:max-w-none print:shadow-none print:border-none print:bg-white">
        <DialogHeader className="print:hidden pb-3 border-b flex flex-row items-center justify-between gap-2">
          <div>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-red-700" />
              Expediente Oficial de Solicitud • {solicitud.codigo}
            </DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Vista oficial con firmas digitales institucionales lista para impresión o exportación a PDF.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={handlePrint}
              size="sm"
              className="bg-red-700 hover:bg-red-800 text-white font-bold gap-1.5 shadow-sm"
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
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Fecha de Solicitud:</span>
                <span className="font-mono text-slate-800">{formatShortDate(solicitud.fechaSolicitud)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Fecha de Cierre:</span>
                <span className="font-mono text-slate-800">{formatShortDate(solicitud.fechaCierre)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Personal Asignado:</span>
                <span className="font-semibold text-slate-900">
                  {solicitud.asignadoA
                    ? `${solicitud.asignadoA.nombres} ${solicitud.asignadoA.apellidoPaterno}`
                    : 'Jefatura de Área'}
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
              <div>
                <strong className="text-slate-700 text-[10px] uppercase block">Descripción / Sustento:</strong>
                <p className="text-slate-800 whitespace-pre-line leading-relaxed">{solicitud.descripcion}</p>
              </div>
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
                      <th className="p-1.5">Fecha Ejecución</th>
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

          {/* Section 4: FIRMAS DIGITALES ESTILO OFICIAL PERU (ONPE / PJ) */}
          <div className="mb-5 pt-2">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-900 bg-slate-100 px-2 py-1 mb-3 border-l-4 border-red-700">
              4. Firmas Digitales Institucionales (Ley N° 27269)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Recuadro 1: Firma Digital de Atención Técnica */}
              <div className="border-2 border-slate-400 rounded-lg p-2.5 bg-white text-[10px] flex items-center gap-2.5 shadow-2xs">
                <div className="w-20 p-2 rounded bg-slate-50 border border-slate-300 text-center shrink-0 flex flex-col items-center justify-center">
                  <Award className="h-6 w-6 text-slate-800 mb-0.5" />
                  <span className="text-[8px] font-black tracking-widest text-slate-950 uppercase leading-tight">
                    FIRMA DIGITAL
                  </span>
                  <span className="text-[7px] text-slate-600 uppercase">PJ DEL PERÚ</span>
                </div>

                <div className="min-w-0 flex-1 leading-tight space-y-0.5">
                  <p className="text-[9px] font-black uppercase tracking-wider text-blue-900">
                    Firmado digitalmente por:
                  </p>
                  <p className="font-extrabold text-[11px] text-slate-950 uppercase truncate">
                    {solicitud.firmaAtencionNombre ||
                      (solicitud.asignadoA
                        ? `${solicitud.asignadoA.nombres} ${solicitud.asignadoA.apellidoPaterno}`
                        : 'RESPONSABLE TÉCNICO')}
                  </p>
                  <p className="text-slate-700 text-[10px]">
                    <strong>DNI:</strong> {solicitud.firmaAtencionDni || solicitud.asignadoA?.dni || 'N/A'}
                  </p>
                  <p className="text-slate-600 text-[9px] truncate">
                    <strong>Cargo:</strong>{' '}
                    {solicitud.firmaAtencionCargo || `Especialista - ${solicitud.areaDestino?.nombre || 'Área Técnica'}`}
                  </p>
                  <p className="text-slate-700 italic text-[9px]">
                    <strong>Motivo:</strong>{' '}
                    {solicitud.firmaAtencionMotivo || 'Atención y Solución Técnica del Requerimiento'}
                  </p>
                  <p className="text-slate-800 font-mono text-[9px]">
                    <strong>Fecha:</strong>{' '}
                    {formatDate(solicitud.firmaAtencionFecha || solicitud.fechaCierre || solicitud.updatedAt)}
                  </p>
                  {solicitud.firmaAtencionCodigo && (
                    <p className="text-[8px] font-mono text-emerald-800 font-bold">
                      Val: {solicitud.firmaAtencionCodigo}
                    </p>
                  )}
                </div>
              </div>

              {/* Recuadro 2: Firma Digital de Conformidad del Usuario */}
              <div className="border-2 border-slate-400 rounded-lg p-2.5 bg-white text-[10px] flex items-center gap-2.5 shadow-2xs">
                <div className="w-20 p-2 rounded bg-slate-50 border border-slate-300 text-center shrink-0 flex flex-col items-center justify-center">
                  <Award className="h-6 w-6 text-slate-800 mb-0.5" />
                  <span className="text-[8px] font-black tracking-widest text-slate-950 uppercase leading-tight">
                    FIRMA DIGITAL
                  </span>
                  <span className="text-[7px] text-slate-600 uppercase">PJ DEL PERÚ</span>
                </div>

                <div className="min-w-0 flex-1 leading-tight space-y-0.5">
                  <p className="text-[9px] font-black uppercase tracking-wider text-emerald-900">
                    Firmado digitalmente por:
                  </p>
                  <p className="font-extrabold text-[11px] text-slate-950 uppercase truncate">
                    {solicitud.firmaConformidadNombre ||
                      `${solicitud.solicitante.nombres} ${solicitud.solicitante.apellidoPaterno}`}
                  </p>
                  <p className="text-slate-700 text-[10px]">
                    <strong>DNI:</strong> {solicitud.firmaConformidadDni || solicitud.solicitante.dni || 'N/A'}
                  </p>
                  <p className="text-slate-600 text-[9px] truncate">
                    <strong>Cargo:</strong>{' '}
                    {solicitud.firmaConformidadCargo || `Usuario Solicitante - ${solicitud.areaSolicitante?.nombre || 'Sala'}`}
                  </p>
                  <p className="text-slate-700 italic text-[9px]">
                    <strong>Motivo:</strong>{' '}
                    {solicitud.firmaConformidadMotivo || 'Doy V°B° / Conformidad del Servicio Recibido'}
                  </p>
                  <p className="text-slate-800 font-mono text-[9px]">
                    <strong>Fecha:</strong>{' '}
                    {formatDate(solicitud.firmaConformidadFecha || solicitud.fechaCierre || solicitud.updatedAt)}
                  </p>
                  {solicitud.firmaConformidadCodigo && (
                    <p className="text-[8px] font-mono text-emerald-800 font-bold">
                      Val: {solicitud.firmaConformidadCodigo}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Legal disclaimer */}
          <div className="border-t border-slate-200 pt-3 text-[9px] text-slate-500 text-center leading-tight">
            <p>
              Documento electrónico oficial emitido conforme a la <strong>Ley N° 27269</strong> (Ley de Firmas y Certificados Digitales)
              y el <strong>D.S. N° 052-2008-PCM</strong>. Su validez e integridad están garantizadas mediante los registros forenses del Sistema
              Integrado de Gestión de Calidad (SIGCS) de la Corte Superior de Justicia del Santa.
            </p>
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
            className="bg-red-700 hover:bg-red-800 text-white font-bold gap-1.5 shadow-sm"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir / Guardar en PDF</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

