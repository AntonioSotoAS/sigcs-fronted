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

  // Modal para evidencia
  const [evidenciaModalOpen, setEvidenciaModalOpen] = useState(false)
  const [selectedTareaId, setSelectedTareaId] = useState<number | null>(null)
  const [selectedTareaNombre, setSelectedTareaNombre] = useState("")

  // Modales de creación directa
  const [createCronoModalOpen, setCreateCronoModalOpen] = useState(false)
  const [selectedAreaId, setSelectedAreaId] = useState<number | undefined>()
  const [selectedProcId, setSelectedProcId] = useState<number | undefined>()

  // Obtener usuario actual y rol
  const currentUser = (() => {
    try {
      const raw = localStorage.getItem("usuario")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  const isSuperAdmin =
    currentUser?.rol?.nombre?.toUpperCase() === "SUPERADMIN" ||
    currentUser?.rol?.nombre?.toUpperCase() === "SUPER ADMIN" ||
    currentUser?.rol?.nombre?.toUpperCase() === "SUPER_ADMIN" ||
    currentUser?.rol?.nombre?.toUpperCase() === "ADMINISTRADOR" ||
    currentUser?.rol?.nombre?.toUpperCase() === "ADMIN" ||
    !currentUser?.area?.id

  const userAreaId = currentUser?.area?.id

  // Pre-seleccionar área al abrir modal si no es superadmin
  useEffect(() => {
    if (createCronoModalOpen && !isSuperAdmin && userAreaId) {
      setSelectedAreaId(userAreaId)
    }
  }, [createCronoModalOpen, isSuperAdmin, userAreaId])

  // Obtener la Unidad de Gestión activa
  const activeUnidad = (() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  const getFullFileUrl = (path: string) => {
    if (!path) return ""
    if (path.startsWith("http://") || path.startsWith("https://")) return path
    const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000"
    const cleanPath = path.startsWith("/") ? path : `/${path}`
    return `${baseUrl}${cleanPath}`
  }

  const toggleCrono = (cronoKey: string) => {
    setExpandedCronos((prev) => ({
      ...prev,
      [cronoKey]: prev[cronoKey] === undefined ? false : !prev[cronoKey],
    }))
  }

  // Extraer Cronogramas de Trabajo con sus Sub-Tareas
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

  const todasLasSubTareas = cronogramasGroup.flatMap((c) => c.tareas || [])

  const countRojo = todasLasSubTareas.filter((t) => getSemaforoCategory(t) === "ROJO").length
  const countAmarillo = todasLasSubTareas.filter((t) => getSemaforoCategory(t) === "AMARILLO").length
  const countVerde = todasLasSubTareas.filter((t) => getSemaforoCategory(t) === "VERDE").length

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

        <div className="flex flex-1 flex-col gap-6 p-6 pt-8 max-w-7xl mx-auto w-full">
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
                      <Badge variant="outline" className="font-mono bg-red-50 text-red-700 border-red-200">
                        <Building2 className="h-3 w-3 mr-1" />
                        {activeUnidad.nombre}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Gestión y seguimiento por planes de mantenimiento con sub-tareas y alertas de vencimiento por semáforo.
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={() => {
                setSelectedProcId(undefined)
                setSelectedAreaId(isSuperAdmin ? undefined : userAreaId)
                setCreateCronoModalOpen(true)
              }}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs h-10 px-4 shadow-sm shrink-0"
            >
              <Plus className="h-4 w-4" />
              Crear Cronograma
            </Button>
          </div>

          {/* TARJETAS DE MÉTRICAS Y SEMÁFORO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card
              onClick={() => setFilterSemaf("TODAS")}
              className={cn(
                "cursor-pointer transition-all border shadow-xs hover:shadow-md",
                filterSemaf === "TODAS" ? "ring-2 ring-slate-400 bg-slate-50 dark:bg-slate-900/40" : "hover:bg-accent/20"
              )}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Sub-tareas</p>
                  <p className="text-2xl font-extrabold text-foreground mt-1">{todasLasSubTareas.length}</p>
                </div>
                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                  <Calendar className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => setFilterSemaf("ROJO")}
              className={cn(
                "cursor-pointer transition-all border shadow-xs hover:shadow-md",
                filterSemaf === "ROJO" ? "ring-2 ring-red-600 bg-red-50/50 dark:bg-red-950/20" : "hover:bg-red-50/20"
              )}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">🔴 Vencidas</p>
                  <p className="text-2xl font-extrabold text-red-600 dark:text-red-400 mt-1">{countRojo}</p>
                </div>
                <div className="p-3 bg-red-100 dark:bg-red-950 text-red-600 rounded-xl">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => setFilterSemaf("AMARILLO")}
              className={cn(
                "cursor-pointer transition-all border shadow-xs hover:shadow-md",
                filterSemaf === "AMARILLO" ? "ring-2 ring-amber-500 bg-amber-50/50 dark:bg-amber-950/20" : "hover:bg-amber-50/20"
              )}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">🟡 Por Vencer (≤3d)</p>
                  <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{countAmarillo}</p>
                </div>
                <div className="p-3 bg-amber-100 dark:bg-amber-950 text-amber-600 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => setFilterSemaf("VERDE")}
              className={cn(
                "cursor-pointer transition-all border shadow-xs hover:shadow-md",
                filterSemaf === "VERDE" ? "ring-2 ring-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20" : "hover:bg-emerald-50/20"
              )}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">🟢 Cumplidas / En Tiempo</p>
                  <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{countVerde}</p>
                </div>
                <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* BUSQUEDA Y FILTRADO */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card p-4 border rounded-xl shadow-xs">
            <div className="relative flex-1 w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por título de cronograma o procedimiento..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider shrink-0">Semáforo:</span>
              {(["TODAS", "ROJO", "AMARILLO", "VERDE"] as const).map((cat) => (
                <Button
                  key={cat}
                  variant={filterSemaf === cat ? "default" : "outline"}
                  size="xs"
                  onClick={() => setFilterSemaf(cat)}
                  className={cn(
                    "font-semibold text-xs h-8",
                    filterSemaf === cat && cat === "ROJO"
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : filterSemaf === cat && cat === "AMARILLO"
                        ? "bg-amber-500 hover:bg-amber-600 text-white"
                        : filterSemaf === cat && cat === "VERDE"
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : ""
                  )}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {/* TABLA DE CRONOGRAMAS */}
          <Card className="border-red-600/20 shadow-xs">
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base flex items-center gap-2 font-bold">
                <Layers className="h-5 w-5 text-red-700" />
                Planes de Cronogramas Registrados ({filteredCronogramas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {isLoading ? (
                <div className="py-12 text-center text-muted-foreground text-sm font-medium">
                  Cargando cronogramas...
                </div>
              ) : filteredCronogramas.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-sm font-medium">
                  No hay cronogramas de trabajo registrados para esta unidad de gestión.
                </div>
              ) : (
                filteredCronogramas.map((crono, cIdx) => {
                  const key = `crono-${crono.id || cIdx}`
                  const isExpanded = expandedCronos[key] !== false
                  const subTareas = (crono.tareas || []).filter((st: any) => {
                    if (filterSemaf === "TODAS") return true
                    return getSemaforoCategory(st) === filterSemaf
                  })

                  // Calcular rango de fechas límite del cronograma
                  const fechas = (crono.tareas || [])
                    .map((st: any) => st.fechaLimite)
                    .filter(Boolean)
                    .sort()

                  const minFecha = fechas.length > 0
                    ? new Date(fechas[0]).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })
                    : null
                  const maxFecha = fechas.length > 1
                    ? new Date(fechas[fechas.length - 1]).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })
                    : minFecha

                  return (
                    <div key={key} className="border rounded-xl bg-card overflow-hidden transition-all shadow-xs hover:border-red-200">
                      {/* Cabecera del Cronograma */}
                      <div
                        onClick={() => toggleCrono(key)}
                        className="p-4 bg-muted/30 hover:bg-muted/60 cursor-pointer flex items-center justify-between gap-4 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Button variant="ghost" size="icon-xs" className="h-7 w-7 p-0 text-muted-foreground shrink-0">
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </Button>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                onClick={(e) => {
                                  e.stopPropagation()
                                  navigate(`/inicio/procesos/detalle/${crono.procedimientoId}`)
                                }}
                                className="font-mono text-[10px] bg-red-700 hover:bg-red-800 text-white border-0 cursor-pointer gap-1 px-2 py-0.5"
                                title="Ver detalle completo del procedimiento"
                              >
                                {crono.procedimientoCodigo}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </Badge>

                              <Badge variant="outline" className="font-mono text-xs bg-red-50 text-red-700 border-red-200">
                                <Building2 className="h-3 w-3 mr-1 shrink-0" />
                                {activeUnidad?.nombre || "Gestión de Calidad"}
                              </Badge>

                              <h3 className="font-bold text-sm text-foreground">{crono.titulo}</h3>

                              {minFecha && (
                                <Badge variant="outline" className="font-mono text-[10px] gap-1 border-slate-300 text-slate-700 bg-background font-semibold">
                                  <Calendar className="h-3 w-3 text-red-700" />
                                  {minFecha === maxFecha ? minFecha : `${minFecha} - ${maxFecha}`}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Procedimiento: <strong className="text-foreground">{crono.procedimientoNombre}</strong> • {crono.tareas?.length || 0} tarea(s) programada(s)
                            </p>
                          </div>
                        </div>

                        <Badge variant="outline" className="font-semibold text-xs border-red-300 text-red-700 bg-red-50 shrink-0">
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
                                <TableHead>Unidad de Gestión</TableHead>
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
                                  <TableCell colSpan={7} className="h-12 text-center text-muted-foreground text-xs">
                                    No hay sub-tareas que coincidan con el filtro seleccionado.
                                  </TableCell>
                                </TableRow>
                              ) : (
                                subTareas.map((st: any) => {
                                  const evidencias = st.pathEvidencias || []
                                  const hasEvidencia = evidencias.length > 0

                                  return (
                                    <TableRow key={st.id}>
                                      <TableCell className="font-semibold text-xs text-foreground">{st.nombre}</TableCell>
                                      <TableCell>
                                        <Badge variant="outline" className="font-mono text-xs bg-red-50 text-red-700 border-red-200">
                                          <Building2 className="h-3 w-3 mr-1 shrink-0" />
                                          {activeUnidad?.nombre || "Gestión de Calidad"}
                                        </Badge>
                                      </TableCell>
                                      <TableCell className="text-xs font-medium text-foreground">
                                        {st.fechaLimite ? (
                                          <div className="flex items-center gap-1.5 font-mono">
                                            <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                            <span>
                                              {new Date(st.fechaLimite).toLocaleDateString("es-PE", {
                                                day: "2-digit",
                                                month: "short",
                                                year: "numeric",
                                              })}
                                            </span>
                                          </div>
                                        ) : (
                                          <span className="text-muted-foreground italic font-sans">—</span>
                                        )}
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
                                            <UserCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                            <span>{st.responsable.nombres} {st.responsable.apellidoPaterno || ""}</span>
                                          </div>
                                        ) : (
                                          <span className="italic">—</span>
                                        )}
                                      </TableCell>
                                      <TableCell>
                                        {hasEvidencia ? (
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            {evidencias.map((url: string, idx: number) => {
                                              const filename = url.split("/").pop() || `Prueba ${idx + 1}`
                                              const fullUrl = getFullFileUrl(url)
                                              return (
                                                <Badge
                                                  key={idx}
                                                  variant="secondary"
                                                  className="gap-1 cursor-pointer hover:bg-muted font-normal text-[11px]"
                                                  onClick={() => window.open(fullUrl, "_blank")}
                                                  title={`Ver ${filename}`}
                                                >
                                                  <FileText className="h-3 w-3 text-emerald-600" />
                                                  <span className="max-w-[100px] truncate">{filename}</span>
                                                </Badge>
                                              )
                                            })}
                                          </div>
                                        ) : (
                                          <span className="text-xs text-muted-foreground italic">Sin documento</span>
                                        )}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                          {hasEvidencia && (
                                            <Badge variant="outline" className="border-emerald-600 text-emerald-700 text-[10px]">
                                              ✔ Cumplido ({evidencias.length})
                                            </Badge>
                                          )}
                                          <Button
                                            size="xs"
                                            onClick={() => handleOpenEvidenciaModal(st.id, st.nombre)}
                                            className={cn(
                                              "gap-1 font-semibold shadow-xs text-[11px] h-7 px-2.5",
                                              hasEvidencia
                                                ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300"
                                                : "bg-emerald-700 hover:bg-emerald-800 text-white"
                                            )}
                                          >
                                            <UploadCloud className="h-3.5 w-3.5" />
                                            {hasEvidencia ? "+ Evidencia" : "Subir Prueba"}
                                          </Button>
                                        </div>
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
        </div>

        {/* MODAL PARA SUBIR EVIDENCIA */}
        <TareaEvidenciaModal
          open={evidenciaModalOpen}
          onOpenChange={setEvidenciaModalOpen}
          tareaId={selectedTareaId}
          tareaNombre={selectedTareaNombre}
          onEvidenciaUploaded={() => refetch()}
        />

        {/* DIALOG DE SELECCIÓN DE ÁREA Y PROCEDIMIENTO PARA CREAR CRONOGRAMA */}
        <Dialog open={createCronoModalOpen && !selectedProcId} onOpenChange={setCreateCronoModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                <Calendar className="h-5 w-5 text-red-600" />
                Ubicación del Cronograma
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Selecciona el Área (opcional) y el Procedimiento al cual pertenecerá este Cronograma de Trabajo.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              {/* ÁREA */}
              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">
                  Área {isSuperAdmin ? "(Opcional para filtrar)" : <span className="text-destructive">*</span>}
                </FieldLabel>
                <AreaCombobox
                  value={selectedAreaId}
                  onChange={(val) => {
                    setSelectedAreaId(val)
                    setSelectedProcId(undefined)
                  }}
                  disabled={!isSuperAdmin}
                />
              </Field>

              {/* PROCEDIMIENTO */}
              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">
                  Procedimiento <span className="text-destructive">*</span>
                </FieldLabel>
                <ProcedimientoCombobox
                  areaId={selectedAreaId}
                  value={selectedProcId}
                  onChange={setSelectedProcId}
                />
              </Field>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateCronoModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                disabled={!selectedProcId}
                onClick={() => {
                  // Mantiene selectedProcId para abrir CronogramaFormModal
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
          onOpenChange={(open) => {
            setCreateCronoModalOpen(open)
            if (!open) {
              setSelectedProcId(undefined)
              setSelectedAreaId(undefined)
            }
          }}
          onSave={handleDirectCreateCronograma}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}
