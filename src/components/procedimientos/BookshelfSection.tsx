import React from 'react';
import {
  Laptop,
  Users,
  Scale,
  Building2,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  Boxes,
} from 'lucide-react';
import {
  ProcedureBinderCard,
  type ProcedureBinderCardProps,
} from './ProcedureBinderCard';
import type { Procedimiento } from '@/modules/procedimiento/types';

export interface BookshelfSectionProps {
  areaNombre: string;
  procedimientos: (Procedimiento & {
    estadoVisual?: any;
    areaNombreCustom?: string;
  })[];
  onSelectProcedimiento?: (p: Procedimiento) => void;
  onViewFile?: (p: Procedimiento) => void;
}

export const BookshelfSection: React.FC<BookshelfSectionProps> = ({
  areaNombre,
  procedimientos,
  onSelectProcedimiento,
  onViewFile,
}) => {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -350 : 350;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  // Ícono representativo de la placa según el área
  const getAreaIcon = () => {
    const a = areaNombre.toLowerCase();
    if (a.includes('infor') || a.includes('ti') || a.includes('tecnol')) {
      return <Laptop className="h-4 w-4 text-sky-400 shrink-0" />;
    }
    if (a.includes('upd') || a.includes('calidad') || a.includes('planific')) {
      return <Users className="h-4 w-4 text-amber-400 shrink-0" />;
    }
    if (a.includes('sala') || a.includes('civil') || a.includes('jurisdic')) {
      return <Scale className="h-4 w-4 text-emerald-400 shrink-0" />;
    }
    if (a.includes('logist') || a.includes('abastec')) {
      return <Boxes className="h-4 w-4 text-emerald-400 shrink-0" />;
    }
    return <Building2 className="h-4 w-4 text-amber-400 shrink-0" />;
  };

  return (
    <div className="relative group/shelf select-none">
      {/* CONTENEDOR PRINCIPAL DEL ESTANTE DE MADERA */}
      <div className="relative rounded-xl overflow-hidden shadow-2xl border border-[#3b1d11]">
        {/* FONDO: PARED POSTERIOR DE MADERA DE NOGAL CÁLIDO */}
        <div
          className="relative px-4 pt-5 pb-0"
          style={{
            background:
              'linear-gradient(180deg, #1b0d07 0%, #29150d 30%, #341a10 70%, #231109 100%)',
          }}
        >
          {/* TIRA DE LUZ LED CÁLIDA SUPERIOR (Efecto Iluminación de Biblioteca) */}
          <div className="absolute top-0 inset-x-0 h-4 bg-gradient-to-b from-amber-300/40 via-amber-500/15 to-transparent pointer-events-none" />
          <div className="absolute top-0 inset-x-6 h-[2px] bg-gradient-to-r from-transparent via-amber-200/80 to-transparent blur-[1px] pointer-events-none" />
          <div className="absolute -top-10 inset-x-12 h-24 bg-amber-400/15 blur-2xl pointer-events-none" />

          {/* LATERALES DEL MUEBLE (Jambas verticales de madera) */}
          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/60 to-transparent pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/60 to-transparent pointer-events-none" />

          {/* CABECERA INTERNA: PLACA METÁLICA DE ÁREA Y CONTADOR */}
          <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
            {/* PLACA METÁLICA DE ÁREA (Estilo idéntico a la imagen) */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-md bg-zinc-950/90 border border-zinc-700/80 shadow-md backdrop-blur-xs">
              {getAreaIcon()}
              <div className="flex flex-col">
                <span className="text-xs md:text-sm font-extrabold tracking-wider text-white uppercase font-sans">
                  {areaNombre}
                </span>
                <span className="h-[1.5px] w-full bg-gradient-to-r from-amber-500/60 to-transparent -mt-0.5" />
              </div>
            </div>

            {/* CONTADOR DE ARCHIVADORES EN EL ESTANTE */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-amber-200/80 bg-black/40 px-2.5 py-1 rounded-full border border-amber-500/20">
                {procedimientos.length}{' '}
                {procedimientos.length === 1 ? 'archivador' : 'archivadores'}
              </span>

              {/* Botones de navegación horizontal */}
              {procedimientos.length > 5 && (
                <div className="hidden sm:flex items-center gap-1">
                  <button
                    onClick={() => scroll('left')}
                    className="p-1 rounded bg-black/40 hover:bg-black/70 text-amber-200/80 hover:text-white border border-amber-500/20 transition-colors"
                    title="Desplazar a la izquierda"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => scroll('right')}
                    className="p-1 rounded bg-black/40 hover:bg-black/70 text-amber-200/80 hover:text-white border border-amber-500/20 transition-colors"
                    title="Desplazar a la derecha"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* HILERA DE ARCHIVADORES STANDING (Contenedor horizontal) */}
          <div
            ref={scrollRef}
            className="flex items-end gap-3.5 md:gap-4 overflow-x-auto pb-1.5 pt-2 px-1 scroll-smooth scrollbar-none"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {procedimientos.length === 0 ? (
              <div className="w-full py-16 flex flex-col items-center justify-center text-center text-amber-200/60">
                <FolderOpen className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-xs font-medium">
                  No hay procedimientos registrados en este estante.
                </p>
              </div>
            ) : (
              procedimientos.map((item) => (
                <ProcedureBinderCard
                  key={item.id || item.codigo}
                  procedimiento={item}
                  onSelect={onSelectProcedimiento}
                  onViewFile={onViewFile}
                />
              ))
            )}
          </div>
        </div>

        {/* BALDA DE MADERA MACIZA (SUPERFICIE DEL ESTANTE) */}
        <div className="relative z-10">
          {/* Superficie superior iluminada del tablón */}
          <div
            className="h-3.5 border-t border-amber-400/40 shadow-[inset_0_2px_4px_rgba(255,255,255,0.2)]"
            style={{
              background:
                'linear-gradient(90deg, #381d11 0%, #542d1b 20%, #693822 50%, #542d1b 80%, #381d11 100%)',
            }}
          />
          {/* Canto frontal grueso de la madera */}
          <div
            className="h-5 md:h-6 border-b border-black/80 flex items-center px-4"
            style={{
              background:
                'linear-gradient(180deg, #3d1f12 0%, #251109 50%, #150804 100%)',
            }}
          >
            {/* Detalle de veta de madera tenue */}
            <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-amber-500/20 to-transparent" />
          </div>
        </div>
      </div>

      {/* SOMBRA INFERIOR PROYECTADA POR EL MUEBLE COMPLETO */}
      <div className="h-3 w-[98%] mx-auto bg-black/40 blur-md -mt-1 rounded-full pointer-events-none" />
    </div>
  );
};
export default BookshelfSection;

