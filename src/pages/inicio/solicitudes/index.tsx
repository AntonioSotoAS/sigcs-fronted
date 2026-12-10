import { ClipboardListIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
import { useState, useMemo } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  PlusIcon,
  Search,
  Loader2,
  ClipboardList,
  Clock,
  CheckCircle2,
  ArrowRight,
  Archive,
} from 'lucide-react';
import {
  useGetMisSolicitudesQuery,
  useGetMisPendientesQuery,
  useGetBandejaAreaQuery,
  useGetSolicitudesQuery,
} from '@/modules/solicitud/api/solicitudApi';
import { useAppSelector } from '@/store/hooks';
import type { Solicitud } from '@/modules/solicitud/types';
import { skipToken } from '@reduxjs/toolkit/query';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { DerivarSolicitudDialog } from '@/components/solicitudes/DerivarSolicitudDialog';
import { useAreaApoyo } from '@/modules/area/hooks/useAreaApoyo';
import { DatePicker } from "@/components/ui/date-picker"

type GrupoFiltro = 'todas' | 'pendiente-derivar' | 'derivado' | 'en-atencion' | 'cierre';

/**
 * 4 estados para simplificar la vista. El detalle de cada paso (por aprobar, derivado al área,
 * derivado al responsable…) se sigue viendo en la etiqueta de la columna Estado.
 */
const ESTADOS_GRUPO: Record<Exclude<GrupoFiltro, 'todas'>, string[]> = {
  'pendiente-derivar': ['PENDIENTE_APROBACION', 'OBSERVADA_ORIGEN', 'DEVUELTA', 'REGISTRADA', 'PENDIENTE_DERIVACION'],
  derivado: ['ASIGNADA'],
  'en-atencion': ['EN_PROCESO', 'EN_ATENCION', 'EN_REVISION', 'OBSERVADA'],
  cierre: ['CERRADA', 'CONFORME', 'RECHAZADA'],
};

const grupoDeEstado = (estado: string): Exclude<GrupoFiltro, 'todas'> | null =>
  (Object.keys(ESTADOS_GRUPO) as Exclude<GrupoFiltro, 'todas'>[]).find((g) => ESTADOS_GRUPO[g].includes(estado)) ?? null;

const GRUPOS: { id: GrupoFiltro; etiqueta: string; ayuda: string; icono: typeof ClipboardList; texto: string; anillo: string }[] = [
  { id: 'todas', etiqueta: 'Todas', ayuda: 'Todas las de este módulo', icono: ClipboardList, texto: 'text-slate-700', anillo: 'ring-slate-300' },
  { id: 'pendiente-derivar', etiqueta: 'Pendiente de derivar', ayuda: 'Por aprobar o por asignar', icono: Clock, texto: 'text-amber-700', anillo: 'ring-amber-300' },
  { id: 'derivado', etiqueta: 'Derivado', ayuda: 'Asignadas al responsable', icono: ArrowRight, texto: 'text-purple-700', anillo: 'ring-purple-300' },
  { id: 'en-atencion', etiqueta: 'En atención', ayuda: 'Atendiéndose o por conformidad', icono: CheckCircle2, texto: 'text-blue-700', anillo: 'ring-blue-300' },
  { id: 'cierre', etiqueta: 'Cierre', ayuda: 'Cerradas o rechazadas', icono: Archive, texto: 'text-emerald-700', anillo: 'ring-emerald-300' },
];

const TAB_ANTIGUA: Record<string, GrupoFiltro> = {
  'por-aprobar': 'pendiente-derivar', 'derivado-area': 'pendiente-derivar', 'pendientes-area': 'pendiente-derivar',
  'bandeja-area': 'pendiente-derivar', derivadas: 'derivado', atendidas: 'en-atencion', 'mis-pendientes': 'en-atencion', cerradas: 'cierre',
};

export type ModoSolicitudes = 'enviadas' | 'recibidas';

/** /inicio/solicitudes: las áreas de apoyo van a Recibidas; las demás a Requerimientos. */
export function SolicitudesInicio() {
  const { esApoyo, cargando } = useAreaApoyo();
  if (cargando) return null;
  return <Navigate to={esApoyo ? '/inicio/solicitudes/recibidas' : '/inicio/solicitudes/requerimientos'} replace />;
}

const TEXTOS_MODO: Record<ModoSolicitudes, { titulo: string; descripcion: string }> = {
  enviadas: { titulo: 'Requerimientos', descripcion: 'Lo que tú o tu área piden a otras áreas de apoyo (Informática, Logística, Gestión Humana…).' },
  recibidas: { titulo: 'Solicitudes', descripcion: 'Lo que llega a tu área de apoyo para derivar al responsable y atender.' },
};

/** Fecha local en formato yyyy-mm-dd (para los campos de fecha). */
const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const rangoMes = () => {
  const hoy = new Date();
  return { desde: isoLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: isoLocal(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)) };
};
const rangoAnio = () => {
  const y = new Date().getFullYear();
  return { desde: `${y}-01-01`, hasta: `${y}-12-31` };
};

export function SolicitudesPage({ modo = 'enviadas' }: { modo?: ModoSolicitudes }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabRaw = searchParams.get('tab') ?? 'todas';
  const tabParam: GrupoFiltro = GRUPOS.some((g) => g.id === tabRaw) ? (tabRaw as GrupoFiltro) : TAB_ANTIGUA[tabRaw] ?? 'todas';

  const currentUser = useAppSelector((state) => state.auth.user);
  const userAreaId = currentUser?.area?.id;

  const {
    gestionId,
    tienePermiso,
  } = usePermisosGestion();

  const puedeLeerTodas = tienePermiso('solicitudes.leer');

  const [activeTab, setActiveTab] = useState<GrupoFiltro>(tabParam);
  const [search, setSearch] = useState('');
  const [aDerivar, setADerivar] = useState<Solicitud | null>(null);
  // Rango de fechas: por defecto, el mes actual
  const [rango, setRango] = useState<{ desde: string; hasta: string }>(rangoMes);

  // Derivar (antes en la Bandeja de área): solo el responsable del área destino o el superadmin
  const puedeDerivarSol = (sol: Solicitud) =>
    modo === 'recibidas' &&
    tienePermiso('solicitudes.derivar') &&
    sol.unidadGestion?.id === gestionId &&
    ['REGISTRADA', 'PENDIENTE_DERIVACION'].includes(sol.estado) &&
    (esSuperadmin(currentUser) || (!!currentUser?.id && sol.areaDestino?.responsable?.id === currentUser.id));

  // Fuentes según permisos: se unen todas en una sola lista (sin duplicados)
  const {
    currentData: misSolicitudes = [],
    isFetching: isLoadingMis,
  } = useGetMisSolicitudesQuery(
    gestionId !== null &&
      tienePermiso('solicitudes.leer_propias')
      ? gestionId
      : skipToken,
  );

  const {
    currentData: misPendientes = [],
    isFetching: isLoadingPendientes,
  } = useGetMisPendientesQuery(
    gestionId !== null &&
      tienePermiso('solicitudes.leer_pendientes')
      ? gestionId
      : skipToken,
  );

  const {
    currentData: bandejaArea = [],
    isFetching: isLoadingArea,
  } = useGetBandejaAreaQuery(
    gestionId !== null &&
      userAreaId !== undefined &&
      tienePermiso('solicitudes.leer_bandeja')
      ? {
        unidadGestionId: gestionId,
        areaId: userAreaId,
      }
      : skipToken,
  );

  const {
    currentData: todasSolicitudes = [],
    isFetching: isLoadingTodas,
  } = useGetSolicitudesQuery(
    gestionId !== null && puedeLeerTodas
      ? gestionId
      : skipToken,
  );

  const poolSolicitudes = useMemo(() => {
    const combined = [
      ...todasSolicitudes,
      ...misSolicitudes,
      ...bandejaArea,
      ...misPendientes,
    ];
    const desde = rango.desde ? new Date(`${rango.desde}T00:00:00`).getTime() : -Infinity;
    const hasta = rango.hasta ? new Date(`${rango.hasta}T23:59:59.999`).getTime() : Infinity;
    return Array.from(
      new Map(combined.map((solicitud) => [solicitud.id, solicitud])).values(),
    )
      .filter((s) => {
        const t = new Date(s.fechaSolicitud).getTime();
        return t >= desde && t <= hasta;
      })
      .sort((a, b) => new Date(b.fechaSolicitud).getTime() - new Date(a.fechaSolicitud).getTime());
  }, [todasSolicitudes, misSolicitudes, bandejaArea, misPendientes, rango]);

  // Enviadas: las pidió el usuario o su área. Recibidas: llegan a su área, o las tiene / atendió él.
  const [verTodaLaGestion, setVerTodaLaGestion] = useState(false);
  const solicitudesModulo = useMemo(() => {
    if (puedeLeerTodas && verTodaLaGestion) return poolSolicitudes;
    const yo = currentUser?.id;
    return poolSolicitudes.filter((s) => {
      if (modo === 'enviadas') {
        return s.solicitante?.id === yo || s.jefeSolicitante?.id === yo ||
          (userAreaId !== undefined && s.areaSolicitante?.id === userAreaId);
      }
      const atendio = s.etapas?.find((e) => e.tipoPaso === 'EJECUCION')?.responsable?.id;
      return (userAreaId !== undefined && s.areaDestino?.id === userAreaId) ||
        s.asignadoA?.id === yo || atendio === yo || s.areaDestino?.responsable?.id === yo;
    });
  }, [poolSolicitudes, modo, currentUser?.id, userAreaId, puedeLeerTodas, verTodaLaGestion]);

  const porGrupo = useMemo(() => {
    const grupos: Record<GrupoFiltro, Solicitud[]> = {
      todas: solicitudesModulo,
      'pendiente-derivar': [],
      derivado: [],
      'en-atencion': [],
      cierre: [],
    };
    for (const s of solicitudesModulo) {
      const g = grupoDeEstado(s.estado);
      if (g) grupos[g].push(s);
    }
    return grupos;
  }, [poolSolicitudes]);

  const currentList = porGrupo[activeTab] ?? solicitudesModulo;

  const filteredList = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return currentList;
    return currentList.filter(
      (s) =>
        s.codigo.toLowerCase().includes(q) ||
        s.asunto.toLowerCase().includes(q) ||
        s.areaDestino?.nombre?.toLowerCase().includes(q) ||
        s.procedimientoDestino?.nombre?.toLowerCase().includes(q) ||
        s.solicitante?.nombres?.toLowerCase().includes(q) ||
        s.solicitante?.apellidoPaterno?.toLowerCase().includes(q)
    );
  }, [currentList, search]);

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE_APROBACION':
        return <Badge className="bg-sky-100 text-sky-800 border-sky-300 hover:bg-sky-100">Por aprobar</Badge>;
      case 'OBSERVADA_ORIGEN':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-100">Observada por el jefe</Badge>;
      case 'DEVUELTA':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-100">Devuelta</Badge>;
      case 'RECHAZADA':
        return <Badge variant="destructive">Rechazada</Badge>;
      case 'PENDIENTE_DERIVACION':
      case 'REGISTRADA':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100">Derivado para atención</Badge>;
      case 'ASIGNADA':
        return <Badge className="bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-100">Derivado al responsable</Badge>;
      case 'EN_ATENCION':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-100">En atención</Badge>;
      case 'EN_REVISION':
        return <Badge className="bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-100">Por Conformidad</Badge>;
      case 'OBSERVADA':
        return <Badge variant="destructive">Observada</Badge>;
      case 'CONFORME':
      case 'CERRADA':
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-100">Cerrada</Badge>;
      default:
        return <Badge variant="secondary">{estado}</Badge>;
    }
  };

  const isLoadingCurrent =
    poolSolicitudes.length === 0 &&
    (isLoadingMis || isLoadingPendientes || isLoadingArea || isLoadingTodas);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppTopbar>
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{TEXTOS_MODO[modo].titulo}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {/* Header */}
          <PageHeader
            icon={<ClipboardListIcon />}
            title={TEXTOS_MODO[modo].titulo}
            description={TEXTOS_MODO[modo].descripcion}
            actions={<>
              {puedeLeerTodas && (
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
                  <input type="checkbox" className="accent-[var(--brand-red,#a71100)]" checked={verTodaLaGestion} onChange={(e) => setVerTodaLaGestion(e.target.checked)} />
                  Ver toda la gestión
                </label>
              )}
              {modo === 'enviadas' && (
                <Button onClick={() => navigate('/inicio/solicitudes/nueva')} className="gap-2">
                  <PlusIcon className="h-4 w-4" />
                  Nueva solicitud
                </Button>
              )}
            </>}
          />

          {/* Filtro de fechas (por defecto, el mes actual) */}
          <div className="flex flex-wrap items-end gap-3 rounded-[12px] border bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">
              Desde
              <DatePicker value={rango.desde} max={rango.hasta || undefined} placeholder="Desde" aria-label="Desde"
                onChange={(v) => setRango((r) => ({ ...r, desde: v }))} className="w-40 [&_button]:h-8 [&_button]:text-xs" />
            </label>
            <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">
              Hasta
              <DatePicker value={rango.hasta} min={rango.desde || undefined} placeholder="Hasta" aria-label="Hasta"
                onChange={(v) => setRango((r) => ({ ...r, hasta: v }))} className="w-40 [&_button]:h-8 [&_button]:text-xs" />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {([
                ['Este mes', rangoMes()],
                ['Este año', rangoAnio()],
                ['Todo', { desde: '', hasta: '' }],
              ] as const).map(([etiqueta, r]) => {
                const activo = rango.desde === r.desde && rango.hasta === r.hasta;
                return (
                  <Button key={etiqueta} type="button" size="sm" variant={activo ? 'default' : 'outline'} className="h-8 text-xs"
                    onClick={() => setRango({ desde: r.desde, hasta: r.hasta })}>
                    {etiqueta}
                  </Button>
                );
              })}
            </div>
            <span className="ml-auto text-[11px] text-muted-foreground">
              {rango.desde || rango.hasta
                ? `Mostrando del ${rango.desde ? rango.desde.split('-').reverse().join('/') : 'inicio'} al ${rango.hasta ? rango.hasta.split('-').reverse().join('/') : 'hoy'}`
                : 'Mostrando todas las fechas'}
            </span>
          </div>

          {/* Estados: tarjetas que también filtran */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {GRUPOS.map((g) => {
              const activo = activeTab === g.id;
              const Icono = g.icono;
              return (
                <button key={g.id} type="button" onClick={() => setActiveTab(g.id)}
                  className={`rounded-[12px] border bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(16,24,40,.04)] transition-all ${activo ? `ring-2 ${g.anillo}` : 'hover:border-slate-300'}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-semibold ${g.texto}`}>{g.etiqueta}</span>
                    <Icono className={`h-4 w-4 ${g.texto}`} />
                  </div>
                  <div className={`mt-1 text-xl font-bold sm:text-2xl ${g.texto}`}>{porGrupo[g.id].length}</div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{g.ayuda}</p>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as GrupoFiltro)} className="w-full xl:w-auto">
                <TabsList className="grid grid-cols-2 sm:grid-cols-3 md:flex flex-wrap h-auto p-1 gap-1 w-full bg-slate-100 dark:bg-slate-900">
                  {GRUPOS.map((g) => {
                    const Icono = g.icono;
                    return (
                      <TabsTrigger key={g.id} value={g.id} className="gap-1.5 text-xs font-semibold py-1.5">
                        <Icono className={`h-3.5 w-3.5 ${g.texto}`} />
                        {g.etiqueta} ({porGrupo[g.id].length})
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </Tabs>

              <div className="relative w-full md:w-72">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por código, asunto, área..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 text-xs"
                />
              </div>
            </div>

            {/* Table */}
            <div className="rounded-md border bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">Fecha y hora</TableHead>
                    <TableHead>Asunto y procedimiento</TableHead>
                    <TableHead>Área destino</TableHead>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingCurrent ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-brand-red" />
                          <span className="text-xs text-muted-foreground">Cargando solicitudes...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground text-sm">
                        No se encontraron solicitudes en esta bandeja.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredList.map((sol) => (
                      <TableRow key={sol.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}>
                        <TableCell className="whitespace-nowrap text-xs">
                          <span className="block font-medium text-foreground">{new Date(sol.fechaSolicitud).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                          <span className="text-muted-foreground">{new Date(sol.fechaSolicitud).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</span>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground text-sm truncate max-w-[280px]">
                            {sol.asunto}
                          </div>
                          <div className="text-xs text-muted-foreground truncate max-w-[280px]">
                            {sol.procedimientoDestino?.nombre || 'Procedimiento por definir'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-normal text-xs">
                            {sol.areaDestino?.nombre || 'N/A'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium">
                            {sol.solicitante ? `${sol.solicitante.nombres} ${sol.solicitante.apellidoPaterno}` : 'N/A'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {sol.areaSolicitante?.nombre}
                          </div>
                        </TableCell>
                        <TableCell>
                          {(() => {
                            // Cerrada: quien la atendió (etapa de atención). Abierta: quien la tiene ahora.
                            const atendio = sol.etapas?.find((e) => e.tipoPaso === 'EJECUCION')?.responsable;
                            const cerrada = ['CERRADA', 'CONFORME'].includes(sol.estado);
                            const persona = cerrada ? (atendio ?? sol.asignadoA) : sol.asignadoA;
                            return (
                              <>
                                <div className="text-xs font-medium text-foreground">
                                  {persona ? `${persona.nombres} ${persona.apellidoPaterno ?? ''}` : sol.estado === 'RECHAZADA' ? '—' : 'Sin asignar'}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {cerrada ? 'Atendió' : persona ? 'Responsable actual' : ''}
                                </div>
                              </>
                            );
                          })()}
                        </TableCell>
                        <TableCell>{getEstadoBadge(sol.estado)}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          {puedeDerivarSol(sol) && (
                            <Button size="sm" className="mr-1 h-8 text-xs" onClick={() => setADerivar(sol)}>
                              Derivar
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}
                            className="h-8 gap-1 text-xs hover:text-brand-red"
                          >
                            Ver
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
        {aDerivar && <DerivarSolicitudDialog solicitud={aDerivar} onClose={() => setADerivar(null)} />}
      </SidebarInset>
    </SidebarProvider>
  );
}
