import React from 'react';
import {
  Landmark,
  Laptop,
  Users,
  Scale,
  Building2,
  FileText,
  Boxes,
  FileCheck2,
  Eye,
  Download,
  Pencil,
  ChevronRight,
} from 'lucide-react';
import type { Procedimiento } from '@/modules/procedimiento/types';

export type EstadoProcedimientoVisual = 'ACTIVO' | 'VIGENTE' | 'REVISION' | 'BORRADOR';

export interface ProcedureBinderCardProps {
  procedimiento: Procedimiento & {
    estadoVisual?: EstadoProcedimientoVisual;
    areaNombreCustom?: string;
  };
  onSelect?: (procedimiento: Procedimiento) => void;
  onViewFile?: (procedimiento: Procedimiento) => void;
}

const estadoBadgeConfig: Record<
  EstadoProcedimientoVisual,
  { label: string; className: string }
> = {
  ACTIVO: {
    label: 'Activo',
    className: 'bg-red-600 text-white shadow-xs',
  },
  VIGENTE: {
    label: 'Vigente',
    className: 'bg-emerald-600 text-white shadow-xs',
  },
  REVISION: {
    label: 'Revisión',
    className: 'bg-slate-700 text-white shadow-xs',
  },
  BORRADOR: {
    label: 'Borrador',
    className: 'bg-zinc-400 text-zinc-900 shadow-xs',
  },
};

export const ProcedureBinderCard: React.FC<ProcedureBinderCardProps> = ({
  procedimiento,
  onSelect,
  onViewFile,
}) => {
  const areaNombre = (
    procedimiento.areaNombreCustom ||
    procedimiento.area?.nombre ||
    'GESTIÓN'
  ).toUpperCase();

  // Determinar estado visual
  const estadoVisual: EstadoProcedimientoVisual =
    procedimiento.estadoVisual ||
    (procedimiento.activo ? (procedimiento.esPrincipal ? 'VIGENTE' : 'ACTIVO') : 'BORRADOR');

  const badge = estadoBadgeConfig[estadoVisual] || estadoBadgeConfig.ACTIVO;

  // Estilo temático del lomo exterior según el área
  const getBinderTheme = () => {
    const a = areaNombre.toLowerCase();
    if (a.includes('infor') || a.includes('ti') || a.includes('tecnol')) {
      // Negro carbón con textura vinilo / cuero sintético
      return {
        spineBg: 'bg-gradient-to-r from-zinc-950 via-zinc-850 to-zinc-900 text-white',
        border: 'border-zinc-800/80',
        ringOuter: 'border-zinc-400 bg-gradient-to-b from-zinc-300 via-zinc-400 to-zinc-600',
        areaIcon: <Laptop className="h-3 w-3 text-zinc-600 shrink-0" />,
      };
    }
    if (a.includes('upd') || a.includes('calidad') || a.includes('planific')) {
      // Rojo judicial tradicional PJ profundo
      return {
        spineBg: 'bg-gradient-to-r from-red-950 via-red-700 to-red-900 text-white',
        border: 'border-red-900/60',
        ringOuter: 'border-zinc-300 bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-500',
        areaIcon: <Users className="h-3 w-3 text-brand-red shrink-0" />,
      };
    }
    if (a.includes('sala') || a.includes('civil') || a.includes('jurisdic')) {
      // Gris metálico / titanio ejecutivo
      return {
        spineBg: 'bg-gradient-to-r from-zinc-300 via-zinc-100 to-zinc-300 text-zinc-900',
        border: 'border-zinc-400/80',
        ringOuter: 'border-zinc-400 bg-gradient-to-b from-zinc-300 via-zinc-500 to-zinc-700',
        areaIcon: <Scale className="h-3 w-3 text-zinc-800 shrink-0" />,
      };
    }
    if (a.includes('logist') || a.includes('abastec')) {
      // Verde institucional
      return {
        spineBg: 'bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-950 text-white',
        border: 'border-emerald-900/60',
        ringOuter: 'border-zinc-300 bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-500',
        areaIcon: <Boxes className="h-3 w-3 text-emerald-800 shrink-0" />,
      };
    }
    // Default: Antracita ejecutivo
    return {
      spineBg: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white',
      border: 'border-slate-800',
      ringOuter: 'border-zinc-400 bg-gradient-to-b from-zinc-300 via-zinc-400 to-zinc-600',
      areaIcon: <Building2 className="h-3 w-3 text-slate-750 shrink-0" />,
    };
  };

  const theme = getBinderTheme();
  const hasFormatos = Boolean(procedimiento.pathFormatos && procedimiento.pathFormatos.length > 0);

  return (
    <div
      onClick={() => onSelect?.(procedimiento)}
      className="group relative select-none cursor-pointer flex flex-col justify-between"
      style={{ perspective: 1000 }}
    >
      {/* CUERPO DEL ARCHIVADOR FÍSICO VERTICAL */}
      <div
        className={`
          relative w-36 md:w-40 min-w-[144px] md:min-w-[155px] h-[348px] md:h-[365px]
          rounded-t-md rounded-b-[4px]
          ${theme.spineBg}
          border-t border-l ${theme.border}
          shadow-[2px_10px_20px_rgba(0,0,0,0.5),-1px_0_3px_rgba(255,255,255,0.1)_inset]
          flex flex-col justify-between p-2.5 md:p-3
          transition-all duration-300 ease-out
          group-hover:-translate-y-4 group-hover:shadow-[0_22px_32px_-4px_rgba(0,0,0,0.7),0_0_15px_rgba(251,191,36,0.25)]
          group-hover:brightness-105 active:scale-98
        `}
      >
        {/* Lomo: Curvatura y resaltes 3D */}
        <div className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-white/15 to-transparent pointer-events-none rounded-tl-md" />
        <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/50 to-transparent pointer-events-none rounded-tr-md" />

        {/* 1. EMBLEMA INSTITUCIONAL SUPERIOR */}
        <div className="flex flex-col items-center justify-center pt-0.5">
          <div className="p-1 rounded-full bg-black/20 backdrop-blur-xs border border-white/10 shadow-inner">
            <Landmark className="h-3.5 w-3.5 opacity-80" />
          </div>
        </div>

        {/* 2. ETIQUETA INSERTADA BLANCA (Spine Card Slot) */}
        <div className="my-auto rounded-[3px] bg-white text-zinc-900 p-2.5 h-[225px] md:h-[235px] flex flex-col justify-between shadow-[inset_0_1px_3px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.15)] border border-zinc-300/80">
          {/* CÓDIGO DEL PROCEDIMIENTO */}
          <div className="text-center border-b border-zinc-200 pb-1.5">
            <p className="text-[10px] md:text-[11px] font-extrabold font-mono leading-tight text-brand-red tracking-normal break-all">
              {procedimiento.codigo}
            </p>
          </div>

          {/* NOMBRE DEL PROCEDIMIENTO */}
          <div className="flex-1 flex items-center justify-center py-1">
            <p
              className="text-[11px] md:text-xs font-bold leading-snug text-center text-zinc-850 line-clamp-3 md:line-clamp-4"
              title={procedimiento.nombre}
            >
              {procedimiento.nombre}
            </p>
          </div>

          {/* ÁREA, VERSIÓN Y FORMATO */}
          <div className="border-t border-zinc-200 pt-1.5 space-y-1">
            <div className="flex items-center justify-center gap-1">
              {theme.areaIcon}
              <p
                className="text-[9px] md:text-[10px] font-bold text-zinc-600 truncate max-w-[105px]"
                title={areaNombre}
              >
                {areaNombre}
              </p>
            </div>

            <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500 px-1 font-semibold">
              <span>v{procedimiento.version || '1.0'}</span>
              {hasFormatos && (
                <span className="inline-flex items-center text-red-600" title="Contiene formatos adjuntos">
                  <FileText className="h-2.5 w-2.5" />
                </span>
              )}
            </div>

            {/* PILL DE ESTADO */}
            <div className="flex justify-center pt-0.5">
              <span
                className={`text-[9px] md:text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wide ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>
          </div>
        </div>

        {/* 3. OJAL METÁLICO DE EXTRACCIÓN (Finger Ring Grommet) */}
        <div className="flex justify-center items-center pb-0.5">
          <div
            className={`w-8 h-8 md:w-9 md:h-9 rounded-full ${theme.ringOuter} p-[2.5px] shadow-[0_2px_4px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.7)]`}
            title="Agujero de extracción de archivador"
          >
            <div className="w-full h-full rounded-full bg-zinc-950 shadow-[inset_0_3px_6px_rgba(0,0,0,0.95)] flex items-center justify-center group-hover:bg-zinc-900 transition-colors">
              <div className="w-1.5 h-1.5 rounded-full bg-zinc-800/80 shadow-inner" />
            </div>
          </div>
        </div>

        {/* Botón flotante de acción rápida en hover */}
        <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-y-1 group-hover:translate-y-0 z-20">
          <div className="p-1 rounded-full bg-red-600 text-white shadow-lg hover:bg-brand-red">
            <Eye className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>

      {/* SOMBRA DE CONTACTO CON EL ESTANTE */}
      <div className="mx-auto w-4/5 h-2.5 bg-black/60 blur-[3px] rounded-full -mt-1 group-hover:w-3/5 group-hover:blur-[6px] group-hover:opacity-40 transition-all duration-300" />
    </div>
  );
};
export default ProcedureBinderCard;

