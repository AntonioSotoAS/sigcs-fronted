import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock, ShieldCheck, PenTool, Award, FileCheck } from 'lucide-react';

interface FirmaDigitalCardProps {
  tipo: 'ATENCION' | 'CONFORMIDAD';
  titulo?: string;
  nombre?: string | null;
  dni?: string | null;
  cargo?: string | null;
  entidad?: string;
  motivo?: string | null;
  fecha?: string | null;
  codigo?: string | null;
  isFirmado: boolean;
  canSign?: boolean;
  onSignClick?: () => void;
  signButtonLabel?: string;
}

export function FirmaDigitalCard({
  tipo,
  titulo,
  nombre,
  dni,
  cargo,
  entidad = 'Corte Superior de Justicia del Santa',
  motivo,
  fecha,
  codigo,
  isFirmado,
  canSign = false,
  onSignClick,
  signButtonLabel,
}: FirmaDigitalCardProps) {
  const defaultTitulo =
    tipo === 'ATENCION'
      ? 'Firma Digital • Atención y Solución Técnica'
      : 'Firma Digital • Conformidad del Solicitante';

  const defaultMotivo =
    tipo === 'ATENCION'
      ? 'Atención y Solución Técnica del Requerimiento'
      : 'Doy V°B° / Conformidad del Servicio Recibido';

  const displayFecha = fecha
    ? new Date(fecha).toLocaleString('es-PE', {
        dateStyle: 'medium',
        timeStyle: 'medium',
      })
    : '';

  return (
    <div
      className={`rounded-xl border-2 transition-all p-3.5 sm:p-4 text-xs font-sans relative ${
        isFirmado
          ? 'bg-gradient-to-br from-slate-50 via-white to-blue-50/30 border-blue-300 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/20 dark:border-blue-800 shadow-xs'
          : 'bg-slate-50/70 border-dashed border-slate-300 dark:bg-slate-900/50 dark:border-slate-700'
      }`}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck
            className={`h-4 w-4 shrink-0 ${
              isFirmado ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400'
            }`}
          />
          <span className="font-bold text-[11px] uppercase tracking-wider text-slate-800 dark:text-slate-200 truncate">
            {titulo || defaultTitulo}
          </span>
        </div>
        {isFirmado ? (
          <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] gap-1 shrink-0 font-semibold px-2 py-0.5">
            <CheckCircle2 className="h-3 w-3" /> Firmado
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="text-[10px] text-amber-700 border-amber-300 bg-amber-50/80 dark:bg-amber-950/40 dark:text-amber-300 shrink-0 font-medium px-2 py-0.5"
          >
            <Clock className="h-3 w-3 mr-1" /> Pendiente
          </Badge>
        )}
      </div>

      {isFirmado ? (
        /* Recuadro de Firma Digital Estilo Oficial Perú (ONPE / PJ) */
        <div className="border border-blue-200 dark:border-blue-900/80 rounded-lg p-3 bg-white/90 dark:bg-slate-950/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Sello institucional gráfico */}
          <div className="flex flex-col items-center justify-center p-2.5 rounded-md bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 shrink-0 sm:w-28 text-center">
            <Award className="h-7 w-7 text-blue-700 dark:text-blue-400 mb-1" />
            <span className="text-[9px] font-black tracking-widest text-blue-950 dark:text-blue-200 uppercase leading-tight">
              FIRMA DIGITAL
            </span>
            <span className="text-[8px] font-medium text-blue-700 dark:text-blue-300 uppercase leading-none mt-0.5">
              SGC ISO 9001
            </span>
            <div className="mt-1.5 flex items-center gap-0.5 text-[8px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-950/60 px-1 py-0.5 rounded">
              <CheckCircle2 className="h-2.5 w-2.5" />
              <span>VÁLIDA</span>
            </div>
          </div>

          {/* Datos del firmante */}
          <div className="space-y-1 text-[11px] leading-tight min-w-0 flex-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-900 dark:text-blue-300 flex items-center gap-1">
              <FileCheck className="h-3 w-3" />
              <span>Firmado digitalmente por:</span>
            </div>

            <p className="font-extrabold text-xs text-slate-900 dark:text-slate-100 uppercase truncate">
              {nombre || 'USUARIO DEL SISTEMA'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 gap-y-0.5 pt-0.5 text-slate-600 dark:text-slate-300">
              <p>
                <strong className="text-slate-800 dark:text-slate-200">DNI:</strong>{' '}
                <span className="font-mono font-medium">{dni || 'N/A'}</span>
              </p>
              <p className="truncate" title={cargo || ''}>
                <strong className="text-slate-800 dark:text-slate-200">Cargo:</strong>{' '}
                {cargo || 'Servidor Judicial'}
              </p>
              <p className="sm:col-span-2 text-slate-500 dark:text-slate-400 text-[10px] truncate">
                <strong className="text-slate-700 dark:text-slate-300">Entidad:</strong> {entidad}
              </p>
              <p className="sm:col-span-2 text-slate-700 dark:text-slate-300 italic text-[10px] pt-0.5">
                <strong>Motivo:</strong> {motivo || defaultMotivo}
              </p>
              <p className="sm:col-span-2 text-slate-800 dark:text-slate-200 text-[10px]">
                <strong>Fecha y Hora:</strong>{' '}
                <span className="font-mono font-semibold text-blue-900 dark:text-blue-300">
                  {displayFecha}
                </span>
              </p>
            </div>

            {codigo && (
              <div className="pt-1">
                <span className="inline-block text-[9px] font-mono font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300/80 dark:border-emerald-800 px-1.5 py-0.5 rounded">
                  Código de Validación: {codigo}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Estado Pendiente */
        <div className="py-3 px-2 text-center space-y-2.5">
          <p className="text-[11px] text-muted-foreground">
            {tipo === 'ATENCION'
              ? 'Pendiente de firma de culminación y solución por parte del personal del área técnica.'
              : 'Pendiente de firma y visto bueno de conformidad por parte del usuario solicitante.'}
          </p>

          {canSign && onSignClick && (
            <Button
              type="button"
              onClick={onSignClick}
              size="sm"
              className={`font-bold gap-1.5 text-xs shadow-xs ${
                tipo === 'ATENCION'
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              {signButtonLabel || (tipo === 'ATENCION' ? 'Firmar Atención' : 'Firmar Conformidad')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

