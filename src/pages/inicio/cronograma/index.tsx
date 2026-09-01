import { useState } from "react"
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
  useAddCronogramaProcedimientoMutation,
  useAddTareaProcedimientoMutation
} from "@/modules/proceso/api/procesoApi"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import { TareaEvidenciaModal } from "@/components/tarea-evidencia-modal"
import { ProcedimientoCombobox } from "@/components/procedimiento-combobox"
import { TareaFormModal, type TareaFormData } from "@/components/tarea-form-modal"
import { CronogramaFormModal, type CronogramaFormData } from "@/components/cronograma-form-modal"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UploadCloud,
  FileText,
  Building2,
  UserCheck,
  Search,
  Filter,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Layers,
  Plus
} from "lucide-react"
import { Input } from "@/components/ui/input"
import type { TareaProcedimiento } from "@/modules/procedimiento/types"
import toast from "react-hot-toast"

export function CronogramaPage() {
  const { data: procedimientos = [], isLoading, refetch } = useGetProcesosQuery()
  const [addCronograma] = useAddCronogramaProcedimientoMutation()
  const [addTarea] = useAddTareaProcedimientoMutation()

  const [searchQuery, setSearchQuery] = useState("")
  const [filterSemaf, setFilterSemaf] = useState<"TODAS" | "ROJO" | "AMARILLO" | "VERDE">("TODAS")

  // Estado para expandir/colapsar cronogramas
  const [expandedCronos, setExpandedCronos] = useState<Record<string, boolean>>({})

  // Modal para evidencia
  const [evidenciaModalOpen, setEvidenciaModalOpen] = useState(false)
  const [selectedTareaId, setSelectedTareaId] = useState<number | null>(null)
  const [selectedTareaNombre, setSelectedTareaNombre] = useState("")

  // Modales de creación directa
  const [createCronoModalOpen, setCreateCronoModalOpen] = useState(false)
  const [createTareaModalOpen, setCreateTareaModalOpen] = useState(false)
  const [selectedProcId, setSelectedProcId] = useState<number | undefined>()

  // Obtener la Unidad de Gestión activa
  const activeUnidad = (() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  const toggleCrono = (cronoKey: string) => {
    setExpandedCronos((prev) => ({
      ...prev,
      [cronoKey]: prev[cronoKey] === undefined ? false : !prev[cronoKey],
    }))
  }

  // 1. Extraer Tareas Específicas
  const tareasEspecificas = procedimientos.flatMap((proc) => {
    const procTareas: TareaProcedimiento[] = proc.tareas || []
    return procTareas.map((t) => ({
      ...t,
      procedimientoId: proc.id,
      procedimientoCodigo: proc.codigo,
      procedimientoNombre: proc.nombre,
      areaNombre: proc.area?.nombre || "General",
    }))
  })

  // 2. Extraer Cronogramas de Trabajo con sus Sub-Tareas
  const cronogramasGroup = procedimientos.flatMap((proc) => {
    const procCronos = (proc as any).cronogramas || []
    return procCronos.map((c: any) => ({
      ...c,
      procedimientoId: proc.id,
      procedimientoCodigo: proc.codigo,
      procedimientoNombre: proc.nombre,
      areaNombre: proc.area?.nombre || "General",
      tareas: (c.tareas || []).map((t: any) => ({
        ...t,
        procedimientoCodigo: proc.codigo,
        procedimientoNombre: proc.nombre,
      })),
    }))
  })

  // Helper para determinar color del Semáforo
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

  // Aplanar todas las tareas para contadores de semáforo
  const todasLasTareas = [
    ...tareasEspecificas,
    ...cronogramasGroup.flatMap((c) => c.tareas || []),
  ]

  const countRojo = todasLasTareas.filter((t) => getSemaforoCategory(t) === "ROJO").length
  const countAmarillo = todasLasTareas.filter((t) => getSemaforoCategory(t) === "AMARILLO").length
  const countVerde = todasLasTareas.filter((t) => getSemaforoCategory(t) === "VERDE").length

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

  // Filtrado de Cronogramas
  const filteredCronogramas = cronogramasGroup.filter((crono) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      const matchTitle = crono.titulo.toLowerCase().includes(q)
      const matchProc = crono.procedimientoNombre.toLowerCase().includes(q)
      const matchCode = crono.procedimientoCodigo.toLowerCase().includes(q)
      const matchSub = (crono.tareas || []).some((st: any) => st.nombre.toLowerCase().includes(q))
      return matchTitle || matchProc || matchCode || matchSub
    }
    return true
  })

  const handleOpenEvidenciaModal = (tareaId: number, tareaNombre: string) => {
    setSelectedTareaId(tareaId)
    setSelectedTareaNombre(tareaNombre)
    setEvidenciaModalOpen(true)
  }

  // Handlers de creación directa
  const handleDirectCreateCronograma = async (cronoData: CronogramaFormData) => {
    if (!selectedProcId) {
      toast.error("Por favor selecciona un procedimiento (*)")
      return
    }

    try {
      await addCronograma({
        procedimientoId: selectedProcId,
        data: cronoData,
      }).unwrap()

      toast.success("¡Cronograma creado y asignado al procedimiento exitosamente!")
      setCreateCronoModalOpen(false)
      setSelectedProcId(undefined)
      refetch()
    } catch (error: any) {
      console.error(error)
      toast.error("Error al crear el cronograma")
    }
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

      toast.success("¡Tarea específica creada y asignada exitosamente!")
      setCreateTareaModalOpen(false)
      setSelectedProcId(undefined)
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
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>Cronogramas y Tareas</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight">Cronogramas de Trabajo y Tareas Específicas</h2>
                {activeUnidad && (
                  <Badge variant="outline" className="font-mono bg-red-50 text-red-700 border-red-200">
                    <Building2 className="h-3 w-3 mr-1" />
                    {activeUnidad.nombre}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Monitoreo organizado por planes de cronograma y órdenes individuales de trabajo.
              </p>
            </div>

            {/* BOTONES DE CREACIÓN DIRECTA */}
            <div className="flex items-center gap-2">
              <Button
                onClick={() => { setSelectedProcId(undefined); setCreateTareaModalOpen(true); }}
                variant="outline"
                className="gap-1.5 font-semibold text-xs h-9"
              >
                <Plus className="h-4 w-4" />
                Agregar Tarea Específica
              </Button>

              <Button
                onClick={() => { setSelectedProcId(undefined); setCreateCronoModalOpen(true); }}
                className="gap-1.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs h-9 shadow-xs"
              >
                <Plus className="h-4 w-4" />
                Crear Cronograma
              </Button>
            </div>
          </div>

          {/* MÉTRICAS Y SEMÁFORO DE CUMPLIMIENTO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card
              onClick={() => setFilterSemaf("TODAS")}
              className={`cursor-pointer transition-all border ${filterSemaf === "TODAS" ? "ring-2 ring-slate-400 bg-accent/30" : "hover:bg-accent/20"
                }`}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase">Total de Tareas</p>
                  <p className="text-2xl font-extrabold text-foreground mt-1">{todasLasTareas.length}</p>
                </div>
                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                  <Calendar className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => setFilterSemaf("ROJO")}
              className={`cursor-pointer transition-all border ${filterSemaf === "ROJO" ? "ring-2 ring-red-600 bg-red-50/40 dark:bg-red-950/20" : "hover:bg-red-50/20"
                }`}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase">🔴 Vencidas</p>
                  <p className="text-2xl font-extrabold text-red-600 dark:text-red-400 mt-1">{countRojo}</p>
                </div>
                <div className="p-3 bg-red-100 dark:bg-red-950 text-red-600 rounded-xl">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => setFilterSemaf("AMARILLO")}
              className={`cursor-pointer transition-all border ${filterSemaf === "AMARILLO" ? "ring-2 ring-amber-500 bg-amber-50/40 dark:bg-amber-950/20" : "hover:bg-amber-50/20"
                }`}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase">🟡 Por Vencer (≤3d)</p>
                  <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{countAmarillo}</p>
                </div>
                <div className="p-3 bg-amber-100 dark:bg-amber-950 text-amber-600 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => setFilterSemaf("VERDE")}
              className={`cursor-pointer transition-all border ${filterSemaf === "VERDE" ? "ring-2 ring-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20" : "hover:bg-emerald-50/20"
                }`}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase">🟢 Cumplidas / En Tiempo</p>
                  <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{countVerde}</p>
                </div>
                <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* BUSQUEDA GLOBAL */}
          <div className="flex items-center justify-between gap-4 bg-card p-4 border rounded-xl shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por cronograma, tarea o procedimiento..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-semibold uppercase">Semáforo:</span>
              {(["TODAS", "ROJO", "AMARILLO", "VERDE"] as const).map((cat) => (
                <Button
                  key={cat}
                  variant={filterSemaf === cat ? "default" : "outline"}
                  size="xs"
                  onClick={() => setFilterSemaf(cat)}
                  className={
                    filterSemaf === cat && cat === "ROJO"
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : filterSemaf === cat && cat === "AMARILLO"
                        ? "bg-amber-500 hover:bg-amber-600 text-white"
                        : filterSemaf === cat && cat === "VERDE"
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : ""
                  }
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {/* VISTA 1: CRONOGRAMAS DE TRABAJO (DESPLEGABLES) */}
          <Card className="border-red-600/30 shadow-xs">
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-5 w-5 text-red-600" />
                Cronogramas de Trabajo Programados ({filteredCronogramas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {isLoading ? (
                <div className="py-8 text-center text-muted-foreground text-sm">Cargando cronogramas...</div>
              ) : filteredCronogramas.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-sm">
                  No hay cronogramas de trabajo registrados para mostrar.
                </div>
              ) : (
                filteredCronogramas.map((crono, cIdx) => {
                  const key = `crono-${crono.id || cIdx}`
                  const isExpanded = expandedCronos[key] !== false // desplegado por defecto
                  const subTareas = (crono.tareas || []).filter((st: any) => {
                    if (filterSemaf === "TODAS") return true
                    return getSemaforoCategory(st) === filterSemaf
                  })

                  return (
                    <div key={key} className="border rounded-xl bg-card overflow-hidden transition-all shadow-xs">
                      {/* Cabecera del Cronograma */}
                      <div
                        onClick={() => toggleCrono(key)}
                        className="p-4 bg-muted/40 hover:bg-muted/70 cursor-pointer flex items-center justify-between gap-4 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Button variant="ghost" size="icon-xs" className="h-6 w-6 p-0 text-muted-foreground">
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </Button>
                          <div>
                            <div className="flex items-center gap-2">
                              <Badge className="font-mono text-[10px] bg-red-700 text-white border-0">
                                {crono.procedimientoCodigo}
                              </Badge>
                              <h3 className="font-bold text-sm text-foreground">{crono.titulo}</h3>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Procedimiento: <strong>{crono.procedimientoNombre}</strong> • {crono.tareas?.length || 0} tarea(s) programada(s)
                            </p>
                          </div>
                        </div>

                        <Badge variant="outline" className="font-semibold text-xs border-red-300 text-red-700 bg-red-50">
                          {subTareas.length} sub-tarea(s)
                        </Badge>
                      </div>

                      {/* Sub-tareas desplegadas */}
                      {isExpanded && (
                        <div className="border-t p-0">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/20">
                                <TableHead>Sub-tarea Programada</TableHead>
                                <TableHead>Fecha Límite</TableHead>
                                <TableHead>Semáforo</TableHead>
                                <TableHead>Responsable</TableHead>
                                <TableHead>Evidencia / Prueba</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {subTareas.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={6} className="h-12 text-center text-muted-foreground text-xs">
                                    No hay sub-tareas que coincidan con el filtro seleccionado.
                                  </TableCell>
                                </TableRow>
                              ) : (
                                subTareas.map((st: any) => {
                                  const hasEvidencia = st.pathEvidencias && st.pathEvidencias.length > 0
                                  return (
                                    <TableRow key={st.id}>
                                      <TableCell className="font-semibold text-xs text-foreground">{st.nombre}</TableCell>
                                      <TableCell className="text-xs font-medium">
                                        {st.fechaLimite
                                          ? new Date(st.fechaLimite).toLocaleDateString("es-PE", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                          })
                                          : "Sin fecha"}
                                      </TableCell>
                                      <TableCell>
                                        <TareaSemaforoBadge
                                          estado={st.estado}
                                          fechaLimite={st.fechaLimite}
                                          pathEvidencias={st.pathEvidencias}
                                        />
                                      </TableCell>
                                      <TableCell className="text-xs text-muted-foreground">
                                        {st.responsable?.nombres ? (
                                          <div className="flex items-center gap-1 font-medium text-foreground">
                                            <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                                            {st.responsable.nombres} {st.responsable.apellidoPaterno || ""}
                                          </div>
                                        ) : (
                                          <span className="italic">—</span>
                                        )}
                                      </TableCell>
                                      <TableCell>
                                        {hasEvidencia ? (
                                          <div className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                                            <FileText className="h-3.5 w-3.5" />
                                            <span>{st.pathEvidencias!.length} prueba(s)</span>
                                          </div>
                                        ) : (
                                          <span className="text-xs text-muted-foreground italic">Sin documento</span>
                                        )}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        {!hasEvidencia && st.estado !== "COMPLETADO" ? (
                                          <Button
                                            size="xs"
                                            onClick={() => handleOpenEvidenciaModal(st.id, st.nombre)}
                                            className="gap-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-xs"
                                          >
                                            <UploadCloud className="h-3.5 w-3.5" />
                                            Subir Prueba
                                          </Button>
                                        ) : (
                                          <Badge variant="outline" className="border-emerald-600 text-emerald-700 text-[10px]">
                                            ✔ Cumplido
                                          </Badge>
                                        )}
                                      </TableCell>
                                    </TableRow>
                                  )
                                })
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>

          {/* VISTA 2: TAREAS ESPECÍFICAS / ÓRDENES DIRECTAS */}
          <Card className="border shadow-xs">
            <CardHeader className="pb-3 border-b bg-muted/10">
              <CardTitle className="text-base flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-slate-700" />
                Tareas Específicas y Órdenes Directas ({filteredTareasEspecificas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="py-8 text-center text-muted-foreground text-sm">Cargando tareas específicas...</div>
              ) : filteredTareasEspecificas.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-sm">
                  No hay tareas específicas independientes registradas.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[140px]">Procedimiento</TableHead>
                      <TableHead>Tarea / Orden Directa</TableHead>
                      <TableHead>Semáforo / Estado</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Evidencia / Prueba</TableHead>
                      <TableHead className="text-right">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTareasEspecificas.map((tarea) => {
                      const hasEvidencia = tarea.pathEvidencias && tarea.pathEvidencias.length > 0

                      return (
                        <TableRow key={tarea.id}>
                          <TableCell>
                            <div>
                              <Badge className="font-mono text-[10px] bg-red-700 text-white border-0">
                                {tarea.procedimientoCodigo}
                              </Badge>
                              <p className="text-xs font-semibold text-foreground truncate max-w-[140px] mt-0.5" title={tarea.procedimientoNombre}>
                                {tarea.procedimientoNombre}
                              </p>
                            </div>
                          </TableCell>

                          <TableCell>
                            <div>
                              <p className="font-bold text-sm text-foreground">{tarea.nombre}</p>
                              {tarea.descripcion && (
                                <p className="text-xs text-muted-foreground line-clamp-1">{tarea.descripcion}</p>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            <TareaSemaforoBadge
                              estado={tarea.estado}
                              fechaLimite={tarea.fechaLimite}
                              pathEvidencias={tarea.pathEvidencias}
                            />
                          </TableCell>

                          <TableCell className="text-xs text-muted-foreground">
                            {tarea.responsable?.nombres ? (
                              <div className="flex items-center gap-1 font-medium text-foreground">
                                <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                                {tarea.responsable.nombres} {tarea.responsable.apellidoPaterno || ""}
                              </div>
                            ) : (
                              <span className="italic">—</span>
                            )}
                          </TableCell>

                          <TableCell>
                            {hasEvidencia ? (
                              <div className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                                <FileText className="h-3.5 w-3.5" />
                                <span>{tarea.pathEvidencias!.length} prueba(s)</span>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Sin documento</span>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            {!hasEvidencia && tarea.estado !== "COMPLETADO" ? (
                              <Button
                                size="xs"
                                onClick={() => handleOpenEvidenciaModal(tarea.id, tarea.nombre)}
                                className="gap-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-xs"
                              >
                                <UploadCloud className="h-3.5 w-3.5" />
                                Subir Prueba
                              </Button>
                            ) : (
                              <Badge variant="outline" className="border-emerald-600 text-emerald-700 text-[10px]">
                                ✔ Cumplido
                              </Badge>
                            )}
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

        {/* MODAL PARA SUBIR EVIDENCIA */}
        <TareaEvidenciaModal
          open={evidenciaModalOpen}
          onOpenChange={setEvidenciaModalOpen}
          tareaId={selectedTareaId}
          tareaNombre={selectedTareaNombre}
          onEvidenciaUploaded={() => refetch()}
        />

        {/* DIALOG DE SELECCIÓN DE PROCEDIMIENTO PARA CREAR CRONOGRAMA */}
        <Dialog open={createCronoModalOpen} onOpenChange={setCreateCronoModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                <Calendar className="h-5 w-5 text-red-600" />
                Selecciona el Procedimiento Destino
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Elige el procedimiento o proceso al cual pertenece este Cronograma de Trabajo.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">
                  Procedimiento <span className="text-destructive">*</span>
                </FieldLabel>
                <ProcedimientoCombobox value={selectedProcId} onChange={setSelectedProcId} />
              </Field>

              {selectedProcId && (
                <div className="p-3 border rounded-lg bg-red-50/50 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-300 font-medium">
                  ✔ Procedimiento seleccionado. Continúa para ingresar las tareas del cronograma.
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateCronoModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                disabled={!selectedProcId}
                onClick={() => {
                  setCreateCronoModalOpen(false)
                  // Abre el modal de CronogramaFormModal enviando el callback
                }}
                className="bg-red-700 hover:bg-red-800 text-white font-semibold"
              >
                Siguiente: Armar Cronograma
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL DE CRONOGRAMA DIRECTO */}
        <CronogramaFormModal
          open={createCronoModalOpen && !!selectedProcId}
          onOpenChange={setCreateCronoModalOpen}
          onSave={handleDirectCreateCronograma}
        />

        {/* DIALOG DE SELECCIÓN DE PROCEDIMIENTO PARA CREAR TAREA ESPECÍFICA */}
        <Dialog open={createTareaModalOpen && !selectedProcId} onOpenChange={setCreateTareaModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                <CheckSquare className="h-5 w-5 text-slate-700" />
                Selecciona el Procedimiento Destino
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Elige el procedimiento o proceso al cual asignarás esta Tarea Específica.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">
                  Procedimiento <span className="text-destructive">*</span>
                </FieldLabel>
                <ProcedimientoCombobox value={selectedProcId} onChange={setSelectedProcId} />
              </Field>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateTareaModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                disabled={!selectedProcId}
                onClick={() => {
                  // Mantiene selectedProcId para abrir TareaFormModal
                }}
                className="bg-slate-800 hover:bg-slate-900 text-white font-semibold"
              >
                Siguiente: Ingresar Tarea
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL DE TAREA DIRECTA */}
        <TareaFormModal
          open={createTareaModalOpen && !!selectedProcId}
          onOpenChange={(open) => {
            setCreateTareaModalOpen(open)
            if (!open) setSelectedProcId(undefined)
          }}
          onSave={handleDirectCreateTarea}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}
