import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { FolderKanbanIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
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
  useGetCandidatosDerivacionQuery,
} from '@/modules/solicitud/api/solicitudApi';
import { useGetAreasGestionQuery } from '@/modules/area/api/areaApi';
import { useAppSelector } from '@/store/hooks';
import type { Solicitud } from '@/modules/solicitud/types';
import toast from 'react-hot-toast';
import { skipToken } from '@reduxjs/toolkit/query';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

export function BandejaAreaPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAppSelector((state) => state.auth.user);
  const { gestionId, tienePermiso } = usePermisosGestion();
  const usuarioSesion = useAppSelector((state) => state.auth.user);
  // Solo el jefe del área destino deriva a su personal.
  const esJefeDestino = (sol: Solicitud) =>
    esSuperadmin(usuarioSesion) ||
    (!!usuarioSesion?.id && sol.areaDestino?.responsable?.id === usuarioSesion.id);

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

  const [derivarSolicitud, { isLoading: isDerivando }] = useDerivarSolicitudMutation();

  // Filters State
  const [activeTab, setActiveTab] = useState<string>('por-derivar');
  const [search, setSearch] = useState<string>('');
  const [prioridadFilter, setPrioridadFilter] = useState<string>('TODAS');
  const [ingenieroFilter, setIngenieroFilter] = useState<string>('TODOS');
  const [sortBy, setSortBy] = useState<'reciente' | 'antiguo' | 'prioridad'>('reciente');

  // Quick Derivation Modal state
  const [solicitudToDerivar, setSolicitudToDerivar] = useState<Solicitud | null>(null);

  const {
    currentData: candidatos = [],
    isFetching: cargandoCandidatos,
    isError: errorCandidatos,
    refetch: recargarCandidatos,
  } = useGetCandidatosDerivacionQuery(
    solicitudToDerivar &&
      solicitudToDerivar.unidadGestion.id === gestionId &&
      tienePermiso('solicitudes.derivar') &&
      esJefeDestino(solicitudToDerivar)
      ? solicitudToDerivar.id
      : skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );

  const [selectedIngenieroId, setSelectedIngenieroId] = useState<string>('');

  // Se autocompleta con el personal responsable del procedimiento; el jefe puede cambiarlo.
  const candidatoSugerido = candidatos.find((candidato) => candidato.sugerido);
  const valorIngeniero =
    selectedIngenieroId || (candidatoSugerido ? String(candidatoSugerido.id) : '');
  const candidatoSeleccionado = candidatos.find(
    (candidato) =>
      String(candidato.id) === valorIngeniero,
  );

  const [derivarComentario, setDerivarComentario] = useState<string>('');

  const ingenierosArea = useMemo(() => {
    const asignados = bandejaArea.flatMap(
        (solicitud) =>
          solicitud.asignadoA ? [solicitud.asignadoA] : [],
      );

  return Array.from(
    new Map(
      asignados.map((usuario) => [usuario.id, usuario]),
    ).values(),
  );
}, [bandejaArea]);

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

  if (ingenieroFilter === 'SIN_ASIGNAR') {
    result = result.filter((s) => !s.asignadoA);
  } else if (ingenieroFilter !== 'TODOS') {
    const tecId = parseInt(ingenieroFilter, 10);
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
}, [listByTab, prioridadFilter, ingenieroFilter, search, sortBy]);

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
  setSelectedIngenieroId('');
  setDerivarComentario('');
};

const handleConfirmarDerivacion = async () => {
    if (
      !solicitudToDerivar ||
      solicitudToDerivar.unidadGestion.id !== gestionId ||
      !tienePermiso('solicitudes.derivar') ||
      cargandoCandidatos ||
      errorCandidatos ||
      !candidatoSeleccionado
    ) {
      toast.error('Selecciona un candidato válido para esta solicitud.');
      return;
    }


    try {
      await derivarSolicitud({
        id: solicitudToDerivar.id,
        data: {
          ingenieroId: candidatoSeleccionado.id,
          comentario: derivarComentario.trim() || undefined,
        },
      }).unwrap();

      toast.success(
        `Solicitud ${solicitudToDerivar.codigo} derivada correctamente al ingeniero asignado.`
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
      case 'PENDIENTE_APROBACION':
        return <Badge className="bg-sky-100 text-sky-800 border-sky-300 hover:bg-sky-100">Por aprobar (jefe)</Badge>;
      case 'OBSERVADA_ORIGEN':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-100">Observada por el jefe</Badge>;
      case 'DEVUELTA':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-100">Devuelta</Badge>;
      case 'RECHAZADA':
        return <Badge variant="destructive">Rechazada</Badge>;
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
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-red bg-red-100 border border-red-300 px-2 py-0.5 rounded-full animate-pulse">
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
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div>
          <PageHeader
            icon={<FolderKanbanIcon />}
            title="Bandeja del área"
            description="Recepción y derivación de requerimientos. Asigna ingenieros y monitorea el cumplimiento."
            badges={<>{puedeLeerBandeja && areas.length > 0 ? (
                      <Select
                        value={selectedAreaId === null ? '' : String(selectedAreaId)}
                        onValueChange={(val) => val && handleSelectArea(parseInt(val, 10))}
                      >
                        <SelectTrigger className="h-8 text-xs font-semibold w-auto min-w-[200px]">
                          <Building2 className="h-3.5 w-3.5 mr-1.5 text-brand-slate" />
                          <SelectValue placeholder="Seleccionar área">
                            {areas.find((a) => a.id === selectedAreaId)?.nombre || 'Seleccionar área'}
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
                        className="gap-1.5"
                      >
                        <Building2 className="h-3 w-3 text-brand-slate" />
                        {selectedAreaObj?.nombre || 'Área asignada'}
                      </Badge>
                    )}</>}
            actions={<><Button
                variant="outline"
                
                onClick={() => refetch()}
                disabled={
                  isFetching ||
                  cargandoAreas ||
                  errorAreas ||
                  selectedAreaId === null ||
                  !puedeLeerBandeja
                }
                className="gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                <span>Refrescar</span>
              </Button>
              <Button
                variant="outline"
                
                onClick={() => navigate('/inicio/solicitudes/pendientes')}
                className="gap-1.5"
              >
                <Inbox className="h-3.5 w-3.5 text-brand-red" />
                <span>Mis pendientes</span>
              </Button>
              <Button
                
                onClick={() => navigate('/inicio/solicitudes/nueva')}
                className="gap-1.5"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Nueva solicitud</span>
              </Button></>}
          />
          <div className="-mt-4 empty:hidden">{errorAreas ? (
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
                  ) : null}</div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card
              className={`cursor-pointer transition-all border-slate-200 hover:border-slate-400 ${activeTab === 'todas' ? 'ring-2 ring-slate-400 bg-slate-50/50 dark:bg-slate-900/50' : ''
                }`}
              onClick={() => setActiveTab('todas')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-muted-foreground">
                  Total área
                </CardTitle>
                <FolderKanban className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-[11px] text-muted-foreground">Recibidas en la unidad</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-amber-300 hover:border-amber-500 ${activeTab === 'por-derivar'
                  ? 'ring-2 ring-amber-500 bg-amber-50/50 dark:bg-amber-950/30'
                  : 'bg-amber-50/20'
                }`}
              onClick={() => setActiveTab('por-derivar')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Por derivar
                </CardTitle>
                <Clock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-amber-700">{stats.porDerivar}</div>
                <p className="text-[11px] text-amber-800/80 font-medium">Requieren ingeniero</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-blue-200 hover:border-blue-400 ${activeTab === 'en-atencion' ? 'ring-2 ring-blue-400 bg-blue-50/30 dark:bg-blue-950/20' : ''
                }`}
              onClick={() => setActiveTab('en-atencion')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-blue-700">
                  En atención
                </CardTitle>
                <Wrench className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-blue-700">{stats.enAtencion}</div>
                <p className="text-[11px] text-muted-foreground">En manos de ingenieros</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-purple-200 hover:border-purple-400 ${activeTab === 'por-conformidad'
                  ? 'ring-2 ring-purple-400 bg-purple-50/30 dark:bg-purple-950/20'
                  : ''
                }`}
              onClick={() => setActiveTab('por-conformidad')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-purple-700">
                  Por conformidad
                </CardTitle>
                <CheckCircle2 className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-2xl font-bold text-purple-700">{stats.porConformidad}</div>
                <p className="text-[11px] text-muted-foreground">Atención culminada</p>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all border-emerald-200 hover:border-emerald-400 ${activeTab === 'cerradas' ? 'ring-2 ring-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20' : ''
                }`}
              onClick={() => setActiveTab('cerradas')}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
                <CardTitle className="text-[11px] font-semibold text-emerald-700">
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

                <Select value={ingenieroFilter} onValueChange={(val) => setIngenieroFilter(val || 'TODOS')}>
                  <SelectTrigger className="w-[145px] text-xs h-9">
                    <User className="h-3 w-3 mr-1 text-muted-foreground" />
                    <SelectValue placeholder="Ingeniero">
                      {ingenieroFilter === 'TODOS'
                        ? 'Todos Ingenieros'
                        : ingenieroFilter === 'SIN_ASIGNAR'
                          ? '⚠️ Sin Asignar'
                          : (() => {
                            const u = ingenierosArea.find((t) => t.id.toString() === ingenieroFilter);
                            return u ? `${u.nombres} ${u.apellidoPaterno}` : 'Ingeniero';
                          })()}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos ingenieros</SelectItem>
                    <SelectItem value="SIN_ASIGNAR">⚠️ Sin Asignar</SelectItem>
                    {ingenierosArea.map((u) => (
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
                    <TableHead>Asunto y procedimiento</TableHead>
                    <TableHead>Área solicitante</TableHead>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Ingeniero asignado</TableHead>
                    <TableHead className="w-[90px]">Prioridad</TableHead>
                    <TableHead className="w-[110px]">Estado</TableHead>
                    <TableHead data-acciones className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-40 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-brand-red" />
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
                              setIngenieroFilter('TODOS');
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
                          <code className="text-xs font-mono font-bold text-brand-red bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded border border-red-200 dark:border-red-900/50">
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
                            {sol.procedimientoDestino?.nombre || 'Procedimiento por definir'}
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
                            {tienePermiso('solicitudes.derivar') && esJefeDestino(sol) &&
                              ['REGISTRADA', 'PENDIENTE_DERIVACION'].includes(sol.estado) && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenDerivacion(sol)}
                                >
                                  Derivar
                                </Button>
                              )}

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => navigate(`/inicio/solicitudes/${sol.id}`)}
                              className="h-7 text-xs gap-1 hover:text-brand-red hover:bg-red-50"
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

        {/* Modal: Derivar / Asignar Solicitud a Ingeniero */}
        <Dialog open={!!solicitudToDerivar} onOpenChange={() => setSolicitudToDerivar(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <Share2 className="h-4 w-4 text-amber-600" />
                Derivar requerimiento a ingeniero
              </DialogTitle>
              <DialogDescription className="text-xs">
                Selecciona un miembro autorizado del área destino y registra las instrucciones para la atención.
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

                <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                  <p className="font-semibold text-muted-foreground">Procedimiento a aplicar</p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {solicitudToDerivar?.procedimientoDestino ? `${solicitudToDerivar.procedimientoDestino.codigo} · ${solicitudToDerivar.procedimientoDestino.nombre}` : 'Sin procedimiento: devuélvela al jefe solicitante'}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Lo eligió el jefe del área solicitante. Si no corresponde, usa «Devolver al jefe solicitante» en el detalle.</p>
                </div>

                <Field>
                  <FieldLabel className="text-xs font-semibold">
                    Seleccionar Ingeniero Responsable *
                  </FieldLabel>
                        <Select
                          value={valorIngeniero}
                          onValueChange={(value) => setSelectedIngenieroId(value || '')}
                          disabled={cargandoCandidatos || errorCandidatos}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecciona un ingeniero">
                              {candidatoSeleccionado
                                ? `${candidatoSeleccionado.nombres} ${candidatoSeleccionado.apellidoPaterno}`
                                : undefined}
                            </SelectValue>
                          </SelectTrigger>

                          <SelectContent>
                            {candidatos.map((candidato) => (
                              <SelectItem
                                key={candidato.id}
                                value={String(candidato.id)}
                              >
                                {candidato.nombres} {candidato.apellidoPaterno}
                                {' '}({candidato.username}){candidato.sugerido ? ' · responsable del procedimiento' : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {candidatoSugerido && candidatoSeleccionado?.id === candidatoSugerido.id && (
                  <p className="mt-1 text-xs text-emerald-700">Autocompletado: es el personal responsable de este procedimiento. Puedes cambiarlo.</p>
                )}
                {cargandoCandidatos ? (
                          <p className="text-sm text-muted-foreground">
                            Consultando candidatos…
                          </p>
                        ) : errorCandidatos ? (
                          <div className="space-y-2 text-sm">
                            <p>No se pudieron consultar los candidatos.</p>

                            <button
                              type="button"
                              className="underline"
                              onClick={() => void recargarCandidatos()}
                            >
                              Reintentar
                            </button>
                          </div>
                        ) : candidatos.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            No hay miembros activos del área destino con los permisos
                            necesarios para atender esta solicitud.
                          </p>
                        ) : null}
                      </Field>

                      <Field>
                        <FieldLabel className="text-xs font-semibold">
                          Instrucciones / Observaciones de Derivación
                        </FieldLabel>
                        <Textarea
                          placeholder="Escribe indicaciones específicas, plazos sugeridos o instrucciones para el ingeniero..."
                          value={derivarComentario}
                          onChange={(e) => setDerivarComentario(e.target.value)}
                          rows={3}
                          className="text-xs resize-none"
                        />
                      </Field>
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
                        disabled={
                          isDerivando ||
                          cargandoCandidatos ||
                          errorCandidatos ||
                          !candidatoSeleccionado
                        }
                        className="text-xs bg-amber-700 hover:bg-amber-800 text-white gap-1.5"
                      >
                        {isDerivando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Confirmar derivación
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </SidebarInset>
    </SidebarProvider>
          );
}
