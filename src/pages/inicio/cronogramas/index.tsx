import { useState, useEffect } from "react"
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
  ExternalLink
} from "lucide-react"
import { Input } from "@/components/ui/input"
import toast from "react-hot-toast"

export function CronogramasPage() {
  const navigate = useNavigate()
  const { data: procedimientos = [], isLoading, refetch } = useGetProcesosQuery()
  const [addCronograma] = useAddCronogramaProcedimientoMutation()

  const [searchQuery, setSearchQuery] = useState("")
  const [filterSemaf, setFilterSemaf] = useState<"TODAS" | "ROJO" | "AMARILLO" | "VERDE">("TODAS")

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
  const todosLosCronogramas = procedimientosDeUnidad.flatMap((proc) => {
    const cronos = (proc as any).cronogramas || []
    return cronos.map((crono: any) => ({
      ...crono,
      procedimientoId: proc.id,
      procedimientoCodigo: proc.codigo,
      procedimientoNombre: proc.nombre,
      areaNombre: proc.area?.nombre || "Sin área",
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

  // Calcular métricas globales
  const todasLasSubTareas = todosLosCronogramas.flatMap((c) => c.tareas || [])
  const countRojo = todasLasSubTareas.filter((t) => getSemaforoCategory(t) === "ROJO").length
  const countAmarillo = todasLasSubTareas.filter((t) => getSemaforoCategory(t) === "AMARILLO").length
  const countVerde = todasLasSubTareas.filter((t) => getSemaforoCategory(t) === "VERDE").length

  // Filtrado de Cronogramas
  const filteredCronogramas = todosLosCronogramas.filter((crono) => {
    const tareas = crono.tareas || []
    const matchSearch = searchQuery.trim() === "" ||
      crono.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      crono.procedimientoNombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      crono.procedimientoCodigo.toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchSearch) return false

    if (filterSemaf !== "TODAS") {
      const hasTareaWithSemaf = tareas.some((t: any) => getSemaforoCategory(t) === filterSemaf)
      return hasTareaWithSemaf
    }

    return true
  })

  const handleOpenEvidenciaModal = (tareaId: number, tareaNombre: string) => {
    setSelectedTareaId(tareaId)
    setSelectedTareaNombre(tareaNombre)
    setEvidenciaModalOpen(true)
  }

  const handleCreateCronoSubmit = async (cronoData: CronogramaFormData) => {
    if (!selectedProcId) {
      toast.error("Por favor selecciona un procedimiento (*)")
      return
    }

    try {
      await addCronograma({
        procedimientoId: selectedProcId,
        data: cronoData,
      }).unwrap()

      toast.success("¡Cronograma de Trabajo creado y asignado al procedimiento exitosamente!")
      setCreateCronoModalOpen(false)
      setSelectedProcId(undefined)
      setSelectedAreaId(undefined)
      refetch()
    } catch (error: any) {
      console.error(error)
      toast.error("Error al crear el cronograma")
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 bg-background">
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
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-8 w-full">
          {/* HEADER PRINCIPAL */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-red-100 text-red-700 rounded-xl">
                  <Calendar className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">Cronogramas de Trabajo</h2>
                    {activeUnidad && (
                      <Badge variant="outline" className="font-mono text-xs border-red-300 text-red-700 bg-red-50">
                        {activeUnidad.nombre}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Gestión y seguimiento por planes de mantenimiento con sub-tareas y alertas de vencimiento por semáforo.
                  </p>
                </div>
              </div>
            </div>

            <Button onClick={() => setCreateCronoModalOpen(true)} className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold">
              <Plus className="h-4 w-4" />
              Crear Cronograma
            </Button>
          </div>

          {/* TARJETAS DE MÉTRICAS Y SEMÁFORO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-slate-200 bg-muted/20">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Total Sub-tareas</p>
                  <p className="text-3xl font-extrabold text-foreground mt-1">{todasLasSubTareas.length}</p>
                </div>
                <div className="p-3 bg-muted rounded-xl text-muted-foreground">
                  <Calendar className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-red-500/30 bg-red-50/30">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">● Vencidas</p>
                  <p className="text-3xl font-extrabold text-red-700 mt-1">{countRojo}</p>
                </div>
                <div className="p-3 bg-red-100 text-red-700 rounded-xl">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-500/30 bg-amber-50/30">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">● Por Vencer (≤3d)</p>
                  <p className="text-3xl font-extrabold text-amber-700 mt-1">{countAmarillo}</p>
                </div>
                <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-500/30 bg-emerald-50/30">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">● Cumplidas / En Tiempo</p>
                  <p className="text-3xl font-extrabold text-emerald-700 mt-1">{countVerde}</p>
                </div>
                <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* FILTROS Y BÚSQUEDA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border rounded-xl bg-card shadow-2xs">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por título de cronograma o procedimiento..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" /> Semáforo:
              </span>
              <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
                <Button
                  size="sm"
                  variant={filterSemaf === "TODAS" ? "default" : "ghost"}
                  onClick={() => setFilterSemaf("TODAS")}
                  className={cn("h-7 text-xs px-2.5", filterSemaf === "TODAS" && "bg-red-700 hover:bg-red-800 text-white")}
                >
                  Todas
                </Button>
                <Button
                  size="sm"
                  variant={filterSemaf === "ROJO" ? "default" : "ghost"}
                  onClick={() => setFilterSemaf("ROJO")}
                  className={cn("h-7 text-xs px-2.5 text-red-700 hover:bg-red-100", filterSemaf === "ROJO" && "bg-red-600 text-white hover:bg-red-700")}
                >
                  Rojo
                </Button>
                <Button
                  size="sm"
                  variant={filterSemaf === "AMARILLO" ? "default" : "ghost"}
                  onClick={() => setFilterSemaf("AMARILLO")}
                  className={cn("h-7 text-xs px-2.5 text-amber-700 hover:bg-amber-100", filterSemaf === "AMARILLO" && "bg-amber-500 text-white hover:bg-amber-600")}
                >
                  Amarillo
                </Button>
                <Button
                  size="sm"
                  variant={filterSemaf === "VERDE" ? "default" : "ghost"}
                  onClick={() => setFilterSemaf("VERDE")}
                  className={cn("h-7 text-xs px-2.5 text-emerald-700 hover:bg-emerald-100", filterSemaf === "VERDE" && "bg-emerald-600 text-white hover:bg-emerald-700")}
                >
                  Verde
                </Button>
              </div>
            </div>
          </div>

          {/* LISTA DE PLANES DE CRONOGRAMAS */}
          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Layers className="h-5 w-5 text-red-700" />
                Planes de Cronogramas Registrados ({filteredCronogramas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {filteredCronogramas.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  No hay cronogramas de trabajo registrados para esta unidad de gestión.
                </div>
              ) : (
                filteredCronogramas.map((crono: any, idx: number) => {
                  const key = `${crono.procedimientoId}-${crono.id || idx}`
                  const isExpanded = !!expandedCronos[key]
                  const tareas = crono.tareas || []

                  return (
                    <div key={key} className="border rounded-xl bg-card overflow-hidden shadow-2xs">
                      {/* CABECERA DEL PLAN DE CRONOGRAMA */}
                      <div
                        className="p-4 bg-muted/40 hover:bg-muted/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer border-b"
                        onClick={() => toggleExpand(key)}
                      >
                        <div className="flex items-center gap-3">
                          <Button variant="ghost" size="icon-xs" className="h-6 w-6 p-0 shrink-0">
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </Button>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-sm text-foreground">{crono.titulo}</h3>
                              <Badge variant="outline" className="font-mono text-[10px] bg-red-50 text-red-700 border-red-200">
                                {crono.procedimientoCodigo}
                              </Badge>
                              <Badge variant="secondary" className="text-[10px]">
                                {crono.areaNombre}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Procedimiento: <span className="font-medium text-foreground">{crono.procedimientoNombre}</span>
                              {crono.descripcion ? ` • ${crono.descripcion}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                          <Badge variant="outline" className="font-semibold text-xs border-slate-300">
                            {tareas.length} sub-tarea(s)
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/inicio/procesos/detalle/${crono.procedimientoId}`)
                            }}
                            className="text-xs font-semibold text-red-700 hover:bg-red-50 gap-1 h-7"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Ver Procedimiento
                          </Button>
                        </div>
                      </div>

                      {/* ACORDEÓN DESPLEGABLE CON TABLA DE SUB-TAREAS */}
                      {isExpanded && (
                        <div className="p-0">
                          {tareas.length === 0 ? (
                            <div className="p-4 text-center text-xs text-muted-foreground italic">
                              Sin sub-tareas registradas en este plan.
                            </div>
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow className="bg-muted/10 text-xs">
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
                                                  onClick={() => window.open(evUrl, "_blank")}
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
                                        <Button
                                          size="sm"
                                          variant={isCompletada ? "outline" : "default"}
                                          onClick={() => handleOpenEvidenciaModal(tarea.id, tarea.nombre)}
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
