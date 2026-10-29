import { useState } from 'react';
import {
  Building2,
  Laptop,
  Package,
  Users,
  PenTool,
  Mail,
  ClipboardCheck,
  UserCheck,
  Wrench,
  FileText,
  CheckCircle,
  BarChart3,
  Search,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  Monitor,
  Clock,
  ArrowRight,
  Archive,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface FlujoIntegralBannerProps {
  defaultExpanded?: boolean;
  onSelectPillar?: (type: 'TI' | 'LOGISTICA' | 'RRHH') => void;
  onSelectTab?: (tab: string) => void;
}

export function FlujoIntegralBanner({
  defaultExpanded = true,
  onSelectPillar,
  onSelectTab,
}: FlujoIntegralBannerProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <Card className="border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden bg-white dark:bg-slate-950">
      {/* Top Title Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-red-950 to-slate-900 text-white px-5 py-3 flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2">
            <span>SIGCS</span>
            <span className="text-red-400 font-normal">—</span>
            <span>Flujo Integral de Solicitudes de Apoyo</span>
          </h2>
          <p className="text-xs text-slate-300 font-medium">
            Unidad de Gestión: <span className="text-amber-300 font-semibold">Segunda Sala Civil</span>
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-white hover:bg-white/10 text-xs gap-1.5 h-8 px-2.5"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Ocultar Mapa</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Ver Mapa del Flujo</span>
            </>
          )}
        </Button>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-6 bg-slate-50/50 dark:bg-slate-900/20">
          {/* Row 1: Contexto de Origen & Áreas de Apoyo Destino */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Proceso de Origen */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                  <Building2 className="h-7 w-7" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Proceso de origen (contexto):
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Vista de la Causa
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Cuando el personal de la Sala necesita apoyo operativo, registra una solicitud en SIGCS.
                  </p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Antecedente SGC ISO 9001</span>
                <span className="font-semibold text-red-600">Origen Institucional →</span>
              </div>
            </div>

            {/* Right: Áreas de Apoyo Destino */}
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-3 text-center sm:text-left">
                Áreas de apoyo (destino de las solicitudes)
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Informática / TI */}
                <div
                  onClick={() => onSelectPillar?.('TI')}
                  className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                    onSelectPillar
                      ? 'border-blue-200 hover:border-blue-500 hover:shadow-md bg-blue-50/40'
                      : 'border-blue-200 bg-blue-50/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 rounded-md bg-blue-600 text-white shrink-0">
                      <Laptop className="h-4 w-4" />
                    </div>
                    <span className="font-bold text-sm text-blue-950 dark:text-blue-200">
                      Informática / TI
                    </span>
                  </div>
                  <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-medium pl-1">
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" />
                      Soporte técnico
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" />
                      Cambio de clave
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" />
                      Equipos
                    </li>
                  </ul>
                </div>

                {/* 2. Logística */}
                <div
                  onClick={() => onSelectPillar?.('LOGISTICA')}
                  className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                    onSelectPillar
                      ? 'border-emerald-200 hover:border-emerald-500 hover:shadow-md bg-emerald-50/40'
                      : 'border-emerald-200 bg-emerald-50/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 rounded-md bg-emerald-600 text-white shrink-0">
                      <Package className="h-4 w-4" />
                    </div>
                    <span className="font-bold text-sm text-emerald-950 dark:text-emerald-200">
                      Logística
                    </span>
                  </div>
                  <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-medium pl-1">
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                      Tóner
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                      Materiales
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                      Requerimientos
                    </li>
                  </ul>
                </div>

                {/* 3. Gestión Humana */}
                <div
                  onClick={() => onSelectPillar?.('RRHH')}
                  className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                    onSelectPillar
                      ? 'border-orange-200 hover:border-orange-500 hover:shadow-md bg-orange-50/40'
                      : 'border-orange-200 bg-orange-50/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 rounded-md bg-orange-600 text-white shrink-0">
                      <Users className="h-4 w-4" />
                    </div>
                    <span className="font-bold text-sm text-orange-950 dark:text-orange-200">
                      Gestión Humana
                    </span>
                  </div>
                  <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-medium pl-1">
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0" />
                      Capacitación
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0" />
                      Personal
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0" />
                      Competencias
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Los 8 Pasos del Flujo Integral */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Secuencia Operativa del Ciclo de Vida (8 Pasos Estándar)
              </span>
              <span className="text-[11px] text-slate-400">Flujo continuo trazable</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {/* Paso 1 */}
              <div className="p-3 rounded-lg border bg-blue-50/60 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    1
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <PenTool className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                    <span className="font-bold text-xs text-blue-950 dark:text-blue-200 leading-tight">
                      Usuario genera solicitud
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Registra la necesidad y adjunta sustento
                  </p>
                </div>
              </div>

              {/* Paso 2 */}
              <div className="p-3 rounded-lg border bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    2
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <Mail className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    <span className="font-bold text-xs text-emerald-950 dark:text-emerald-200 leading-tight">
                      Área destino recibe
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Logística, Informática o Gestión Humana
                  </p>
                </div>
              </div>

              {/* Paso 3 */}
              <div className="p-3 rounded-lg border bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    3
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <ClipboardCheck className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <span className="font-bold text-xs text-amber-950 dark:text-amber-200 leading-tight">
                      Jefe de área revisa
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Valida, observa o acepta
                  </p>
                </div>
              </div>

              {/* Paso 4 */}
              <div className="p-3 rounded-lg border bg-purple-50/60 dark:bg-purple-950/20 border-purple-200 dark:border-purple-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    4
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <UserCheck className="h-3.5 w-3.5 text-purple-700 shrink-0" />
                    <span className="font-bold text-xs text-purple-950 dark:text-purple-200 leading-tight">
                      Derivación
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Asigna a un responsable
                  </p>
                </div>
              </div>

              {/* Paso 5 */}
              <div className="p-3 rounded-lg border bg-teal-50/60 dark:bg-teal-950/20 border-teal-200 dark:border-teal-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-teal-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    5
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <Wrench className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                    <span className="font-bold text-xs text-teal-950 dark:text-teal-200 leading-tight">
                      Atención
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Se ejecuta el procedimiento del área
                  </p>
                </div>
              </div>

              {/* Paso 6 */}
              <div className="p-3 rounded-lg border bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    6
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <FileText className="h-3.5 w-3.5 text-rose-700 shrink-0" />
                    <span className="font-bold text-xs text-rose-950 dark:text-rose-200 leading-tight">
                      Documentos y evidencias
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Informe, cargo, pecosa, solicitud firmada
                  </p>
                </div>
              </div>

              {/* Paso 7 */}
              <div className="p-3 rounded-lg border bg-cyan-50/60 dark:bg-cyan-950/20 border-cyan-200 dark:border-cyan-900 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-cyan-600 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    7
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <CheckCircle className="h-3.5 w-3.5 text-cyan-700 shrink-0" />
                    <span className="font-bold text-xs text-cyan-950 dark:text-cyan-200 leading-tight">
                      Conformidad solicitante
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Confirma que fue atendido
                  </p>
                </div>
              </div>

              {/* Paso 8 */}
              <div className="p-3 rounded-lg border bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 flex flex-col justify-between">
                <div>
                  <div className="h-6 w-6 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center mb-2 shadow-xs">
                    8
                  </div>
                  <div className="flex items-center gap-1 mb-1">
                    <BarChart3 className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300 shrink-0" />
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100 leading-tight">
                      Cierre y trazabilidad
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Historial completo para auditoría
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Bottom Panels (Resultado para Auditoría & Vistas del Sistema) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Panel Izquierdo: Resultado para Auditoría */}
            <div className="lg:col-span-8 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
                  <CheckCircle className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  Resultado para auditoría (Control de Calidad ISO 9001)
                </h4>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Quién solicitó
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Qué área atendió
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Quién recibió y derivó
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Qué documentos se adjuntaron
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Cuándo se cerró
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2">
                  <Search className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Trazabilidad completa
                  </span>
                </div>
              </div>
            </div>

            {/* Panel Derecho: Vistas del Sistema */}
            <div className="lg:col-span-4 bg-blue-50/50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-900 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 rounded-lg bg-blue-600 text-white shrink-0">
                    <Monitor className="h-4 w-4" />
                  </div>
                  <h4 className="text-sm font-bold text-blue-950 dark:text-blue-200">
                    Vistas del sistema
                  </h4>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectTab?.('mis-solicitudes')}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-blue-200 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="text-blue-600">👤</span>
                    <span>Mis solicitudes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab?.('pendientes-area')}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-blue-200 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="text-amber-600">🕒</span>
                    <span>Pendientes del área</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab?.('derivadas')}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-blue-200 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="text-purple-600">➡️</span>
                    <span>Derivadas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab?.('atendidas')}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-blue-200 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="text-teal-600">✅</span>
                    <span>Atendidas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab?.('cerradas')}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-blue-200 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="text-slate-600">🗄️</span>
                    <span>Cerradas</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

