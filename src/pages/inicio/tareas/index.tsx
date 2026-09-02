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
  useGetProcesosQuery,
  useAddTareaProcedimientoMutation
} from "@/modules/proceso/api/procesoApi"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import { TareaEvidenciaModal } from "@/components/tarea-evidencia-modal"
import { ProcedimientoCombobox } from "@/components/procedimiento-combobox"
import { AreaCombobox } from "@/components/area-combobox"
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
  ExternalLink
} from "lucide-react"
import { Input } from "@/components/ui/input"
import toast from "react-hot-toast"

export function TareasPage() {
  const navigate = useNavigate()
  const { data: procedimientos = [], isLoading, refetch } = useGetProcesosQuery()
  const [addTarea] = useAddTareaProcedimientoMutation()

  const [searchQuery, setSearchQuery] = useState("")
  const [filterSemaf, setFilterSemaf] = useState<"TODAS" | "ROJO" | "AMARILLO" | "VERDE">("TODAS")

  // Modales
  const [isEvidenciaModalOpen, setEvidenciaModalOpen] = useState(false)
  const [selectedTareaId, setSelectedTareaId] = useState<number | null>(null)
  const [selectedTareaNombre, setSelectedTareaNombre] = useState<string>("")

  // Modal para crear una nueva tarea directa
  const [isCreateTareaModalOpen, setCreateTareaModalOpen] = useState(false)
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

  // Filtrar procedimientos de la Unidad activa
  const procedimientosDeUnidad = procedimientos.filter((p: any) => {
    if (!activeUnidad) return true
    return p.unidadGestion?.id === activeUnidad.id || p.unidadGestionId === activeUnidad.id
  })

  // Extraer únicamente las tareas específicas directas del procedimiento
  const tareasEspecificas = procedimientosDeUnidad.flatMap((proc) => {
    const tareas = proc.tareas || []
    return tareas.map((tarea: any) => ({
      ...tarea,
      procedimientoId: proc.id,
      procedimientoCodigo: proc.codigo,
      procedimientoNombre: proc.nombre,
      areaNombre: proc.area?.nombre || "Sin área",
    }))
  })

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

  const countRojo = tareasEspecificas.filter((t) => getSemaforoCategory(t) === "ROJO").length
  const countAmarillo = tareasEspecificas.filter((t) => getSemaforoCategory(t) === "AMARILLO").length
  const countVerde = tareasEspecificas.filter((t) => getSemaforoCategory(t) === "VERDE").length

  // Filtrado de Tareas Específicas
  const filteredTareasEspecificas = tareasEspecificas.filter((t) => {
    const sem = getSemaforoCategory(t)
    if (filterSemaf !== "TODAS" && sem !== filterSemaf) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      return (
        t.nombre.toLowerCase().includes(q) ||
        t.procedimientoNombre.toLowerCase().includes(q) ||
        t.procedimientoCodigo.toLowerCase().includes(q)
      )
    }
    return true
  })

  const handleOpenEvidenciaModal = (tareaId: number, tareaNombre: string) => {
    setSelectedTareaId(tareaId)
    setSelectedTareaNombre(tareaNombre)
    setEvidenciaModalOpen(true)
  }

  const handleDirectCreateTarea = async (tareaData: TareaFormData) => {
    if (!selectedProcId) {
      toast.error("Por favor selecciona un procedimiento (*)")
      return
    }

    try {
      await addTarea({
        procedimientoId: selectedProcId,
        data: tareaData,
      }).unwrap()

      toast.success("¡Tarea Específica creada y asignada al procedimiento exitosamente!")
      setCreateTareaModalOpen(false)
      setSelectedProcId(undefined)
      setSelectedAreaId(undefined)
      refetch()
    } catch (error: any) {
      console.error(error)
      toast.error("Error al crear la tarea")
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
                  <BreadcrumbPage>Tareas Específicas</BreadcrumbPage>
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
                <div className="p-2.5 bg-slate-100 text-slate-800 rounded-xl">
                  <CheckSquare className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">Tareas Específicas / Órdenes Directas</h2>
                    {activeUnidad && (
                      <Badge variant="outline" className="font-mono text-xs border-red-300 text-red-700 bg-red-50">
                        {activeUnidad.nombre}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Seguimiento individual de órdenes de trabajo con control de semáforo de fechas límite y carga de evidencias.
                  </p>
                </div>
              </div>
            </div>

            <Button onClick={() => setCreateTareaModalOpen(true)} className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold">
              <Plus className="h-4 w-4" />
              Crear Tarea Específica
            </Button>
          </div>

          {/* TARJETAS DE MÉTRICAS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-slate-200 bg-muted/20">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Total Tareas</p>
                  <p className="text-3xl font-extrabold text-foreground mt-1">{tareasEspecificas.length}</p>
                </div>
                <div className="p-3 bg-muted rounded-xl text-muted-foreground">
                  <CheckSquare className="h-6 w-6" />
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
                placeholder="Buscar tarea o procedimiento..."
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

          {/* TABLA PRINCIPAL DE TAREAS ESPECÍFICAS */}
          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-slate-800" />
                Listado de Tareas Específicas ({filteredTareasEspecificas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {filteredTareasEspecificas.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  No hay tareas específicas independientes registradas para esta unidad de gestión.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/10 text-xs">
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>Tarea / Orden Directa</TableHead>
                      <TableHead>Procedimiento Asignado</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Fecha Límite</TableHead>
                      <TableHead>Semáforo / Estado</TableHead>
                      <TableHead>Evidencia / Prueba</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTareasEspecificas.map((tarea: any, tIdx: number) => {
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
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="font-mono text-[10px] bg-red-50 text-red-700 border-red-200">
                                {tarea.procedimientoCodigo}
                              </Badge>
                              <span className="text-xs text-foreground font-medium truncate max-w-[180px]">
                                {tarea.procedimientoNombre}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px]">
                              {tarea.areaNombre}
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
                            <div className="flex items-center justify-end gap-2">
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
                              <Button
                                size="icon-xs"
                                variant="ghost"
                                onClick={() => navigate(`/inicio/procesos/detalle/${tarea.procedimientoId}`)}
                                title="Ir al procedimiento"
                              >
                                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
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
