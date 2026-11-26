import { useNavigate } from 'react-router-dom';
import { PencilIcon } from 'lucide-react';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { HistorialVersiones } from '@/components/procedimientos/VersionesProcedimiento';
import { FormatosHistoricosPanel } from '@/components/procedimientos/FormatosHistoricosPanel';
import { useGetHistoricosQuery } from '@/modules/formato/api/formatoApi';
import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Paperclip,
  FileSpreadsheet,
  FileText,
  Calendar,
  Building2,
  User,
  CheckCircle2,
  Landmark,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Procedimiento } from '@/modules/procedimiento/types';

export interface ProcedureCoverViewProps {
  procedimiento: Procedimiento;
  onBack: () => void;
  onOpenProcedure: () => void;
}

export const ProcedureCoverView: React.FC<ProcedureCoverViewProps> = ({
  procedimiento,
  onBack,
  onOpenProcedure,
}) => {
  const navigate = useNavigate();
  const { tienePermiso } = usePermisosGestion();
  const areaNombre = (procedimiento.area?.nombre || 'Sin área').toUpperCase();

  const responsableName = procedimiento.responsable
    ? `${procedimiento.responsable.nombres || ''} ${
        procedimiento.responsable.apellidoPaterno || ''
      }`.trim()
    : 'Sin responsable asignado';

  const formatosCount = procedimiento.pathFormatos?.length || 0;
  const { data: historicos = [] } = useGetHistoricosQuery(procedimiento.id);
  const fechaAprobacion = procedimiento.createdAt
    ? new Date(procedimiento.createdAt).getFullYear()
    : '—';

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-in fade-in-50 duration-300 pb-12">
      {/* BARRA SUPERIOR DE NAVEGACIÓN */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          className="gap-2 text-xs font-semibold bg-card hover:bg-muted/60 shadow-2xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver a la Biblioteca</span>
        </Button>

        <div className="flex items-center gap-2">
          {tienePermiso('procedimientos.editar') && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate(`/inicio/procesos/editar/${procedimiento.id}`)}>
              <PencilIcon className="h-3.5 w-3.5" />
              Editar procedimiento
            </Button>
          )}
          <Badge
            variant="outline"
            className="text-xs font-bold px-2.5 py-0.5 bg-red-50 text-brand-red border-red-200"
          >
            Paso 2 • Portada del Archivador
          </Badge>
        </div>
      </div>

      {/* CARÁTULA REALISTA 3D DEL ARCHIVADOR */}
      <div className="relative mx-auto w-full max-w-[430px] rounded-r-xl rounded-l-md shadow-[0_25px_60px_rgba(0,0,0,0.35),0_5px_15px_rgba(0,0,0,0.2)] border border-zinc-300/80 bg-zinc-200 p-2 sm:p-2.5 transition-transform duration-300">
        {/* LOMO LATERAL DERECHO VISIBLE (Efecto Archivador de Palanca de Perfil) */}
        <div className="absolute inset-y-0 right-0 w-8 md:w-9 bg-gradient-to-r from-zinc-800 via-zinc-900 to-zinc-950 rounded-r-xl border-l border-zinc-700/80 shadow-inner flex flex-col justify-between items-center py-6 text-white pointer-events-none">
          <div className="h-10" />

          {/* Texto vertical en el lomo */}
          <div
            className="text-[10px] font-mono tracking-widest uppercase font-bold text-zinc-300/80 select-none whitespace-nowrap"
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
            }}
          >
            {areaNombre}
          </div>

          {/* Ojal metálico en el lomo derecho */}
          <div className="w-6 h-6 rounded-full border-2 border-zinc-400 bg-zinc-950 shadow-inner flex items-center justify-center">
            <div className="w-1 h-1 rounded-full bg-zinc-700" />
          </div>
        </div>

        {/* CARÁTULA FRONTAL BLANCA / TEXTURADA (Spine Front Cover) */}
        <div className="mr-6 md:mr-7 rounded-md bg-white text-zinc-900 p-6 md:p-8 shadow-[inset_0_1px_3px_rgba(0,0,0,0.1),0_2px_8px_rgba(0,0,0,0.06)] border border-zinc-200/90 flex flex-col justify-between min-h-[520px]">
          {/* 1. Encabezado Oficial SIGCS */}
          <div className="flex items-center gap-3 border-b border-zinc-200 pb-4">
            <div className="p-2 rounded-xl bg-red-600 text-white shadow-sm shrink-0">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-brand-red">SIGCS</p>
              <p className="text-[10px] font-semibold tracking-wider uppercase text-zinc-500">
                Sistema de Gestión de Calidad
              </p>
            </div>
          </div>

          {/* 2. Título Central y Código del Procedimiento */}
          <div className="my-auto py-6 space-y-4 text-center">
            <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">
              Procedimiento Operativo Estandarizado
            </p>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-zinc-900 leading-tight uppercase">
              {procedimiento.nombre}
            </h1>
            <div className="pt-2">
              <span className="inline-block max-w-full break-all text-xl md:text-2xl font-black font-mono leading-snug text-red-600 tracking-wide">
                {procedimiento.codigo}
              </span>
            </div>
          </div>

          {/* 3. Tabla de Metadatos Institucionales */}
          <div className="border-t border-zinc-200 pt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-zinc-100">
              <span className="flex items-center gap-2 text-zinc-500 font-medium">
                <Building2 className="h-3.5 w-3.5 text-zinc-400" />
                Unidad de Gestión
              </span>
              <span className="font-bold text-zinc-800">{areaNombre}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-zinc-100">
              <span className="flex items-center gap-2 text-zinc-500 font-medium">
                <Layers className="h-3.5 w-3.5 text-zinc-400" />
                Versión
              </span>
              <span className="font-bold font-mono text-zinc-800">
                v{procedimiento.version || '1.0'}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-zinc-100">
              <span className="flex items-center gap-2 text-zinc-500 font-medium">
                <User className="h-3.5 w-3.5 text-zinc-400" />
                Responsable
              </span>
              <span className="font-bold text-zinc-800 truncate max-w-[200px]" title={responsableName}>
                {responsableName}
              </span>
            </div>

            <div className="flex items-center justify-between py-1">
              <span className="flex items-center gap-2 text-zinc-500 font-medium">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                Registro SGC
              </span>
              <span className="font-bold font-mono text-zinc-800">{fechaAprobacion}</span>
            </div>
          </div>

          {/* 4. Pie Institucional */}
          <div className="pt-4 mt-2 border-t border-red-600/30 text-center">
            <p className="text-[9px] font-bold tracking-wider uppercase text-zinc-600">
              Corte Superior de Justicia del Santa
            </p>
            <p className="text-[8px] font-medium text-zinc-400">
              {areaNombre} • Alcance ISO 9001:2015
            </p>
          </div>
        </div>
      </div>

      {/* BOTÓN PROMINENTE "ABRIR PROCEDIMIENTO" */}
      <div className="flex flex-col items-center gap-4 pt-2">
        <Button
          onClick={onOpenProcedure}
          size="lg"
          className="w-full max-w-md h-13 rounded-xl font-extrabold text-base shadow-xl gap-2 transition-transform active:scale-98"
        >
          <BookOpen className="h-5 w-5" />
          <span>Abrir procedimiento</span>
          <ChevronRight className="h-5 w-5 ml-1" />
        </Button>

        {/* FILA DE PASTILLAS RESUMEN DE METADATOS */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground pt-1">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border shadow-2xs font-medium">
            <Paperclip className="h-3.5 w-3.5 text-blue-600" />
            <span>Formatos:</span>
            <strong className="text-foreground">{formatosCount} archivo(s)</strong>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border shadow-2xs font-medium">
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Históricos:</span>
            <strong className="text-foreground">{historicos.length} PDF</strong>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border shadow-2xs font-medium">
            <FileText className="h-3.5 w-3.5 text-amber-600" />
            <span>PDF:</span>
            <strong className="text-foreground">{procedimiento.pathPdf ? 'Registrado' : 'Sin PDF'}</strong>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border shadow-2xs font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>Estado:</span>
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
              Activo
            </Badge>
          </div>
        </div>
      </div>
      {/* HISTORIAL DE VERSIONES */}
      <HistorialVersiones procedimiento={procedimiento} />
      {/* FORMATOS HISTÓRICOS (solo consulta; se suben desde la administración) */}
      <FormatosHistoricosPanel procedimiento={procedimiento} puedeSubir={false} />
    </div>
  );
};
export default ProcedureCoverView;

