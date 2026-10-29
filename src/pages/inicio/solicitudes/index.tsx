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
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
  FolderKanban,
  ArrowRight,
  Send,
  UserCheck,
} from 'lucide-react';
import {
  useGetMisSolicitudesQuery,
  useGetMisPendientesQuery,
  useGetBandejaAreaQuery,
  useGetSolicitudesQuery,
} from '@/modules/solicitud/api/solicitudApi';
import { useAppSelector } from '@/store/hooks';
import { NotificacionesPopover } from '@/components/notificaciones-popover';
import type { Solicitud } from '@/modules/solicitud/types';

export function SolicitudesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'mis-solicitudes';

  const currentUser = useAppSelector((state) => state.auth.user);
  const userAreaId = currentUser?.area?.id || 1;

  const isSuperAdminOrAuditor = useMemo(() => {
    const rolName =
      typeof currentUser?.rol === 'object' ? currentUser?.rol?.nombre : currentUser?.rol;
    return (
      rolName?.toUpperCase() === 'SUPERADMIN' ||
      rolName?.toUpperCase() === 'SUPER ADMIN' ||
      rolName?.toUpperCase() === 'ADMIN' ||
      rolName?.toUpperCase() === 'AUDITOR' ||
      currentUser?.rol?.id === 1
    );
  }, [currentUser]);

  const isSuperAdmin = useMemo(() => {
    const rolName =
      typeof currentUser?.rol === 'object' ? currentUser?.rol?.nombre : currentUser?.rol;
    return (
      rolName?.toUpperCase() === 'SUPERADMIN' ||
      rolName?.toUpperCase() === 'SUPER ADMIN' ||
      currentUser?.rol?.id === 1
    );
  }, [currentUser]);

  const [activeTab, setActiveTab] = useState<string>(tabParam);
  const [search, setSearch] = useState('');

  // RTK Queries
  const { data: misSolicitudes = [], isLoading: isLoadingMis } =
    useGetMisSolicitudesQuery();
  const { data: misPendientes = [], isLoading: isLoadingPendientes } =
    useGetMisPendientesQuery();
  const { data: bandejaArea = [], isLoading: isLoadingArea } =
    useGetBandejaAreaQuery(userAreaId, { skip: !userAreaId });
  const { data: todasSolicitudes = [], isLoading: isLoadingTodas } =
    useGetSolicitudesQuery(undefined, { skip: !isSuperAdminOrAuditor });

  // Select list based on active tab
  const currentList: Solicitud[] = useMemo(() => {
    switch (activeTab) {
      case 'mis-pendientes':
        return misPendientes;
      case 'bandeja-area':
        return bandejaArea;
      case 'todas':
        return todasSolicitudes;
      case 'mis-solicitudes':
      default:
        return misSolicitudes;
    }
  }, [activeTab, misSolicitudes, misPendientes, bandejaArea, todasSolicitudes]);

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
    const all = isSuperAdminOrAuditor ? todasSolicitudes : [...misSolicitudes, ...bandejaArea];
    const unique = Array.from(new Map(all.map((item) => [item.id, item])).values());

    return {
      total: unique.length,
      pendientes: unique.filter((s) => s.estado === 'PENDIENTE_DERIVACION' || s.estado === 'REGISTRADA').length,
      enAtencion: unique.filter((s) => s.estado === 'EN_ATENCION' || s.estado === 'EN_REVISION').length,
      cerradas: unique.filter((s) => s.estado === 'CERRADA' || s.estado === 'CONFORME').length,
    };
  }, [misSolicitudes, bandejaArea, todasSolicitudes, isSuperAdmin]);

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE_DERIVACION':
      case 'REGISTRADA':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100">Por Derivar</Badge>;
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

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Solicitudes
                </CardTitle>
                <ClipboardList className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">En el sistema</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                  Por Derivar
                </CardTitle>
                <Send className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-700">{stats.pendientes}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Esperando asignación</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
                  En Atención
                </CardTitle>
                <Clock className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-700">{stats.enAtencion}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">En curso técnico</p>
              </CardContent>
            </Card>

            <Card className="shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                  Cerradas
                </CardTitle>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-700">{stats.cerradas}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Con conformidad final</p>
              </CardContent>
            </Card>
          </div>

          {/* Tabs and Search */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
                <TabsList className="grid grid-cols-2 sm:flex w-full">
                  <TabsTrigger value="mis-solicitudes" className="gap-1.5 text-xs font-medium">
                    <ClipboardList className="h-3.5 w-3.5" />
                    Mis Solicitudes ({misSolicitudes.length})
                  </TabsTrigger>
                  <TabsTrigger value="mis-pendientes" className="gap-1.5 text-xs font-medium">
                    <UserCheck className="h-3.5 w-3.5" />
                    Mis Pendientes ({misPendientes.length})
                  </TabsTrigger>
                  <TabsTrigger value="bandeja-area" className="gap-1.5 text-xs font-medium">
                    <FolderKanban className="h-3.5 w-3.5" />
                    Bandeja del Área ({bandejaArea.length})
                  </TabsTrigger>
                  {isSuperAdminOrAuditor && (
                    <TabsTrigger value="todas" className="gap-1.5 text-xs font-medium">
                      Todas ({todasSolicitudes.length})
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

