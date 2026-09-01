import { useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAppSelector } from "@/store/hooks"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  FileText,
  GitBranch,
  Building2,
  Paperclip,
  PlusIcon,
  EyeIcon,
  DownloadIcon,
  ArrowRight,
  Sparkles,
  Search,
  Layers,
  FolderDown,
  CheckCircle2,
  FileSpreadsheet,
  FolderOpen,
  Filter,
  Building,
  Globe,
  ChevronDown,
  ChevronUp,
  ChevronRight
} from "lucide-react"
import { useGetDocumentosQuery } from "@/modules/documento/api/documentoApi"
import { useGetProcesosQuery } from "@/modules/proceso/api/procesoApi"
import { useGetUnidadesGestionQuery } from "@/modules/unidad-gestion/api/unidadGestionApi"
import { useGetAreasQuery } from "@/modules/area/api/areaApi"
import { AreaCombobox } from "@/components/area-combobox"
import toast from "react-hot-toast"

export function DashboardOverview() {
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)

  // Determinar si el usuario es SuperAdmin / Admin (o sin usuario registrado en testing)
  const isSuperAdmin = useMemo(() => {
    if (!user || !user.rol) return true
    const roleName = (user.rol.nombre || "").toLowerCase()
    return roleName.includes("admin") || roleName.includes("super") || roleName.includes("gerente") || user.rol.id === 1
  }, [user])

  const userAreaId = user?.area?.id
  const userAreaName = user?.area?.nombre

  // Estado del filtro de área (para SuperAdmin: "all" o id; para Usuario normal: locked a su areaId)
  const [selectedAreaId, setSelectedAreaId] = useState<string | number>(
    isSuperAdmin ? "all" : (userAreaId ?? "all")
  )

  // Estado para controlar qué acordeones de procedimientos están desplegados
  const [expandedProcesses, setExpandedProcesses] = useState<Record<number, boolean>>({})

  // Buscador por procedimiento en la tarjeta de Formatos de Procedimientos
  const [processSearchTerm, setProcessSearchTerm] = useState("")
  // Límite de procedimientos visibles (por defecto 3)
  const [showAllProcesses, setShowAllProcesses] = useState(false)

  const { data: documentos = [], isLoading: isLoadingDocs } = useGetDocumentosQuery()
  const { data: procesos = [], isLoading: isLoadingProcesos } = useGetProcesosQuery()
  const { data: unidades = [] } = useGetUnidadesGestionQuery()
  const { data: areas = [] } = useGetAreasQuery()

  const [searchTerm, setSearchTerm] = useState("")

  // Filtrar Documentos según el Área activa
  const filteredDocs = useMemo(() => {
    if (selectedAreaId === "all") return documentos
    return documentos.filter((doc) => doc.area?.id === Number(selectedAreaId))
  }, [documentos, selectedAreaId])

  // Filtrar Procedimientos según el Área activa
  const filteredProcesos = useMemo(() => {
    if (selectedAreaId === "all") return procesos
    return procesos.filter((proc) => proc.area?.id === Number(selectedAreaId))
  }, [procesos, selectedAreaId])

  // Procedimientos que tienen formatos adjuntos y cumplen con el término de búsqueda
  const procesosConFormatosFiltrados = useMemo(() => {
    return filteredProcesos.filter((proc) => {
      const hasFormats = proc.pathFormatos && proc.pathFormatos.length > 0
      if (!hasFormats) return false

      if (!processSearchTerm.trim()) return true

      const query = processSearchTerm.toLowerCase()
      const matchCodigo = proc.codigo.toLowerCase().includes(query)
      const matchNombre = proc.nombre.toLowerCase().includes(query)
      const matchArea = proc.area?.nombre ? proc.area.nombre.toLowerCase().includes(query) : false
      return matchCodigo || matchNombre || matchArea
    })
  }, [filteredProcesos, processSearchTerm])

  // Procedimientos a mostrar (3 por defecto, o todos si activa Ver Más o si busca)
  const procesosVisibles = useMemo(() => {
    if (showAllProcesses || processSearchTerm.trim() !== "" || procesosConFormatosFiltrados.length <= 3) {
      return procesosConFormatosFiltrados
    }
    return procesosConFormatosFiltrados.slice(0, 3)
  }, [procesosConFormatosFiltrados, showAllProcesses, processSearchTerm])

  // Total de formatos en el área activa
  const totalFormatosContador = useMemo(() => {
    const docsFormatCount = filteredDocs.reduce((acc, doc) => acc + (doc.pathArchivos?.length || 0), 0)
    const procFormatCount = filteredProcesos.reduce((acc, proc) => acc + (proc.pathFormatos?.length || 0), 0)
    return docsFormatCount + procFormatCount
  }, [filteredDocs, filteredProcesos])

  // Obtener los últimos 5 documentos del área activa
  const ultimosDocumentos = useMemo(() => {
    return [...filteredDocs].slice(0, 5)
  }, [filteredDocs])

  const toggleProcessAccordion = (procId: number) => {
    setExpandedProcesses((prev) => ({
      ...prev,
      [procId]: !(prev[procId] ?? true),
    }))
  }

  const getFullFileUrl = (rawUrl: string) => {
    if (!rawUrl) return ""
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
    const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`
    return `${baseUrl}${cleanPath}`
  }

  const handleViewFileUrl = (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    window.open(fullUrl, "_blank", "noopener,noreferrer")
  }

  const handleDownloadFileUrl = async (url: string, defaultName?: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    const fileName = defaultName || url.split("/").pop() || "archivo-descargado"

    try {
      toast.loading("Iniciando descarga...", { id: "downloading-toast" })
      const response = await fetch(fullUrl)
      if (!response.ok) throw new Error("No se pudo obtener el archivo del servidor")

      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      a.download = fileName
      document.body.appendChild(a)
      a.click()

      window.URL.revokeObjectURL(blobUrl)
      document.body.removeChild(a)
      toast.success("Descarga completada con éxito", { id: "downloading-toast" })
    } catch (error) {
      console.error("Error descargando archivo:", error)
      toast.error("Error al descargar el archivo", { id: "downloading-toast" })
      window.open(fullUrl, "_blank")
    }
  }

  const getFileIcon = (url: string) => {
    const ext = url.split(".").pop()?.toLowerCase() || ""
    if (ext === "pdf") return <FileText className="h-4 w-4 text-red-600 shrink-0" />
    if (["doc", "docx"].includes(ext)) return <FileText className="h-4 w-4 text-blue-600 shrink-0" />
    if (["xls", "xlsx"].includes(ext)) return <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
    return <Paperclip className="h-4 w-4 text-slate-500 shrink-0" />
  }

  // Filtrado de búsquedas rápidas
  const documentosFiltradosBusqueda = ultimosDocumentos.filter((doc) =>
    searchTerm.trim() === ""
      ? true
      : doc.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.area?.nombre && doc.area.nombre.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  // Nombre del área seleccionada
  const activeAreaLabel = useMemo(() => {
    if (selectedAreaId === "all") return "Todas las Áreas"
    const a = areas.find((item) => item.id === Number(selectedAreaId))
    return a ? a.nombre : userAreaName || "Mi Área"
  }, [selectedAreaId, areas, userAreaName])

  return (
    <div className="space-y-6 pb-8">

      {/* BARRA DE FILTRADO SUPERIOR EXCLUSIVA PARA SUPERADMINISTRADOR */}
      {isSuperAdmin && (
        <Card className="border shadow-xs bg-card">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-red-700/10 text-red-700 shrink-0">
                <Filter className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Filtro Global por Área (SuperAdmin)
                  </p>
                  <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200 font-bold">
                    SuperAdmin Exclusivo
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Visualizando actualmente: <strong className="text-red-700 font-bold">{activeAreaLabel}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <div className="w-full md:w-64">
                <AreaCombobox
                  value={selectedAreaId === "all" ? undefined : Number(selectedAreaId)}
                  onChange={(val) => setSelectedAreaId(val ? val : "all")}
                />
              </div>

              {selectedAreaId !== "all" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedAreaId("all")}
                  className="text-xs font-semibold shrink-0 gap-1.5 hover:bg-muted"
                >
                  <Globe className="h-3.5 w-3.5 text-blue-600" />
                  Ver Todas
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* BANNER ENCABEZADO DE BIENVENIDA */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-red-900 via-red-800 to-red-950 p-6 md:p-8 text-white shadow-lg">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 -mb-10 h-48 w-48 rounded-full bg-red-500/10 blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold backdrop-blur-xs border border-white/15">
                <Sparkles className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
                <span>Sistema de Gestión de Calidad (SIGCS)</span>
              </div>

              {!isSuperAdmin && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 text-xs font-bold border border-amber-500/30">
                  <Building className="h-3.5 w-3.5" />
                  <span>Área: {userAreaName || "Asignada"}</span>
                </div>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Portal del Usuario • {activeAreaLabel}
            </h1>
            <p className="text-sm md:text-base text-red-100/90 leading-relaxed">
              Normatividad vigente, manuales de organización y plantillas estandarizadas para el área de {activeAreaLabel}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              onClick={() => navigate("/inicio/documentos/nuevo")}
              className="bg-white text-red-900 hover:bg-red-50 font-semibold shadow-md transition-transform active:scale-95 gap-2"
            >
              <PlusIcon className="h-4 w-4" />
              Registrar Documento
            </Button>
            <Button
              onClick={() => navigate("/inicio/documentos")}
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 backdrop-blur-xs font-semibold gap-2"
            >
              <FolderOpen className="h-4 w-4" />
              Ver Documentos
            </Button>
          </div>
        </div>
      </div>

      {/* KPI / MÉTRICAS PRINCIPALES DE LA SELECCIÓN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-primary/50 transition-all duration-200 shadow-xs hover:shadow-md">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Documentos Normativos</p>
              <p className="text-3xl font-extrabold text-foreground">{isLoadingDocs ? "..." : filteredDocs.length}</p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-medium">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Vigentes ({activeAreaLabel})
                </Badge>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-red-700/10 text-red-700 shrink-0">
              <FileText className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-all duration-200 shadow-xs hover:shadow-md">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Procedimientos de Gestión</p>
              <p className="text-3xl font-extrabold text-foreground">{isLoadingProcesos ? "..." : filteredProcesos.length}</p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600 border-blue-500/20 font-medium">
                  <GitBranch className="h-3 w-3 mr-1" />
                  {filteredProcesos.filter(p => p.esPrincipal).length} Principales
                </Badge>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-600/10 text-blue-600 shrink-0">
              <GitBranch className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-all duration-200 shadow-xs hover:shadow-md">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Unidades de Gestión de Calidad</p>
              <p className="text-3xl font-extrabold text-foreground">{unidades.length}</p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <Badge variant="secondary" className="text-[10px] bg-purple-500/10 text-purple-600 border-purple-500/20 font-medium">
                  <Building2 className="h-3 w-3 mr-1" />
                  Salas & Despachos
                </Badge>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-600/10 text-purple-600 shrink-0">
              <Building2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-all duration-200 shadow-xs hover:shadow-md">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Plantillas y Formatos</p>
              <p className="text-3xl font-extrabold text-foreground">{totalFormatosContador}</p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <Badge variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20 font-medium">
                  <FolderDown className="h-3 w-3 mr-1" />
                  Descarga Directa
                </Badge>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-600/10 text-amber-600 shrink-0">
              <Paperclip className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MÓDULOS DE NAVEGACIÓN RÁPIDA */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card
          onClick={() => navigate("/inicio/documentos")}
          className="group cursor-pointer hover:border-red-600/40 transition-all duration-300 hover:shadow-md border bg-card"
        >
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-red-700/10 text-red-700 group-hover:bg-red-700 group-hover:text-white transition-colors">
                <FileText className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-red-700 group-hover:translate-x-1 transition-all" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base group-hover:text-red-700 transition-colors">
                Gestión de Documentos
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                Consulta y descarga lineamientos, manuales de organización y normatividad.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => navigate("/inicio/procesos")}
          className="group cursor-pointer hover:border-blue-600/40 transition-all duration-300 hover:shadow-md border bg-card"
        >
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-blue-600/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <GitBranch className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base group-hover:text-blue-600 transition-colors">
                Gestión de Procedimientos
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                Revisa los procedimientos, secuencia de actividades y formatos de trabajo.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => navigate("/inicio/unidades-gestion")}
          className="group cursor-pointer hover:border-purple-600/40 transition-all duration-300 hover:shadow-md border bg-card"
        >
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-purple-600/10 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <Building2 className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base group-hover:text-purple-600 transition-colors">
                Unidades de Gestión de Calidad
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                Conoce las unidades organizacionales, salas judiciales y despachos asociados.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => navigate("/inicio/areas")}
          className="group cursor-pointer hover:border-emerald-600/40 transition-all duration-300 hover:shadow-md border bg-card"
        >
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-emerald-600/10 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Layers className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base group-hover:text-emerald-600 transition-colors">
                Estructura por Áreas
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                Estructura de áreas operativas y asignaciones del sistema de gestión de calidad.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECCIÓN PRINCIPAL: ÚLTIMOS DOCUMENTOS + FORMATOS DE PROCEDIMIENTOS DESPLEGABLES */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COLUMNA IZQUIERDA: ÚLTIMOS DOCUMENTOS */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border shadow-xs">
            <CardHeader className="p-5 pb-3 flex flex-row items-center justify-between space-y-0 border-b">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-red-700" />
                  Últimos Documentos Normativos ({activeAreaLabel})
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Documentos y directivas pertenecientes a {activeAreaLabel}
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/inicio/documentos")}
                className="text-xs text-red-700 hover:text-red-800 hover:bg-red-50 gap-1 font-semibold"
              >
                Ver todos
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardHeader>

            <CardContent className="p-0">
              <div className="p-3 bg-muted/20 border-b flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground ml-1" />
                <input
                  type="text"
                  placeholder={`Buscar en documentos de ${activeAreaLabel}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden"
                />
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-28">Código</TableHead>
                      <TableHead>Nombre del Documento</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documentosFiltradosBusqueda.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground text-xs">
                          No hay documentos normativos registrados para {activeAreaLabel}.
                        </TableCell>
                      </TableRow>
                    ) : (
                      documentosFiltradosBusqueda.map((doc) => {
                        const firstUrl = doc.pathArchivos?.[0] || doc.archivoUrl
                        return (
                          <TableRow key={doc.id} className="hover:bg-muted/40 transition-colors">
                            <TableCell className="font-mono text-xs font-bold text-red-700">
                              {doc.codigo}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-xs text-foreground line-clamp-1">
                                {doc.nombre}
                              </div>
                              {doc.tipoDocumento?.nombre && (
                                <span className="text-[10px] text-muted-foreground">
                                  {doc.tipoDocumento.nombre}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {doc.area?.nombre ?? "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              {firstUrl ? (
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-xs gap-1 hover:bg-red-700/10 hover:text-red-700"
                                    onClick={() => handleViewFileUrl(firstUrl)}
                                    title="Ver archivo en nueva pestaña"
                                  >
                                    <EyeIcon className="h-3.5 w-3.5 text-red-700" />
                                    <span className="hidden sm:inline">Ver</span>
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2 text-xs gap-1 border-muted hover:border-red-700 hover:text-red-700"
                                    onClick={() => handleDownloadFileUrl(firstUrl, doc.nombre)}
                                    title="Descargar archivo"
                                  >
                                    <DownloadIcon className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Descargar</span>
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground italic">Sin archivo</span>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* COLUMNA DERECHA: FORMATOS DE PROCEDIMIENTOS DESPLEGABLES POR PROCEDIMIENTO */}
        <div className="space-y-4">
          <Card className="border shadow-xs">
            <CardHeader className="p-5 pb-3 space-y-3 border-b">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <FolderDown className="h-4 w-4 text-amber-600" />
                  Formatos de Procedimientos ({activeAreaLabel})
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Haz clic en un procedimiento para desplegar y descargar sus formatos
                </CardDescription>
              </div>

              {/* Buscador por Procedimiento */}
              <div className="p-2 bg-muted/20 border rounded-lg flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-muted-foreground ml-1 shrink-0" />
                <input
                  type="text"
                  placeholder="Buscar procedimiento o código..."
                  value={processSearchTerm}
                  onChange={(e) => setProcessSearchTerm(e.target.value)}
                  className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden"
                />
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              {procesosVisibles.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-xs border rounded-lg border-dashed bg-muted/10">
                  <Paperclip className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                  {processSearchTerm.trim()
                    ? `No se encontraron procedimientos que coincidan con "${processSearchTerm}".`
                    : `No hay procedimientos con formatos adjuntos en ${activeAreaLabel}.`}
                </div>
              ) : (
                procesosVisibles.map((proc) => {
                  const isOpen = expandedProcesses[proc.id] ?? true
                  const count = proc.pathFormatos?.length || 0

                  return (
                    <div key={proc.id} className="border rounded-lg bg-card overflow-hidden transition-all shadow-2xs">
                      {/* Cabecera del Procedimiento desplegable */}
                      <button
                        type="button"
                        onClick={() => toggleProcessAccordion(proc.id)}
                        className="w-full p-3 flex items-center justify-between bg-muted/20 hover:bg-muted/40 transition-colors text-left font-medium text-xs border-b cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <span className="font-mono text-[11px] font-extrabold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded shrink-0">
                            {proc.codigo}
                          </span>
                          <span className="font-bold text-foreground truncate text-xs">{proc.nombre}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-500/20 font-semibold">
                            {count} formato{count > 1 ? "s" : ""}
                          </Badge>
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform" />
                          )}
                        </div>
                      </button>

                      {/* Formatos desplegados dentro del procedimiento */}
                      {isOpen && (
                        <div className="p-2 space-y-1.5 bg-background">
                          {proc.pathFormatos?.map((url, idx) => {
                            const filename = url.split("/").pop() || `Formato ${idx + 1}`
                            return (
                              <div
                                key={idx}
                                className="p-2 rounded-md hover:bg-muted/40 transition-colors flex items-center justify-between gap-2 border border-muted/50"
                              >
                                <div className="flex items-center gap-2 min-w-0 pr-1">
                                  {getFileIcon(url)}
                                  <span className="text-xs text-foreground font-medium truncate" title={filename}>
                                    {filename}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    className="h-7 w-7 text-muted-foreground hover:text-red-700"
                                    onClick={() => handleViewFileUrl(url)}
                                    title="Ver en navegador"
                                  >
                                    <EyeIcon className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="icon-xs"
                                    className="h-7 w-7 text-muted-foreground hover:border-red-700 hover:text-red-700"
                                    onClick={() => handleDownloadFileUrl(url, filename)}
                                    title="Descargar formato"
                                  >
                                    <DownloadIcon className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })
              )}

              {/* Botón Ver Más / Ver Menos si hay más de 3 procedimientos */}
              {procesosConFormatosFiltrados.length > 3 && (
                <div className="pt-2 text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAllProcesses(!showAllProcesses)}
                    className="text-xs text-red-700 hover:text-red-800 hover:bg-red-50 font-semibold gap-1.5 w-full border border-red-100"
                  >
                    {showAllProcesses ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        Ver menos procedimientos
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        Ver más procedimientos (+{procesosConFormatosFiltrados.length - 3} adicionales)
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
