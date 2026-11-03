import {TareaAcciones,CronogramaDesactivarButton} from '@/components/tarea-acciones';
import {usePermisosGestion} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import {useArchivoAutorizado} from '@/modules/archivos/useArchivoAutorizado';
import { useState, useEffect, useMemo } from "react"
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
  useGetProcesosQuery,
  useAddCronogramaProcedimientoMutation
} from "@/modules/proceso/api/procesoApi"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import { TareaEvidenciaModal } from "@/components/tarea-evidencia-modal"
import { ProcedimientoCombobox } from "@/components/procedimiento-combobox"
import { AreaCombobox } from "@/components/area-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import { CronogramaFormModal, type CronogramaFormData } from "@/components/cronograma-form-modal"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UploadCloud,
  FileText,
  Search,
  Filter,
  ChevronDown,
  ChevronRight,
  Layers,
  Plus,
  ExternalLink,
  X
} from "lucide-react"
import { Input } from "@/components/ui/input"
import toast from "react-hot-toast"

export function CronogramasPage() {
  const navigate = useNavigate()
  const {gestionId,tienePermiso}=usePermisosGestion();
  const {descargar}=useArchivoAutorizado();

  const [page,setPage]=useState(1);
  // Estados de filtros de fecha desde el Backend
  const [fechaInicio, setFechaInicio] = useState("")
  const [fechaFin, setFechaFin] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [filterSemaf, setFilterSemaf] = useState<"TODAS" | "ROJO" | "AMARILLO" | "VERDE">("TODAS")

  const { currentData: rawProcedimientos = [], isLoading, isFetching, isError, refetch } = useGetProcesosQuery({
    unidadGestionId:gestionId||undefined,
    page,limit:20,
    fechaInicio: fechaInicio || undefined,
    fechaFin: fechaFin || undefined,
  })

  const procedimientos: any[] = useMemo(() => {
    if (!rawProcedimientos) return []
    return Array.isArray(rawProcedimientos) ? rawProcedimientos : ((rawProcedimientos as any).items || [])
  }, [rawProcedimientos])

  const [addCronograma] = useAddCronogramaProcedimientoMutation()

  // Estado para expandir/colapsar cronogramas
  const [expandedCronos, setExpandedCronos] = useState<Record<string, boolean>>({})

  // Modales
  const [isEvidenciaModalOpen, setEvidenciaModalOpen] = useState(false)
  const [selectedTareaId, setSelectedTareaId] = useState<number | null>(null)
  const [selectedTareaNombre, setSelectedTareaNombre] = useState<string>("")

  // Modal para crear un nuevo cronograma
  const [isCreateCronoModalOpen, setCreateCronoModalOpen] = useState(false)
  const [selectedProcId, setSelectedProcId] = useState<number | undefined>()
  const [selectedAreaId, setSelectedAreaId] = useState<number | undefined>()

  const activeUnidad = (() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  // Filtrar procedimientos que pertenezcan a la Unidad activa
  const procedimientosDeUnidad = procedimientos.filter((p: any) => {
    if (!activeUnidad) return true
    return p.unidadGestion?.id === activeUnidad.id || p.unidadGestionId === activeUnidad.id
  })

  // Extraer todos los cronogramas registrados
  const todosLosCronogramas = procedimientosDeUnidad.flatMap((proc: any) => {
    const cronos = (proc as any).cronogramas || []
    return cronos.map((crono: any) => ({
      ...crono,
      procedimientoId: proc.id,
      procedimientoCodigo: proc.codigo,
      procedimientoNombre: proc.nombre,
      areaNombre: proc.area?.nombre || "Sin Área",
    }))
  })

  // Alternar colapsado/expandido
  const toggleExpand = (key: string) => {
    setExpandedCronos((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // Expandir todos por defecto al cargar
  useEffect(() => {
    if (todosLosCronogramas.length > 0) {
      const initialMap: Record<string, boolean> = {}
      todosLosCronogramas.forEach((crono: any, idx: number) => {
        initialMap[`${crono.procedimientoId}-${crono.id || idx}`] = true
      })
      setExpandedCronos(initialMap)
    }
  }, [procedimientos])

  // Lógica de Semáforo para tareas
  const getSemaforoCategory = (t: any): "VERDE" | "AMARILLO" | "ROJO" => {
    if (t.estado === "COMPLETADO" || (t.pathEvidencias && t.pathEvidencias.length > 0)) {
      return "VERDE"
    }
    if (!t.fechaLimite) return "VERDE"
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const limit = new Date(t.fechaLimite)
    limit.setHours(0, 0, 0, 0)

    const diffDays = Math.ceil((limit.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays < 0) return "ROJO"
    if (diffDays <= 3) return "AMARILLO"
    return "VERDE"
  }

  // Calcular métricas de la página
  const todasLasSubTareas = todosLosCronogramas.flatMap((c: any) => c.tareas || [])
  const countRojo = todasLasSubTareas.filter((t: any) => getSemaforoCategory(t) === "ROJO").length
  const countAmarillo = todasLasSubTareas.filter((t: any) => getSemaforoCategory(t) === "AMARILLO").length
  const countVerde = todasLasSubTareas.filter((t: any) => getSemaforoCategory(t) === "VERDE").length

  // Filtrado de Cronogramas
  const filteredCronogramas = todosLosCronogramas.filter((crono: any) => {
    const tareas = crono.tareas || []
    const matchSearch = searchQuery.trim() === "" ||
      crono.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      crono.procedimientoNombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      crono.procedimientoCodigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tareas.some((t: any) => t.nombre.toLowerCase().includes(searchQuery.toLowerCase()))

    if (!matchSearch) return false

    if (filterSemaf === "TODAS") return true

    return tareas.some((t: any) => getSemaforoCategory(t) === filterSemaf)
  })

  const handleOpenEvidenciaModal = (tareaId: number, tareaNombre: string) => {
    setSelectedTareaId(tareaId)
    setSelectedTareaNombre(tareaNombre)
    setEvidenciaModalOpen(true)
  }

  const handleClearFilters = () => {
    setSearchQuery("")
    setFechaInicio("")
    setFechaFin("")
    setFilterSemaf("TODAS")
  }

  const hasActiveFilters = Boolean(searchQuery || fechaInicio || fechaFin || filterSemaf !== "TODAS")

  const handleCreateCronoSubmit = async (formData: CronogramaFormData) => {
    if (!selectedProcId) {
      toast.error("Por favor selecciona un procedimiento primero.")
      return
    }

    try {
      await addCronograma({
        procedimientoId: selectedProcId,
        data: {
          titulo: formData.titulo,
          descripcion: formData.descripcion,
          tareas: formData.tareas,
        },
      }).unwrap()

      toast.success("Cronograma de trabajo registrado exitosamente")
      setCreateCronoModalOpen(false)
      setSelectedProcId(undefined)
      refetch()
    } catch (error: any) {
      console.error("Error al crear cronograma:", error)
      throw error
    }
  }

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
                  <BreadcrumbPage>Cronogramas de Trabajo</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <Button
            disabled={!tienePermiso('cronogramas.crear')||!tienePermiso('tareas.crear')} onClick={() => setCreateCronoModalOpen(true)}
            className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold shadow-xs"
          >
            <Plus className="h-4 w-4" />
            Nuevo Cronograma
          </Button>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-6 w-full">
          <div className="flex gap-3 items-center"><Button variant="outline" disabled={page<=1||isFetching} onClick={()=>setPage(p=>p-1)}>Anterior</Button><span>Procedimientos: página {page} de {(rawProcedimientos as any)?.totalPages||1}. Los cronogramas, búsqueda y conteos corresponden a esta página.</span><Button variant="outline" disabled={page>=((rawProcedimientos as any)?.totalPages||1)||isFetching} onClick={()=>setPage(p=>p+1)}>Siguiente</Button></div>
          {isError&&<p role="alert">No se pudieron consultar los cronogramas. <button className="underline" onClick={()=>void refetch()}>Reintentar</button></p>}
          {/* BANNER INFORMATIVO / HEADER DE SECCIÓN */}
          <div className="bg-card border rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className="bg-red-700 text-white font-bold text-xs px-2.5 py-0.5">
                  Planificación & Seguimiento
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Unidad: <strong>{activeUnidad?.nombre || "Gestión de Calidad"}</strong>
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Cronogramas de Trabajo del Procedimiento
              </h1>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Monitoree el cumplimiento de las sub-tareas programadas, filtro por rango de fechas desde el backend y semáforo de alertas.
              </p>
            </div>
          </div>

          {/* TARJETAS DE RESUMEN KPI - SEMÁFORO DE LA PÁGINA */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card
              className={cn(
                "cursor-pointer transition-all border-emerald-600/30 bg-emerald-50/20 hover:border-emerald-600",
                filterSemaf === "VERDE" && "ring-2 ring-emerald-600"
              )}
              onClick={() => setFilterSemaf(filterSemaf === "VERDE" ? "TODAS" : "VERDE")}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase">
                    Al Día / Completadas (Verde)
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
              onClick={() => setFilterSemaf(filterSemaf === "AMARILLO" ? "TODAS" : "AMARILLO")}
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
              onClick={() => setFilterSemaf(filterSemaf === "ROJO" ? "TODAS" : "ROJO")}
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

          {/* BARRA DE BÚSQUEDA Y FILTROS POR RANGO DE FECHAS */}
          <Card className="border shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* BUSCADOR */}
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por título de cronograma, procedimiento o tarea..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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

                {/* FILTROS DE FECHA DESDE / HASTA CON DATEPICKER */}
                <div className="flex flex-wrap md:flex-nowrap items-center gap-2">
                  <div className="w-full sm:w-40">
                    <DatePicker
                      value={fechaInicio}
                      onChange={(val) => setFechaInicio(val)}
                      placeholder="Fecha Desde"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline">-</span>
                  <div className="w-full sm:w-40">
                    <DatePicker
                      value={fechaFin}
                      onChange={(val) => setFechaFin(val)}
                      placeholder="Fecha Hasta"
                    />
                  </div>

                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearFilters}
                      className="h-9 text-xs px-2 text-red-700 hover:bg-red-50 hover:text-red-800 gap-1 shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                      Limpiar
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap border-t pt-3">
                <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Filter className="h-3.5 w-3.5" /> Semáforo:
                </span>
                <Button
                  size="sm"
                  variant={filterSemaf === "TODAS" ? "default" : "outline"}
                  onClick={() => setFilterSemaf("TODAS")}
                  className="h-8 text-xs font-semibold"
                >
                  Todas ({todasLasSubTareas.length})
                </Button>
                <Button
                  size="sm"
                  variant={filterSemaf === "VERDE" ? "default" : "outline"}
                  onClick={() => setFilterSemaf("VERDE")}
                  className={cn("h-8 text-xs font-semibold", filterSemaf === "VERDE" && "bg-emerald-700 text-white")}
                >
                  Al Día ({countVerde})
                </Button>
                <Button
                  size="sm"
                  variant={filterSemaf === "AMARILLO" ? "default" : "outline"}
                  onClick={() => setFilterSemaf("AMARILLO")}
                  className={cn("h-8 text-xs font-semibold", filterSemaf === "AMARILLO" && "bg-amber-600 text-white")}
                >
                  Por vencer ({countAmarillo})
                </Button>
                <Button
                  size="sm"
                  variant={filterSemaf === "ROJO" ? "default" : "outline"}
                  onClick={() => setFilterSemaf("ROJO")}
                  className={cn("h-8 text-xs font-semibold", filterSemaf === "ROJO" && "bg-red-700 text-white")}
                >
                  Vencidas ({countRojo})
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* LISTADO DE CRONOGRAMAS AGRUPADOS POR PROCEDIMIENTO */}
          <Card className="border shadow-xs">
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Layers className="h-5 w-5 text-red-700" />
                Cronogramas Registrados ({filteredCronogramas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {isLoading ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  Cargando cronogramas de trabajo...
                </div>
              ) : filteredCronogramas.length === 0 ? (
                <div className="p-12 text-center text-xs text-muted-foreground border-2 border-dashed rounded-xl">
                  <Calendar className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="font-semibold text-foreground text-sm">No se encontraron cronogramas</p>
                  <p className="mt-1">
                    {hasActiveFilters
                      ? "Prueba cambiando los criterios de búsqueda, rango de fechas o limpia los filtros."
                      : "Crea tu primer cronograma asignado a un procedimiento."}
                  </p>
                </div>
              ) : (
                filteredCronogramas.map((crono: any, cIdx: number) => {
                  const key = `${crono.procedimientoId}-${crono.id || cIdx}`
                  const isExpanded = expandedCronos[key] ?? true
                  const tareas = crono.tareas || []

                  return (
                    <div key={cIdx} className="border rounded-xl bg-card overflow-hidden shadow-xs">
                      {/* Cabecera del Cronograma */}
                      <div className="p-4 bg-muted/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b">
                        <div className="flex items-center gap-3">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => toggleExpand(key)}
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>

                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge className="font-mono bg-red-700 text-white font-bold text-[11px]">
                                {crono.procedimientoCodigo}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                Procedimiento: <strong className="text-foreground">{crono.procedimientoNombre}</strong>
                              </span>
                              <Badge variant="outline" className="text-[10px]">
                                {crono.areaNombre}
                              </Badge>
                            </div>
                            <h3 className="font-bold text-base text-foreground mt-0.5">{crono.titulo}</h3>
                            {crono.descripcion && (
                              <p className="text-xs text-muted-foreground line-clamp-1">{crono.descripcion}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <Badge variant="secondary" className="text-xs font-bold">
                            {tareas.length} sub-tarea(s)
                          </Badge>
                          <CronogramaDesactivarButton id={crono.id}/>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/inicio/procesos/detalle/${crono.procedimientoId}`)}
                            className="h-8 text-xs font-semibold gap-1 text-red-700 hover:text-red-800 hover:bg-red-50"
                          >
                            Ver Procedimiento
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Tabla de Sub-tareas del Cronograma */}
                      {isExpanded && (
                        <div>
                          {tareas.length === 0 ? (
                            <div className="p-6 text-center text-xs text-muted-foreground italic">
                              Este cronograma no contiene tareas programadas.
                            </div>
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow className="bg-muted/20">
                                  <TableHead className="w-12 text-center">#</TableHead>
                                  <TableHead>Sub-tarea Programada</TableHead>
                                  <TableHead>Fecha Límite</TableHead>
                                  <TableHead>Semáforo / Alertas</TableHead>
                                  <TableHead>Evidencia / Prueba</TableHead>
                                  <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {tareas.map((tarea: any, tIdx: number) => {
                                  const evidencias = tarea.pathEvidencias || []
                                  const isCompletada = tarea.estado === "COMPLETADO" || evidencias.length > 0

                                  return (
                                    <TableRow key={tIdx} className="hover:bg-muted/30 transition-colors">
                                      <TableCell className="text-center font-bold text-xs text-muted-foreground">
                                        {tIdx + 1}
                                      </TableCell>
                                      <TableCell>
                                        <p className="font-bold text-xs text-foreground">{tarea.nombre}</p>
                                        {tarea.descripcion && (
                                          <p className="text-[11px] text-muted-foreground max-w-md line-clamp-1">
                                            {tarea.descripcion}
                                          </p>
                                        )}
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
                                        <TareaAcciones tarea={tarea}/><Button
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
                                      </TableCell>
                                    </TableRow>
                                  )
                                })}
                              </TableBody>
                            </Table>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </CardContent>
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

      {/* MODAL CREAR CRONOGRAMA DIRECTO */}
      <Dialog open={isCreateCronoModalOpen} onOpenChange={setCreateCronoModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Cronograma de Trabajo</DialogTitle>
            <DialogDescription>
              Selecciona el procedimiento al que pertenecerá este cronograma y define su plan de sub-tareas.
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
                <CronogramaFormModal
                  open={isCreateCronoModalOpen}
                  onOpenChange={() => { }}
                  onSave={handleCreateCronoSubmit}
                />
              </div>
            ) : (
              <div className="p-6 border-2 border-dashed rounded-xl text-center text-xs text-muted-foreground">
                Por favor selecciona un procedimiento arriba para habilitar la creación de tareas del cronograma.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  )
}
