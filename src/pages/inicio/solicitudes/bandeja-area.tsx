import { useState, useMemo, useEffect } from 'react';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  FolderKanban,
  Search,
  Loader2,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  PlusIcon,
  RefreshCw,
  Building2,
  User,
  Wrench,
  CheckCircle,
  Eye,
  Send,
  UserCheck,
  Calendar,
  Filter,
  Inbox,
  Share2,
} from 'lucide-react';
import {
  useGetBandejaAreaQuery,
  useDerivarSolicitudMutation,
} from '@/modules/solicitud/api/solicitudApi';
import { useGetAreasGestionQuery } from '@/modules/area/api/areaApi';
import { useGetUsuariosQuery } from '@/modules/usuario/api/usuarioApi';
import { useAppSelector } from '@/store/hooks';
import { NotificacionesPopover } from '@/components/notificaciones-popover';
import { MediaFileUploader } from '@/components/media-file-uploader';
import type { Solicitud } from '@/modules/solicitud/types';
import toast from 'react-hot-toast';
import { skipToken } from '@reduxjs/toolkit/query';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

export function BandejaAreaPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAppSelector((state) => state.auth.user);
  const { gestionId, tienePermiso } = usePermisosGestion();

  const puedeLeerBandeja =
    tienePermiso('solicitudes.leer_bandeja');

  const {
    currentData: areas = [],
    isFetching: cargandoAreas,
    isError: errorAreas,
    refetch: recargarAreas,
  } = useGetAreasGestionQuery(
    gestionId !== null && puedeLeerBandeja
      ? gestionId
      : skipToken,
  );

  const areaQueryParam = searchParams.get('areaId');

  const areaSolicitadaId =
    areaQueryParam !== null
      ? Number(areaQueryParam)
      : currentUser?.area?.id;

  const selectedAreaId =
    typeof areaSolicitadaId === 'number' &&
    Number.isSafeInteger(areaSolicitadaId) &&
    areaSolicitadaId > 0 &&
    areas.some((area) => area.id === areaSolicitadaId)
      ? areaSolicitadaId
      : null;

  const selectedAreaObj = areas.find(
    (area) => area.id === selectedAreaId,
  );

  const handleSelectArea = (id: number) => {
    if (
      !puedeLeerBandeja ||
      !areas.some((area) => area.id === id)
    ) {
      return;
    }

    const nuevosParametros = new URLSearchParams(searchParams);
    nuevosParametros.set('areaId', String(id));
    setSearchParams(nuevosParametros);
  };

  // Data Queries
  const {
    currentData: bandejaArea = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetBandejaAreaQuery(
    gestionId !== null &&
    selectedAreaId !== null &&
    puedeLeerBandeja &&
    !cargandoAreas &&
    !errorAreas
      ? {
          unidadGestionId: gestionId,
          areaId: selectedAreaId,
        }
      : skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );

  const { data: usuarios = [] } = useGetUsuariosQuery();
  const [derivarSolicitud, { isLoading: isDerivando }] = useDerivarSolicitudMutation();

  // Filters State
  const [activeTab, setActiveTab] = useState<string>('por-derivar');
  const [search, setSearch] = useState<string>('');
  const [prioridadFilter, setPrioridadFilter] = useState<string>('TODAS');
  const [tecnicoFilter, setTecnicoFilter] = useState<string>('TODOS');
  const [sortBy, setSortBy] = useState<'reciente' | 'antiguo' | 'prioridad'>('reciente');

  // Quick Derivation Modal state
  const [solicitudToDerivar, setSolicitudToDerivar] = useState<Solicitud | null>(null);
  const [selectedTecnicoId, setSelectedTecnicoId] = useState<string>('');
  const [derivarComentario, setDerivarComentario] = useState<string>('');
  const [derivarArchivoUrl, setDerivarArchivoUrl] = useState<string>('');
  const [derivarArchivoNombre, setDerivarArchivoNombre] = useState<string>('');

  // Filter technicians: prioritize those in the selected area
  const tecnicosArea = useMemo(() => {
    return usuarios.filter(
      (u) => u.activo && (!selectedAreaId || u.area?.id === selectedAreaId)
    );
  }, [usuarios, selectedAreaId]);

  // Breakdown by statuses
  const porDerivarList = useMemo(
    () =>
      bandejaArea.filter(
        (s) => s.estado === 'PENDIENTE_DERIVACION' || s.estado === 'REGISTRADA'
      ),
    [bandejaArea]
  );

  const enAtencionList = useMemo(
    () => bandejaArea.filter((s) => s.estado === 'EN_ATENCION'),
    [bandejaArea]
  );

  const porConformidadList = useMemo(
    () => bandejaArea.filter((s) => s.estado === 'EN_REVISION' || s.estado === 'OBSERVADA'),
    [bandejaArea]
  );

  const cerradasList = useMemo(
    () => bandejaArea.filter((s) => s.estado === 'CERRADA' || s.estado === 'CONFORME'),
    [bandejaArea]
  );

  // Filter by Tab
  const listByTab = useMemo(() => {
    switch (activeTab) {
      case 'por-derivar':
        return porDerivarList;
      case 'en-atencion':
        return enAtencionList;
      case 'por-conformidad':
        return porConformidadList;
      case 'cerradas':
        return cerradasList;
      case 'todas':
      default:
        return bandejaArea;
    }
  }, [activeTab, bandejaArea, porDerivarList, enAtencionList, porConformidadList, cerradasList]);

  // Search, Priority, Technician and Sorting Filter
  const filteredList = useMemo(() => {
    let result = [...listByTab];

    if (prioridadFilter !== 'TODAS') {
      result = result.filter((s) => s.prioridad === prioridadFilter);
    }

    if (tecnicoFilter === 'SIN_ASIGNAR') {
      result = result.filter((s) => !s.asignadoA);
    } else if (tecnicoFilter !== 'TODOS') {
      const tecId = parseInt(tecnicoFilter, 10);
      result = result.filter((s) => s.asignadoA?.id === tecId);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.codigo?.toLowerCase().includes(q) ||
          s.asunto?.toLowerCase().includes(q) ||
          s.areaSolicitante?.nombre?.toLowerCase().includes(q) ||
          s.solicitante?.nombres?.toLowerCase().includes(q) ||
          s.solicitante?.apellidoPaterno?.toLowerCase().includes(q) ||
          s.asignadoA?.nombres?.toLowerCase().includes(q) ||
          s.asignadoA?.apellidoPaterno?.toLowerCase().includes(q) ||
          s.procedimientoDestino?.nombre?.toLowerCase().includes(q)
      );
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === 'antiguo') {
        return (
          new Date(a.fechaSolicitud || a.createdAt).getTime() -
          new Date(b.fechaSolicitud || b.createdAt).getTime()
        );
      }
      if (sortBy === 'prioridad') {
        const peso: Record<string, number> = { URGENTE: 4, ALTA: 3, MEDIA: 2, BAJA: 1 };
        return (peso[b.prioridad] || 0) - (peso[a.prioridad] || 0);
      }
      return (
        new Date(b.fechaSolicitud || b.createdAt).getTime() -
        new Date(a.fechaSolicitud || a.createdAt).getTime()
      );
    });

    return result;
  }, [listByTab, prioridadFilter, tecnicoFilter, search, sortBy]);

  // KPI Metrics
  const stats = useMemo(
    () => ({
      total: bandejaArea.length,
      porDerivar: porDerivarList.length,
      enAtencion: enAtencionList.length,
      porConformidad: porConformidadList.length,
      cerradas: cerradasList.length,
    }),
    [bandejaArea, porDerivarList, enAtencionList, porConformidadList, cerradasList]
  );

  // Quick Action: Derivar Solicitud
  const handleOpenDerivacion = (sol: Solicitud) => {
    setSolicitudToDerivar(sol);
    setSelectedTecnicoId(sol.asignadoA?.id ? sol.asignadoA.id.toString() : '');
    setDerivarComentario('');
    setDerivarArchivoUrl('');
    setDerivarArchivoNombre('');
  };

  const handleConfirmarDerivacion = async () => {
    if (!solicitudToDerivar || !selectedTecnicoId) {
      toast.error('Por favor, selecciona un técnico responsable.');
      return;
    }

    try {
      await derivarSolicitud({
        id: solicitudToDerivar.id,
        data: {
          tecnicoId: parseInt(selectedTecnicoId, 10),
          comentario:
            derivarComentario || 'Derivación técnica para inicio de atención del requerimiento.',
          archivoUrl: derivarArchivoUrl || undefined,
          archivoNombre: derivarArchivoNombre || undefined,
        },
      }).unwrap();

      toast.success(
        `Solicitud ${solicitudToDerivar.codigo} derivada correctamente al técnico asignado.`
      );
      setSolicitudToDerivar(null);
      refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.message || 'Ocurrió un error al intentar derivar la solicitud.'
      );
    }
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE_DERIVACION':
      case 'REGISTRADA':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100 font-semibold">
            Por Derivar
          </Badge>
        );
      case 'EN_ATENCION':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-100">
            En Atención
          </Badge>
        );
      case 'EN_REVISION':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-100">
            Por Conformidad
          </Badge>
        );
      case 'OBSERVADA':
        return <Badge variant="destructive">Observada</Badge>;
      case 'CONFORME':
      case 'CERRADA':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-100">
            Cerrada
          </Badge>
        );
      default:
        return <Badge variant="secondary">{estado}</Badge>;
    }
  };

  const getPrioridadBadge = (prioridad: string) => {
    switch (prioridad) {
      case 'URGENTE':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-100 border border-red-300 px-2 py-0.5 rounded-full animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
            Urgente
          </span>
        );
      case 'ALTA':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Alta
          </span>
        );
      case 'BAJA':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            Baja
          </span>
        );
      case 'MEDIA':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            Media
          </span>
        );
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio/solicitudes">Solicitudes</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Bandeja del Área</BreadcrumbPage>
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
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 rounded-lg">
                  <FolderKanban className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center flex-wrap gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      Bandeja del Área
                    </h1>
                    {puedeLeerBandeja && areas.length > 0 ? (
                      <Select
                        value={selectedAreaId === null ? '' : String(selectedAreaId)}
                        onValueChange={(val) => val && handleSelectArea(parseInt(val, 10))}
                      >
                        <SelectTrigger className="h-8 text-xs font-semibold bg-white dark:bg-slate-900 border-amber-300 text-amber-900 dark:text-amber-200 w-auto min-w-[200px]">
                          <Building2 className="h-3.5 w-3.5 mr-1.5 text-amber-600" />
                          <SelectValue placeholder="Seleccionar Área">
                            {areas.find((a) => a.id === selectedAreaId)?.nombre || 'Seleccionar Área'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {areas.map((a) => (
                            <SelectItem key={a.id} value={a.id.toString()} className="text-xs">
                              {a.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="text-xs font-semibold bg-amber-100/70 text-amber-900 border border-amber-300 gap-1.5 py-1 px-2.5"
                      >
                        <Building2 className="h-3 w-3 text-amber-700" />
                        {selectedAreaObj?.nombre || 'Área Asignada'}
                      </Badge>
                    )}
                  </div>
                  {errorAreas ? (
                    <div className="space-y-2 text-sm">
                      <p>No se pudieron consultar las áreas de esta gestión.</p>

                      <button
                        type="button"
                        className="underline"
                        onClick={() => void recargarAreas()}
                      >
                        Reintentar
                      </button>
                    </div>
                  ) : cargandoAreas ? (
                    <p className="text-sm text-muted-foreground">
                      Cargando áreas…
                    </p>
                  ) : puedeLeerBandeja && selectedAreaId === null ? (
                    <p className="text-sm text-muted-foreground">
                      {areas.length > 0
                        ? 'Selecciona un área para consultar su bandeja.'
                        : 'Esta gestión no tiene áreas activas asociadas.'}
                    </p>
                  ) : null}
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    Recepción y derivación institucional de requerimientos. Asigna técnicos y monitorea el cumplimiento.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2 w-full md:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={
                  isFetching ||
                  cargandoAreas ||
                  errorAreas ||
                  selectedAreaId === null ||
                  !puedeLeerBandeja
                }
                className="gap-1.5 text-xs h-9"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                <span>Refrescar</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/inicio/solicitudes/pendientes')}
                className="gap-1.5 text-xs h-9"
              >
                <Inbox className="h-3.5 w-3.5 text-red-700" />
                <span>Mis Pendientes</span>
              </Button>
              <Button
                size="sm"
                onClick={() => navigate('/inicio/solicitudes/nueva')}
                className="gap-1.5 text-xs h-9 bg-red-700 hover:bg-red-800 text-white shadow-xs"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Nueva Solicitud</span>
              </Button>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card
              className={`cursor-pointer transition-all border-slate-200 hover:border-slate-400 ${
                activeTab === 'todas' ? 'ring-2 ring-slate-400 bg-slate-50/50 dark:bg-slate-900/50' : ''
              }`}
              onClick={() => setActiveTab('todas')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Área
                </CardTitle>
                <FolderKanban className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-[11px] text-muted-foreground">Recibidas en la unidad</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-amber-300 hover:border-amber-500 ${
                activeTab === 'por-derivar'
                  ? 'ring-2 ring-amber-500 bg-amber-50/50 dark:bg-amber-950/30'
                  : 'bg-amber-50/20'
              }`}
              onClick={() => setActiveTab('por-derivar')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                  Por Derivar
                </CardTitle>
                <Clock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-amber-700">{stats.porDerivar}</div>
                <p className="text-[11px] text-amber-800/80 font-medium">Requieren técnico</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-blue-200 hover:border-blue-400 ${
                activeTab === 'en-atencion' ? 'ring-2 ring-blue-400 bg-blue-50/30 dark:bg-blue-950/20' : ''
              }`}
              onClick={() => setActiveTab('en-atencion')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">
                  En Atención
                </CardTitle>
                <Wrench className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-blue-700">{stats.enAtencion}</div>
                <p className="text-[11px] text-muted-foreground">En manos de técnicos</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-purple-200 hover:border-purple-400 ${
                activeTab === 'por-conformidad'
                  ? 'ring-2 ring-purple-400 bg-purple-50/30 dark:bg-purple-950/20'
                  : ''
              }`}
              onClick={() => setActiveTab('por-conformidad')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-purple-700 uppercase tracking-wider">
                  Por Conformidad
                </CardTitle>
                <CheckCircle2 className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-purple-700">{stats.porConformidad}</div>
                <p className="text-[11px] text-muted-foreground">Atención culminada</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-emerald-200 hover:border-emerald-400 ${
                activeTab === 'cerradas' ? 'ring-2 ring-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20' : ''
              }`}
              onClick={() => setActiveTab('cerradas')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                  Cerradas
                </CardTitle>
                <CheckCircle className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-emerald-700">{stats.cerradas}</div>
                <p className="text-[11px] text-muted-foreground">Conformes y auditadas</p>
              </CardContent>
            </Card>
          </div>

          {/* Filter Bar & Tabs */}
          <div className="space-y-3">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full xl:w-auto">
                <TabsList className="grid grid-cols-2 sm:grid-cols-3 md:flex flex-wrap h-auto p-1 gap-1 w-full bg-slate-100 dark:bg-slate-900">
                  <TabsTrigger value="por-derivar" className="gap-1.5 text-xs font-semibold py-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    Por Derivar ({stats.porDerivar})
                  </TabsTrigger>
                  <TabsTrigger value="en-atencion" className="gap-1.5 text-xs font-semibold py-1.5">
                    <Wrench className="h-3.5 w-3.5 text-blue-600" />
                    En Atención ({stats.enAtencion})
                  </TabsTrigger>
                  <TabsTrigger value="por-conformidad" className="gap-1.5 text-xs font-semibold py-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-purple-600" />
                    Por Conformidad ({stats.porConformidad})
                  </TabsTrigger>
                  <TabsTrigger value="cerradas" className="gap-1.5 text-xs font-semibold py-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                    Cerradas ({stats.cerradas})
                  </TabsTrigger>
                  <TabsTrigger value="todas" className="gap-1.5 text-xs font-semibold py-1.5">
                    <FolderKanban className="h-3.5 w-3.5 text-slate-600" />
                    Todas ({stats.total})
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="flex items-center flex-wrap gap-2 w-full xl:w-auto">
                <div className="relative flex-1 sm:w-60">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar código, asunto, solicitante..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 text-xs h-9"
                  />
                </div>

                <Select value={tecnicoFilter} onValueChange={(val) => setTecnicoFilter(val || 'TODOS')}>
                  <SelectTrigger className="w-[145px] text-xs h-9">
                    <User className="h-3 w-3 mr-1 text-muted-foreground" />
                    <SelectValue placeholder="Técnico">
                      {tecnicoFilter === 'TODOS'
                        ? 'Todos Técnicos'
                        : tecnicoFilter === 'SIN_ASIGNAR'
                        ? '⚠️ Sin Asignar'
                        : (() => {
                            const u = tecnicosArea.find((t) => t.id.toString() === tecnicoFilter);
                            return u ? `${u.nombres} ${u.apellidoPaterno}` : 'Técnico';
                          })()}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos Técnicos</SelectItem>
                    <SelectItem value="SIN_ASIGNAR">⚠️ Sin Asignar</SelectItem>
                    {tecnicosArea.map((u) => (
                      <SelectItem key={u.id} value={u.id.toString()} className="text-xs">
                        {u.nombres} {u.apellidoPaterno}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={prioridadFilter} onValueChange={(val) => setPrioridadFilter(val || 'TODAS')}>
                  <SelectTrigger className="w-[125px] text-xs h-9">
                    <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
                    <SelectValue placeholder="Prioridad">
                      {prioridadFilter === 'TODAS'
                        ? 'Todas'
                        : prioridadFilter === 'URGENTE'
                        ? 'Urgente'
                        : prioridadFilter === 'ALTA'
                        ? 'Alta'
                        : prioridadFilter === 'MEDIA'
                        ? 'Media'
                        : prioridadFilter === 'BAJA'
                        ? 'Baja'
                        : 'Prioridad'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODAS">Todas</SelectItem>
                    <SelectItem value="URGENTE">Urgente</SelectItem>
                    <SelectItem value="ALTA">Alta</SelectItem>
                    <SelectItem value="MEDIA">Media</SelectItem>
                    <SelectItem value="BAJA">Baja</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={sortBy}
                  onValueChange={(val) => val && setSortBy(val as 'reciente' | 'antiguo' | 'prioridad')}
                >
                  <SelectTrigger className="w-[125px] text-xs h-9">
                    <SelectValue placeholder="Ordenar">
                      {sortBy === 'reciente'
                        ? 'Más recientes'
                        : sortBy === 'antiguo'
                        ? 'Más antiguos'
                        : 'Mayor prioridad'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reciente">Más recientes</SelectItem>
                    <SelectItem value="antiguo">Más antiguos</SelectItem>
                    <SelectItem value="prioridad">Mayor prioridad</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Table */}
            <div className="rounded-lg border bg-card shadow-xs overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                    <TableHead className="w-[130px]">Código</TableHead>
                    <TableHead>Asunto y Procedimiento</TableHead>
                    <TableHead>Área Solicitante</TableHead>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Técnico Asignado</TableHead>
                    <TableHead className="w-[90px]">Prioridad</TableHead>
                    <TableHead className="w-[110px]">Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-40 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-red-700" />
                          <span className="text-xs text-muted-foreground font-medium">
                            Cargando la bandeja del área...
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-44 text-center">
                        <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto text-muted-foreground">
                          <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-500">
                            <FolderKanban className="h-6 w-6 text-amber-600" />
                          </div>
                          <span className="text-sm font-semibold text-foreground">
                            Bandeja al día
                          </span>
                          <span className="text-xs">
                            No hay solicitudes en esta sección de la bandeja del área.
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setActiveTab('todas');
                              setSearch('');
                              setPrioridadFilter('TODAS');
                              setTecnicoFilter('TODOS');
                            }}
                            className="mt-2 text-xs"
                          >
                            Limpiar filtros
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredList.map((sol) => (
                      <TableRow
                        key={sol.id}
                        className="hover:bg-muted/40 cursor-pointer transition-colors"
                        onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}
                      >
                        <TableCell>
                          <code className="text-xs font-mono font-bold text-red-700 bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded border border-red-200 dark:border-red-900/50">
                            {sol.codigo}
                          </code>
                          <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(sol.fechaSolicitud || sol.createdAt).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground text-sm line-clamp-1 max-w-[280px]">
                            {sol.asunto}
                          </div>
                          <div className="text-xs text-muted-foreground line-clamp-1 max-w-[280px] mt-0.5">
                            {sol.procedimientoDestino?.nombre || 'Procedimiento estándar'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-xs">
                            <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate max-w-[150px]">
                              {sol.areaSolicitante?.nombre || 'N/A'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium text-foreground">
                            {sol.solicitante
                              ? `${sol.solicitante.nombres} ${sol.solicitante.apellidoPaterno}`
                              : 'N/A'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {sol.solicitante?.correoInstitucional || ''}
                          </div>
                        </TableCell>
                        <TableCell>
                          {sol.asignadoA ? (
                            <div className="flex items-center gap-1.5">
                              <div className="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {sol.asignadoA.nombres?.[0]}
                                {sol.asignadoA.apellidoPaterno?.[0]}
                              </div>
                              <div className="truncate max-w-[140px]">
                                <span className="text-xs font-medium text-foreground block truncate">
                                  {sol.asignadoA.nombres} {sol.asignadoA.apellidoPaterno}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[11px] font-semibold text-amber-700 border-amber-300 bg-amber-50 dark:bg-amber-950/30 gap-1"
                            >
                              <AlertCircle className="h-3 w-3" />
                              Por derivar
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{getPrioridadBadge(sol.prioridad)}</TableCell>
                        <TableCell>{getEstadoBadge(sol.estado)}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {sol.estado === 'PENDIENTE_DERIVACION' ||
                            sol.estado === 'REGISTRADA' ||
                            !sol.asignadoA ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenDerivacion(sol)}
                                className="h-7 text-xs gap-1 border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100"
                              >
                                <Share2 className="h-3 w-3 text-amber-700" />
                                <span>Derivar</span>
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleOpenDerivacion(sol)}
                                className="h-7 text-xs gap-1 text-slate-600 hover:text-slate-900"
                              >
                                <UserCheck className="h-3 w-3" />
                                <span>Reasignar</span>
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}
                              className="h-7 text-xs gap-1 hover:text-red-700 hover:bg-red-50"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Ver</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        {/* Modal: Derivar / Asignar Solicitud a Técnico */}
        <Dialog open={!!solicitudToDerivar} onOpenChange={() => setSolicitudToDerivar(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <Share2 className="h-4 w-4 text-amber-600" />
                Derivar Requerimiento a Técnico
              </DialogTitle>
              <DialogDescription className="text-xs">
                Asigna un técnico especialista de tu área para atender la solicitud{' '}
                <strong className="text-foreground">{solicitudToDerivar?.codigo}</strong>.
              </DialogDescription>
            </DialogHeader>

            {solicitudToDerivar && (
              <div className="space-y-3.5 my-2">
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border text-xs space-y-1">
                  <p>
                    <strong>Asunto:</strong> {solicitudToDerivar.asunto}
                  </p>
                  <p>
                    <strong>Solicitado por:</strong> {solicitudToDerivar.solicitante?.nombres}{' '}
                    {solicitudToDerivar.solicitante?.apellidoPaterno} (
                    {solicitudToDerivar.areaSolicitante?.nombre})
                  </p>
                  <p>
                    <strong>Prioridad:</strong> {solicitudToDerivar.prioridad}
                  </p>
                  {solicitudToDerivar.asignadoA && (
                    <p className="text-amber-700">
                      <strong>Actualmente asignado a:</strong>{' '}
                      {solicitudToDerivar.asignadoA.nombres}{' '}
                      {solicitudToDerivar.asignadoA.apellidoPaterno}
                    </p>
                  )}
                </div>

                <Field>
                  <FieldLabel className="text-xs font-semibold">
                    Seleccionar Técnico Responsable *
                  </FieldLabel>
                  <Select value={selectedTecnicoId} onValueChange={(val) => setSelectedTecnicoId(val || '')}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Elige un técnico del equipo...">
                        {(() => {
                          const u = usuarios.find((t) => t.id.toString() === selectedTecnicoId);
                          return u ? `${u.nombres} ${u.apellidoPaterno} (${u.area?.nombre || 'General'})` : undefined;
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {tecnicosArea.length > 0 ? (
                        tecnicosArea.map((u) => (
                          <SelectItem key={u.id} value={u.id.toString()} className="text-xs">
                            {u.nombres} {u.apellidoPaterno}{' '}
                            {u.area?.nombre ? `(${u.area.nombre})` : ''}
                          </SelectItem>
                        ))
                      ) : (
                        usuarios.map((u) => (
                          <SelectItem key={u.id} value={u.id.toString()} className="text-xs">
                            {u.nombres} {u.apellidoPaterno} ({u.area?.nombre || 'General'})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel className="text-xs font-semibold">
                    Instrucciones / Observaciones de Derivación
                  </FieldLabel>
                  <Textarea
                    placeholder="Escribe indicaciones específicas, plazos sugeridos o instrucciones para el técnico..."
                    value={derivarComentario}
                    onChange={(e) => setDerivarComentario(e.target.value)}
                    rows={3}
                    className="text-xs resize-none"
                  />
                </Field>

                <div>
                  <FieldLabel className="text-xs font-semibold mb-1.5 block">
                    Adjuntar Documento o Instrucción (Opcional)
                  </FieldLabel>
                  <MediaFileUploader
                    targetPath="solicitudes/derivaciones"
                    label="Subir Adjunto de Derivación"
                    description="Memorándum, directiva o requerimiento formal (PDF, Word)"
                    initialUrl={derivarArchivoUrl}
                    initialName={derivarArchivoNombre}
                    onFileUploaded={({ url, originalName }) => {
                      setDerivarArchivoUrl(url);
                      setDerivarArchivoNombre(originalName);
                    }}
                    onFileRemoved={() => {
                      setDerivarArchivoUrl('');
                      setDerivarArchivoNombre('');
                    }}
                  />
                </div>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSolicitudToDerivar(null)}
                disabled={isDerivando}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmarDerivacion}
                disabled={isDerivando || !selectedTecnicoId}
                className="text-xs bg-amber-700 hover:bg-amber-800 text-white gap-1.5"
              >
                {isDerivando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirmar Derivación
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  );
}
