import {TareaAcciones,CronogramaDesactivarButton} from '@/components/tarea-acciones';
import {usePermisosGestion} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import {useArchivoAutorizado} from '@/modules/archivos/useArchivoAutorizado';
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  useGetTareasListQuery,
  useAddTareaProcedimientoMutation
} from "@/modules/procedimiento/api/procedimientoApi"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import { TareaEvidenciaModal } from "@/components/tarea-evidencia-modal"
import { ProcedimientoCombobox } from "@/components/procedimiento-combobox"
import { AreaCombobox } from "@/components/area-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import { TareaFormModal, type TareaFormData } from "@/components/tarea-form-modal"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  CheckSquare,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UploadCloud,
  FileText,
  Search,
  Filter,
  Plus,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X
} from "lucide-react"
import { Input } from "@/components/ui/input"
import toast from "react-hot-toast"

export function TareasPage() {
  const navigate = useNavigate()
  const {gestionId,tienePermiso}=usePermisosGestion();
  const {descargar}=useArchivoAutorizado();

  // Estados de filtros y paginación para el Backend
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [searchQuery, setSearchQuery] = useState("")
  const [fechaInicio, setFechaInicio] = useState("")
  const [fechaFin, setFechaFin] = useState("")
  const [filterSemaf, setFilterSemaf] = useState<"TODAS" | "ROJO" | "AMARILLO" | "VERDE">("TODAS")
  const [selectedAreaId, setSelectedAreaId] = useState<number | undefined>()

  const { currentData: response, isLoading, isFetching, isError, refetch } = useGetTareasListQuery({
    unidadGestionId:gestionId||undefined,
    page,
    limit,
    search: searchQuery.trim() || undefined,
    semaforo: filterSemaf,
    areaId: selectedAreaId,
    fechaInicio: fechaInicio || undefined,
    fechaFin: fechaFin || undefined,
  })

  const [addTarea] = useAddTareaProcedimientoMutation()

  // Modales
  const [isEvidenciaModalOpen, setEvidenciaModalOpen] = useState(false)
  const [selectedTareaId, setSelectedTareaId] = useState<number | null>(null)
  const [selectedTareaNombre, setSelectedTareaNombre] = useState<string>("")

  // Modal para crear tarea directa
  const [isCreateTareaModalOpen, setCreateTareaModalOpen] = useState(false)
  const [selectedProcId, setSelectedProcId] = useState<number | undefined>()

  const activeUnidad = (() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  const tareas = response?.items || []
  const total = response?.total || 0
  const totalPages = response?.totalPages || 1
  const countVerde = response?.countVerde || 0
  const countAmarillo = response?.countAmarillo || 0
  const countRojo = response?.countRojo || 0

  const handleOpenEvidenciaModal = (tareaId: number, tareaNombre: string) => {
    setSelectedTareaId(tareaId)
    setSelectedTareaNombre(tareaNombre)
    setEvidenciaModalOpen(true)
  }

  const handleDirectCreateTarea = async (data: TareaFormData) => {
    if (!selectedProcId) {
      toast.error("Por favor selecciona un procedimiento primero.")
      return
    }

    try {
      await addTarea({
        procedimientoId: selectedProcId,
        data: {
          nombre: data.nombre,
          descripcion: data.descripcion,
          fechaInicio: data.fechaInicio,
          fechaLimite: data.fechaLimite,
          responsableId: data.responsableId,
        },
      }).unwrap()

      toast.success("Tarea registrada exitosamente")
      setCreateTareaModalOpen(false)
      setSelectedProcId(undefined)
      refetch()
    } catch (error: any) {
      console.error("Error al crear tarea:", error)
      throw error
    }
  }

  const handleClearFilters = () => {
    setSearchQuery("")
    setFechaInicio("")
    setFechaFin("")
    setFilterSemaf("TODAS")
    setSelectedAreaId(undefined)
    setPage(1)
  }

  const hasActiveFilters = Boolean(searchQuery || fechaInicio || fechaFin || filterSemaf !== "TODAS" || selectedAreaId)

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* Header Breadcrumbs */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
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
                  <BreadcrumbPage>Tareas Específicas</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <Button
            disabled={!tienePermiso('tareas.crear')||!tienePermiso('procedimientos.leer')} onClick={() => setCreateTareaModalOpen(true)}
            className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold shadow-xs"
          >
            <Plus className="h-4 w-4" />
            Nueva Tarea Directa
          </Button>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-6 w-full">
          {isError&&<p role="alert">No se pudieron consultar las tareas. <button className="underline" onClick={()=>void refetch()}>Reintentar</button></p>}
          {/* BANNER INFORMATIVO / HEADER DE SECCIÓN */}
          <div className="bg-card border rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className="bg-slate-800 text-white font-bold text-xs px-2.5 py-0.5">
                  Órdenes Directas & Evidencias
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Unidad: <strong>{activeUnidad?.nombre || "Gestión de Calidad"}</strong>
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Tareas Específicas del Procedimiento
              </h1>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Lista global de tareas directas independientes asignadas a procedimientos. Supervise el estado de cumplimiento, filtro por rango de fechas desde el backend y adjunte comprobantes de prueba.
              </p>
            </div>
          </div>

          {/* TARJETAS DE RESUMEN KPI - SEMÁFORO DE LA PÁGINA DE TAREAS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card
              className={cn(
                "cursor-pointer transition-all border-emerald-600/30 bg-emerald-50/20 hover:border-emerald-600",
                filterSemaf === "VERDE" && "ring-2 ring-emerald-600"
              )}
              onClick={() => {
                setFilterSemaf(filterSemaf === "VERDE" ? "TODAS" : "VERDE")
                setPage(1)
              }}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase">
                    Completadas / Al Día (Verde)
                  </p>
                  <p className="text-2xl font-extrabold text-emerald-700 mt-1">{countVerde}</p>
                </div>
                <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              className={cn(
                "cursor-pointer transition-all border-amber-500/30 bg-amber-50/20 hover:border-amber-500",
                filterSemaf === "AMARILLO" && "ring-2 ring-amber-500"
              )}
              onClick={() => {
                setFilterSemaf(filterSemaf === "AMARILLO" ? "TODAS" : "AMARILLO")
                setPage(1)
              }}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase">
                    Por Vencer ≤ 3 días (Amarillo)
                  </p>
                  <p className="text-2xl font-extrabold text-amber-700 mt-1">{countAmarillo}</p>
                </div>
                <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              className={cn(
                "cursor-pointer transition-all border-red-600/30 bg-red-50/20 hover:border-red-600",
                filterSemaf === "ROJO" && "ring-2 ring-red-600"
              )}
              onClick={() => {
                setFilterSemaf(filterSemaf === "ROJO" ? "TODAS" : "ROJO")
                setPage(1)
              }}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase">
                    Vencidas (Rojo)
                  </p>
                  <p className="text-2xl font-extrabold text-red-700 mt-1">{countRojo}</p>
                </div>
                <div className="p-3 bg-red-100 text-red-700 rounded-xl">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* BARRA DE BÚSQUEDA Y FILTROS DEL SERVIDOR */}
          <Card className="border shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* BUSCADOR */}
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nombre de tarea, descripción o código de procedimiento..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setPage(1)
                    }}
                    className="pl-9 text-xs"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* FILTRO POR ÁREA */}
                <div className="w-full md:w-64">
                  <AreaCombobox
                    value={selectedAreaId}
                    onChange={(val) => {
                      setSelectedAreaId(val)
                      setPage(1)
                    }}
                  />
                </div>
              </div>

              {/* FILTROS POR RANGO DE FECHA Y SEMÁFORO */}
              <div className="flex items-center justify-between gap-3 border-t pt-3 flex-wrap">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <Filter className="h-3.5 w-3.5" /> Fechas:
                  </span>
                  <div className="w-full sm:w-36">
                    <DatePicker
                      value={fechaInicio}
                      onChange={(val) => {
                        setFechaInicio(val)
                        setPage(1)
                      }}
                      placeholder="Fecha Desde"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline">-</span>
                  <div className="w-full sm:w-36">
                    <DatePicker
                      value={fechaFin}
                      onChange={(val) => {
                        setFechaFin(val)
                        setPage(1)
                      }}
                      placeholder="Fecha Hasta"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-muted-foreground">Semáforo:</span>
                  <Button
                    size="sm"
                    variant={filterSemaf === "TODAS" ? "default" : "outline"}
                    onClick={() => {
                      setFilterSemaf("TODAS")
                      setPage(1)
                    }}
                    className="h-8 text-xs font-semibold"
                  >
                    Todas ({countVerde + countAmarillo + countRojo})
                  </Button>
                  <Button
                    size="sm"
                    variant={filterSemaf === "VERDE" ? "default" : "outline"}
                    onClick={() => {
                      setFilterSemaf("VERDE")
                      setPage(1)
                    }}
                    className={cn("h-8 text-xs font-semibold", filterSemaf === "VERDE" && "bg-emerald-700 text-white")}
                  >
                    Al Día ({countVerde})
                  </Button>
                  <Button
                    size="sm"
                    variant={filterSemaf === "AMARILLO" ? "default" : "outline"}
                    onClick={() => {
                      setFilterSemaf("AMARILLO")
                      setPage(1)
                    }}
                    className={cn("h-8 text-xs font-semibold", filterSemaf === "AMARILLO" && "bg-amber-600 text-white")}
                  >
                    Por vencer ({countAmarillo})
                  </Button>
                  <Button
                    size="sm"
                    variant={filterSemaf === "ROJO" ? "default" : "outline"}
                    onClick={() => {
                      setFilterSemaf("ROJO")
                      setPage(1)
                    }}
                    className={cn("h-8 text-xs font-semibold", filterSemaf === "ROJO" && "bg-red-700 text-white")}
                  >
                    Vencidas ({countRojo})
                  </Button>

                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearFilters}
                      className="h-8 text-xs px-2.5 text-red-700 hover:bg-red-50 hover:text-red-800 gap-1 shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                      Limpiar
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* TABLA PRINCIPAL DE TAREAS ESPECÍFICAS CON PAGINACIÓN DESDE EL BACKEND */}
          <Card className="border shadow-xs overflow-hidden relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 backdrop-blur-2xs z-10 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-red-700" />
              </div>
            )}

            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-slate-800" />
                Listado de Tareas Específicas ({total})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-red-700" />
                  <span>Cargando tareas específicas del servidor...</span>
                </div>
              ) : tareas.length === 0 ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  {hasActiveFilters
                    ? "No se encontraron tareas específicas que coincidan con los filtros seleccionados."
                    : "No hay tareas específicas independientes registradas para esta unidad de gestión."}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>Tarea / Orden Directa</TableHead>
                      <TableHead>Procedimiento Perteneciente</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Fecha Límite</TableHead>
                      <TableHead>Semáforo / Estado</TableHead>
                      <TableHead>Evidencia / Prueba</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tareas.map((tarea: any, tIdx: number) => {
                      const evidencias = tarea.pathEvidencias || []
                      const isCompletada = tarea.estado === "COMPLETADO" || evidencias.length > 0
                      const proc = tarea.procedimiento || {}

                      return (
                        <TableRow key={tarea.id || tIdx} className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-center font-bold text-xs text-muted-foreground">
                            {(page - 1) * limit + tIdx + 1}
                          </TableCell>
                          <TableCell>
                            <p className="font-bold text-xs text-foreground">{tarea.nombre}</p>
                            {tarea.descripcion && (
                              <p className="text-[11px] text-muted-foreground max-w-md line-clamp-1">
                                {tarea.descripcion}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="font-mono text-[10px] bg-red-50 text-red-700 border-red-200">
                                {proc.codigo || "—"}
                              </Badge>
                              <span className="text-xs text-foreground font-medium truncate max-w-[180px]">
                                {proc.nombre || "—"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px]">
                              {proc.area?.nombre || "—"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {tarea.fechaLimite
                              ? new Date(tarea.fechaLimite).toLocaleDateString("es-PE", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <TareaSemaforoBadge
                              estado={tarea.estado}
                              fechaLimite={tarea.fechaLimite}
                              pathEvidencias={tarea.pathEvidencias}
                            />
                          </TableCell>
                          <TableCell>
                            {evidencias.length > 0 ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {evidencias.map((evUrl: string, evIdx: number) => {
                                  const fn = evUrl.split("/").pop() || `Prueba ${evIdx + 1}`
                                  return (
                                    <Badge
                                      key={evIdx}
                                      variant="secondary"
                                      className="gap-1 cursor-pointer hover:bg-muted font-normal text-[10px]"
                                      onClick={() => void descargar(`/procedimiento/tareas/${tarea.id}/evidencias/${evIdx}`,fn,true)}
                                      title={`Ver ${fn}`}
                                    >
                                      <FileText className="h-3 w-3 text-emerald-600" />
                                      <span className="max-w-[100px] truncate">{fn}</span>
                                    </Badge>
                                  )
                                })}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Sin evidencia</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2 flex-wrap"><TareaAcciones tarea={tarea}/>
                              <Button
                                size="sm"
                                variant={isCompletada ? "outline" : "default"}
                                disabled={!tienePermiso('tareas.adjuntar_evidencia')||!tienePermiso('tareas.completar')} onClick={() => handleOpenEvidenciaModal(tarea.id, tarea.nombre)}
                                className={cn(
                                  "h-7 text-xs font-semibold gap-1",
                                  !isCompletada && "bg-red-700 hover:bg-red-800 text-white"
                                )}
                              >
                                <UploadCloud className="h-3.5 w-3.5" />
                                {isCompletada ? "Subir más evidencia" : "Subir evidencia"}
                              </Button>
                              {proc.id && (
                                <Button
                                  size="icon-xs"
                                  variant="ghost"
                                  onClick={() => navigate(`/inicio/procesos/detalle/${proc.id}`)}
                                  title="Ir al procedimiento"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>

            {/* PIE DE TABLA CON CONTROLES DE PAGINACIÓN DESDE EL BACKEND */}
            <div className="p-3 border-t bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span>Registros por página:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value))
                    setPage(1)
                  }}
                  className="h-7 border rounded px-2 bg-background text-xs font-semibold focus:outline-hidden"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
                <span className="ml-2 font-medium">Total: <strong>{total}</strong> tareas</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-medium mr-2">
                  Página <strong>{page}</strong> de <strong>{totalPages}</strong>
                </span>

                <Button
                  variant="outline"
                  size="icon-xs"
                  className="h-7 w-7"
                  onClick={() => setPage(1)}
                  disabled={page <= 1 || isFetching}
                  title="Primera página"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </Button>

                <Button
                  variant="outline"
                  size="icon-xs"
                  className="h-7 w-7"
                  onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                  disabled={page <= 1 || isFetching}
                  title="Página anterior"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>

                <Button
                  variant="outline"
                  size="icon-xs"
                  className="h-7 w-7"
                  onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={page >= totalPages || isFetching}
                  title="Página siguiente"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>

                <Button
                  variant="outline"
                  size="icon-xs"
                  className="h-7 w-7"
                  onClick={() => setPage(totalPages)}
                  disabled={page >= totalPages || isFetching}
                  title="Última página"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </SidebarInset>

      {/* MODAL PARA SUBIR EVIDENCIAS */}
      <TareaEvidenciaModal
        open={isEvidenciaModalOpen}
        onOpenChange={setEvidenciaModalOpen}
        tareaId={selectedTareaId}
        tareaNombre={selectedTareaNombre}
        onEvidenciaUploaded={() => refetch()}
      />

      {/* MODAL CREAR TAREA DIRECTA */}
      <Dialog open={isCreateTareaModalOpen} onOpenChange={setCreateTareaModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Nueva Tarea Específica</DialogTitle>
            <DialogDescription>
              Selecciona el procedimiento al que pertenecerá esta tarea e ingresa la fecha límite.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <FieldGroup>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="areaSel">1. Área Perteneciente (Filtro)</FieldLabel>
                  <AreaCombobox value={selectedAreaId} onChange={setSelectedAreaId} />
                </Field>

                <Field>
                  <FieldLabel htmlFor="procSel">2. Procedimiento Asignado <span className="text-destructive">*</span></FieldLabel>
                  <ProcedimientoCombobox
                    value={selectedProcId}
                    onChange={setSelectedProcId}
                    areaId={selectedAreaId}
                  />
                </Field>
              </div>
            </FieldGroup>

            {selectedProcId ? (
              <div className="border rounded-xl p-4 bg-muted/20">
                <TareaFormModal
                  open={isCreateTareaModalOpen}
                  onOpenChange={() => { }}
                  onSave={handleDirectCreateTarea}
                />
              </div>
            ) : (
              <div className="p-6 border-2 border-dashed rounded-xl text-center text-xs text-muted-foreground">
                Por favor selecciona un procedimiento arriba para habilitar la creación de la tarea.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  )
}
