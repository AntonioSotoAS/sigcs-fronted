import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  User,
} from 'lucide-react';
import {
  useGetMisSolicitudesQuery,
  useGetMisPendientesQuery,
  useGetBandejaAreaQuery,
  useGetSolicitudesQuery,
} from '@/modules/solicitud/api/solicitudApi';
import { useAppSelector } from '@/store/hooks';
import { NotificacionesPopover } from '@/components/notificaciones-popover';
import { FlujoIntegralBanner } from '@/components/flujo-integral-banner';
import type { Solicitud } from '@/modules/solicitud/types';
import { skipToken } from '@reduxjs/toolkit/query';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

export function SolicitudesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'mis-solicitudes';

  const currentUser = useAppSelector((state) => state.auth.user);
  const userAreaId = currentUser?.area?.id;

  const {
    gestionId,
    tienePermiso,
  } = usePermisosGestion();

  const puedeLeerTodas = tienePermiso('solicitudes.leer');

  const [activeTab, setActiveTab] = useState<string>(tabParam);
  const [search, setSearch] = useState('');

  // RTK Queries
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

  // 1. Mis Solicitudes (creadas por el usuario actual)
  const misSolicitudesList = useMemo(() => {
    return misSolicitudes;
  }, [misSolicitudes]);

  // Pool de solicitudes del área o del sistema
  const poolSolicitudes = useMemo(() => {
    if (puedeLeerTodas) {
      return todasSolicitudes;
    }

    const combined = [
      ...misSolicitudes,
      ...bandejaArea,
      ...misPendientes,
    ];

    return Array.from(
      new Map(
        combined.map((solicitud) => [
          solicitud.id,
          solicitud,
        ]),
      ).values(),
    );
  }, [
    puedeLeerTodas,
    todasSolicitudes,
    misSolicitudes,
    bandejaArea,
    misPendientes,
  ]);

  // 2. Pendientes del área (esperando revisión y derivación del jefe)
  const pendientesAreaList = useMemo(() => {
    return poolSolicitudes.filter(
      (s) => s.estado === 'PENDIENTE_DERIVACION' || s.estado === 'REGISTRADA'
    );
  }, [poolSolicitudes]);

  // 3. Derivadas (asignadas a un técnico en atención)
  const derivadasList = useMemo(
    () =>
      poolSolicitudes.filter(
        (solicitud) =>
          solicitud.estado === 'ASIGNADA' ||
          solicitud.estado === 'EN_ATENCION',
      ),
    [poolSolicitudes],
  );

  // 4. Atendidas (atención culminada, esperando conformidad del usuario)
  const atendidasList = useMemo(() => {
    return poolSolicitudes.filter((s) => s.estado === 'EN_REVISION' || s.estado === 'OBSERVADA');
  }, [poolSolicitudes]);

  // 5. Cerradas (concluidas con conformidad y trazabilidad de auditoría)
  const cerradasList = useMemo(() => {
    return poolSolicitudes.filter((s) => s.estado === 'CERRADA' || s.estado === 'CONFORME');
  }, [poolSolicitudes]);

  // Select list based on active tab
  const currentList: Solicitud[] = useMemo(() => {
    switch (activeTab) {
      case 'mis-pendientes':
        return misPendientes;
      case 'bandeja-area':
      case 'pendientes-area':
        return pendientesAreaList;
      case 'derivadas':
        return derivadasList;
      case 'atendidas':
        return atendidasList;
      case 'cerradas':
        return cerradasList;
      case 'todas':
        return poolSolicitudes;
      case 'mis-solicitudes':
      default:
        return misSolicitudesList;
    }
  }, [activeTab, misSolicitudesList, misPendientes, pendientesAreaList, derivadasList, atendidasList, cerradasList, poolSolicitudes]);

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

  // Overall Stats
  const stats = useMemo(() => {
    return {
      total: poolSolicitudes.length,
      pendientes: pendientesAreaList.length,
      derivadas: derivadasList.length,
      atendidas: atendidasList.length,
      cerradas: cerradasList.length,
    };
  }, [poolSolicitudes, pendientesAreaList, derivadasList, atendidasList, cerradasList]);

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE_DERIVACION':
      case 'REGISTRADA':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100">Por Derivar</Badge>;
      case 'ASIGNADA':
      case 'EN_ATENCION':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-100">En Atención</Badge>;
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

  const getPrioridadBadge = (prioridad: string) => {
    switch (prioridad) {
      case 'URGENTE':
        return <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded">Urgente</span>;
      case 'ALTA':
        return <span className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">Alta</span>;
      case 'BAJA':
        return <span className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">Baja</span>;
      case 'MEDIA':
      default:
        return <span className="text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">Media</span>;
    }
  };

  const isLoadingCurrent =
    activeTab === 'mis-solicitudes'
      ? isLoadingMis
      : activeTab === 'mis-pendientes'
      ? isLoadingPendientes
      : activeTab === 'bandeja-area'
      ? isLoadingArea
      : isLoadingTodas;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 border-b px-4">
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
                  <BreadcrumbPage>Solicitudes</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <NotificacionesPopover />
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-4 pt-6 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <ClipboardList className="h-6 w-6 text-red-700" />
                Gestión de Solicitudes y Requerimientos
              </h2>
              <p className="text-sm text-muted-foreground">
                Trazabilidad completa: radicación, derivación a técnicos, atención, evidencias y conformidad.
              </p>
            </div>
            <Button
              onClick={() => navigate('/inicio/solicitudes/nueva')}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white shadow-sm"
            >
              <PlusIcon className="h-4 w-4" />
              Nueva Solicitud
            </Button>
          </div>

          {/* Mapa Visual del Flujo Integral (Colapsable) */}
          <FlujoIntegralBanner
            defaultExpanded={false}
            onSelectTab={(tab) => setActiveTab(tab)}
          />

          {/* Quick Metrics Cards - 5 Vistas del Sistema */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card className="shadow-xs border-slate-200">
              <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-3.5">
                <CardTitle className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Solicitudes
                </CardTitle>
                <ClipboardList className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent className="p-3.5 pt-0">
                <div className="text-xl sm:text-2xl font-bold">{stats.total}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">En el sistema</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs border-amber-200 bg-amber-50/20">
              <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-3.5">
                <CardTitle className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                  Pendientes Área
                </CardTitle>
                <Clock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent className="p-3.5 pt-0">
                <div className="text-xl sm:text-2xl font-bold text-amber-700">{stats.pendientes}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Por revisar y derivar</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs border-blue-200 bg-blue-50/20">
              <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-3.5">
                <CardTitle className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">
                  Derivadas
                </CardTitle>
                <ArrowRight className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent className="p-3.5 pt-0">
                <div className="text-xl sm:text-2xl font-bold text-blue-700">{stats.derivadas}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">En atención técnica</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs border-teal-200 bg-teal-50/20">
              <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-3.5">
                <CardTitle className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider">
                  Atendidas
                </CardTitle>
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
              </CardHeader>
              <CardContent className="p-3.5 pt-0">
                <div className="text-xl sm:text-2xl font-bold text-teal-700">{stats.atendidas}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Por conformidad</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs border-emerald-200 bg-emerald-50/20">
              <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-3.5">
                <CardTitle className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                  Cerradas
                </CardTitle>
                <Archive className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent className="p-3.5 pt-0">
                <div className="text-xl sm:text-2xl font-bold text-emerald-700">{stats.cerradas}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Conformes y auditadas</p>
              </CardContent>
            </Card>
          </div>

          {/* Tabs and Search - 5 Vistas del Sistema Oficiales */}
          <div className="space-y-4">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full xl:w-auto">
                <TabsList className="grid grid-cols-2 sm:grid-cols-3 md:flex flex-wrap h-auto p-1 gap-1 w-full bg-slate-100 dark:bg-slate-900">
                  <TabsTrigger value="mis-solicitudes" className="gap-1.5 text-xs font-semibold py-1.5">
                    <User className="h-3.5 w-3.5 text-blue-600" />
                    Mis solicitudes ({misSolicitudesList.length})
                  </TabsTrigger>
                  <TabsTrigger value="pendientes-area" className="gap-1.5 text-xs font-semibold py-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    Pendientes del área ({pendientesAreaList.length})
                  </TabsTrigger>
                  <TabsTrigger value="derivadas" className="gap-1.5 text-xs font-semibold py-1.5">
                    <ArrowRight className="h-3.5 w-3.5 text-purple-600" />
                    Derivadas ({derivadasList.length})
                  </TabsTrigger>
                  <TabsTrigger value="atendidas" className="gap-1.5 text-xs font-semibold py-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                    Atendidas ({atendidasList.length})
                  </TabsTrigger>
                  <TabsTrigger value="cerradas" className="gap-1.5 text-xs font-semibold py-1.5">
                    <Archive className="h-3.5 w-3.5 text-emerald-600" />
                    Cerradas ({cerradasList.length})
                  </TabsTrigger>
                  {puedeLeerTodas && (
                    <TabsTrigger value="todas" className="gap-1.5 text-xs font-semibold py-1.5">
                      <ClipboardList className="h-3.5 w-3.5 text-slate-700" />
                      Todas ({poolSolicitudes.length})
                    </TabsTrigger>
                  )}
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
                    <TableHead className="w-[130px]">Código</TableHead>
                    <TableHead>Asunto y Procedimiento</TableHead>
                    <TableHead>Área Destino</TableHead>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Responsable Actual</TableHead>
                    <TableHead className="w-[80px]">Prioridad</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingCurrent ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-32 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-red-700" />
                          <span className="text-xs text-muted-foreground">Cargando solicitudes...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-32 text-center text-muted-foreground text-sm">
                        No se encontraron solicitudes en esta bandeja.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredList.map((sol) => (
                      <TableRow key={sol.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}>
                        <TableCell>
                          <code className="text-xs font-mono font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                            {sol.codigo}
                          </code>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground text-sm truncate max-w-[280px]">
                            {sol.asunto}
                          </div>
                          <div className="text-xs text-muted-foreground truncate max-w-[280px]">
                            {sol.procedimientoDestino?.nombre || 'Procedimiento estándar'}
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
                          <div className="text-xs font-medium text-foreground">
                            {sol.asignadoA
                              ? `${sol.asignadoA.nombres} ${sol.asignadoA.apellidoPaterno}`
                              : 'Sin asignar'}
                          </div>
                        </TableCell>
                        <TableCell>{getPrioridadBadge(sol.prioridad)}</TableCell>
                        <TableCell>{getEstadoBadge(sol.estado)}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}
                            className="h-8 gap-1 text-xs hover:text-red-700"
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
      </SidebarInset>
    </SidebarProvider>
  );
}
