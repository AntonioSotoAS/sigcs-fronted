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
  useAddTareaProcedimientoMutation
} from "@/modules/proceso/api/procesoApi"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import { TareaEvidenciaModal } from "@/components/tarea-evidencia-modal"
import { ProcedimientoCombobox } from "@/components/procedimiento-combobox"
import { AreaCombobox } from "@/components/area-combobox"
import { TareaFormModal, type TareaFormData } from "@/components/tarea-form-modal"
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
  Plus,
  ExternalLink
} from "lucide-react"
import { Input } from "@/components/ui/input"
import type { TareaProcedimiento } from "@/modules/procedimiento/types"
import toast from "react-hot-toast"

export function TareasPage() {
  const navigate = useNavigate()
  const { data: procedimientos = [], isLoading, refetch } = useGetProcesosQuery()
  const [addTarea] = useAddTareaProcedimientoMutation()

  const [searchQuery, setSearchQuery] = useState("")
  const [filterSemaf, setFilterSemaf] = useState<"TODAS" | "ROJO" | "AMARILLO" | "VERDE">("TODAS")

  // Modal para evidencia
  const [evidenciaModalOpen, setEvidenciaModalOpen] = useState(false)
  const [selectedTareaId, setSelectedTareaId] = useState<number | null>(null)
  const [selectedTareaNombre, setSelectedTareaNombre] = useState("")

  // Modales de creación directa
  const [createTareaModalOpen, setCreateTareaModalOpen] = useState(false)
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
    if (createTareaModalOpen && !isSuperAdmin && userAreaId) {
      setSelectedAreaId(userAreaId)
    }
  }, [createTareaModalOpen, isSuperAdmin, userAreaId])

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

  // Extraer Tareas Específicas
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

        <div className="flex flex-1 flex-col gap-6 p-6 pt-8 max-w-7xl mx-auto w-full">
          {/* HEADER PRINCIPAL */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-slate-100 text-slate-800 rounded-xl">
                  <CheckSquare className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">Tareas Específicas y Órdenes Directas</h2>
                    {activeUnidad && (
                      <Badge variant="outline" className="font-mono bg-red-50 text-red-700 border-red-200">
                        <Building2 className="h-3 w-3 mr-1" />
                        {activeUnidad.nombre}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Monitoreo individual de tareas y órdenes de trabajo asignadas directamente a procedimientos.
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={() => {
                setSelectedProcId(undefined)
                setSelectedAreaId(isSuperAdmin ? undefined : userAreaId)
                setCreateTareaModalOpen(true)
              }}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs h-10 px-4 shadow-sm shrink-0"
            >
              <Plus className="h-4 w-4" />
              Agregar Tarea Específica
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
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Tareas</p>
                  <p className="text-2xl font-extrabold text-foreground mt-1">{tareasEspecificas.length}</p>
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
                placeholder="Buscar por tarea o procedimiento..."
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

          {/* TABLA DE TAREAS ESPECÍFICAS */}
          <Card className="border shadow-xs">
            <CardHeader className="pb-3 border-b bg-muted/10">
              <CardTitle className="text-base flex items-center gap-2 font-bold">
                <CheckSquare className="h-5 w-5 text-slate-700" />
                Tareas Registradas ({filteredTareasEspecificas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="py-12 text-center text-muted-foreground text-sm font-medium">Cargando tareas...</div>
              ) : filteredTareasEspecificas.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-sm font-medium">
                  No hay tareas específicas registradas para esta unidad de gestión.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[140px]">Procedimiento</TableHead>
                      <TableHead>Tarea / Orden Directa</TableHead>
                      <TableHead>Unidad de Gestión</TableHead>
                      <TableHead>Fecha Límite</TableHead>
                      <TableHead>Semáforo / Estado</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Evidencia / Prueba</TableHead>
                      <TableHead className="text-right">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTareasEspecificas.map((tarea) => {
                      const evidencias = tarea.pathEvidencias || []
                      const hasEvidencia = evidencias.length > 0

                      return (
                        <TableRow key={tarea.id} className="hover:bg-muted/40 transition-colors">
                          <TableCell>
                            <div>
                              <Badge
                                onClick={() => navigate(`/inicio/procesos/detalle/${tarea.procedimientoId}`)}
                                className="font-mono text-[10px] bg-red-700 hover:bg-red-800 text-white border-0 cursor-pointer gap-1 px-2 py-0.5"
                                title="Ver detalle completo del procedimiento"
                              >
                                {tarea.procedimientoCodigo}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </Badge>
                              <p
                                onClick={() => navigate(`/inicio/procesos/detalle/${tarea.procedimientoId}`)}
                                className="text-xs font-semibold text-foreground hover:text-red-700 cursor-pointer truncate max-w-[140px] mt-0.5"
                                title={tarea.procedimientoNombre}
                              >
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
                            <Badge variant="outline" className="font-mono text-xs bg-red-50 text-red-700 border-red-200">
                              <Building2 className="h-3 w-3 mr-1 shrink-0" />
                              {activeUnidad?.nombre || "Gestión de Calidad"}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-xs font-medium text-foreground">
                            {tarea.fechaLimite ? (
                              <div className="flex items-center gap-1.5 font-mono">
                                <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <span>
                                  {new Date(tarea.fechaLimite).toLocaleDateString("es-PE", {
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
                              estado={tarea.estado}
                              fechaLimite={tarea.fechaLimite}
                              pathEvidencias={tarea.pathEvidencias}
                            />
                          </TableCell>

                          <TableCell className="text-xs text-muted-foreground">
                            {tarea.responsable?.nombres ? (
                              <div className="flex items-center gap-1 font-medium text-foreground">
                                <UserCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <span>{tarea.responsable.nombres} {tarea.responsable.apellidoPaterno || ""}</span>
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
                                onClick={() => handleOpenEvidenciaModal(tarea.id, tarea.nombre)}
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

        {/* DIALOG DE SELECCIÓN DE ÁREA Y PROCEDIMIENTO PARA CREAR TAREA ESPECÍFICA */}
        <Dialog open={createTareaModalOpen && !selectedProcId} onOpenChange={setCreateTareaModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                <CheckSquare className="h-5 w-5 text-slate-700" />
                Ubicación de la Tarea Específica
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Selecciona el Área (opcional) y el Procedimiento al cual asignarás esta Tarea Específica.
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
            if (!open) {
              setSelectedProcId(undefined)
              setSelectedAreaId(undefined)
            }
          }}
          onSave={handleDirectCreateTarea}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}
