import { skipToken } from '@reduxjs/toolkit/query';
import { useDocumentoContexto } from '@/modules/documento/editor/useDocumentoContexto';
import { DocumentoDescargaButton } from '@/components/documentos/DocumentoDescargaButton';
import { useDocEditorDescargarMutation } from '@/modules/documento/editor/documentoEditorApi';
import { useEffect, useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/ui/date-picker"
import {
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  EyeIcon,
  FileText,
  DownloadIcon,
  Loader2,
  Building2,
  Layers,
  GitBranch,
  UserCheck,
  FileSpreadsheet,
  FileImage,
  File,
  Calendar,
  Info,
  Search,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useNavigate } from "react-router-dom"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useGetDocumentosQuery, useDeleteDocumentoMutation } from "@/modules/documento/api/documentoApi"
import type { Documento } from "@/modules/documento/types"
import toast from "react-hot-toast"

export function DocumentosTable() {
  const navigate = useNavigate()
  const contexto = useDocumentoContexto()
  const [descargarArchivo, { isLoading: descargandoArchivo }] = useDocEditorDescargarMutation()

  // Estados de filtros y paginación para el backend
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState("")
  const [fechaInicio, setFechaInicio] = useState("")
  const [fechaFin, setFechaFin] = useState("")

  // Consulta RTK Query al Backend con parámetros de paginación y fechas
  const { currentData: response, isLoading, isFetching, isError } = useGetDocumentosQuery(contexto.gestion && contexto.puede("documentos.leer") ? {
    unidadGestionId: contexto.gestion.id,
    page,
    limit,
    search: search.trim() || undefined,
    fechaInicio: fechaInicio || undefined,
    fechaFin: fechaFin || undefined,
  } : skipToken)

  const [deleteDocumento, { isLoading: isDeleting }] = useDeleteDocumentoMutation()

  const [selectedDoc, setSelectedDoc] = useState<Documento | null>(null)
  const [docToDelete, setDocToDelete] = useState<number | null>(null)

  // Extraer datos del response (soporta objeto paginado { items, total, totalPages } o array tradicional)
  const documentos = Array.isArray(response) ? response : (response?.items || [])
  const total = Array.isArray(response) ? response.length : (response?.total || 0)
  const totalPages = Array.isArray(response) ? 1 : (response?.totalPages || 1)

  const activeUnidad = contexto.gestion

  useEffect(() => {
    setPage(1)
    setSelectedDoc(null)
    setDocToDelete(null)
  }, [contexto.gestion?.id])

  const handleClearFilters = () => {
    setSearch("")
    setFechaInicio("")
    setFechaFin("")
    setPage(1)
  }

  const hasActiveFilters = Boolean(search || fechaInicio || fechaFin)

  const confirmDelete = async () => {
    if (docToDelete === null || !contexto.puede("documentos.desactivar")) return
    try {
      await deleteDocumento(docToDelete).unwrap()
      toast.success("Documento desactivado correctamente")
    } catch (error: any) {
      console.error("Error al eliminar documento:", error)
      const errorMessage = error?.data?.message || "Hubo un error al eliminar el documento"
      toast.error(errorMessage)
    } finally {
      setDocToDelete(null)
    }
  }

  const handleDescargarPrimero = async (doc: Documento) => {
    if (descargandoArchivo || !doc.pathArchivos?.length || !contexto.puede('documentos.leer')) return
    try {
      const { url } = await descargarArchivo({ id: doc.id, indice: 0 }).unwrap()
      try {
        const enlace = document.createElement('a')
        enlace.href = url
        enlace.download = doc.pathArchivos[0].split('/').pop() || `${doc.codigo}-archivo`
        document.body.appendChild(enlace)
        enlace.click()
        enlace.remove()
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch {
      toast.error('No se pudo descargar el archivo. Comprueba tus permisos y la disponibilidad del documento.')
    }
  }

  const getFileConfig = (url: string, defaultName?: string) => {
    const ext = url.split(".").pop()?.toLowerCase() || ""
    const fileName = defaultName || url.split("/").pop() || "Archivo adjunto"

    if (ext === "pdf") {
      return { icon: FileText, iconColor: "text-red-600", badgeStyle: "bg-red-50 text-red-700 border-red-200", displayName: fileName }
    }
    if (["doc", "docx"].includes(ext)) {
      return { icon: FileText, iconColor: "text-blue-600", badgeStyle: "bg-blue-50 text-blue-700 border-blue-200", displayName: fileName }
    }
    if (["xls", "xlsx"].includes(ext)) {
      return { icon: FileSpreadsheet, iconColor: "text-emerald-600", badgeStyle: "bg-emerald-50 text-emerald-700 border-emerald-200", displayName: fileName }
    }
    if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
      return { icon: FileImage, iconColor: "text-purple-600", badgeStyle: "bg-purple-50 text-purple-700 border-purple-200", displayName: fileName }
    }
    return { icon: File, iconColor: "text-slate-600", badgeStyle: "bg-slate-50 text-slate-700 border-slate-200", displayName: fileName }
  }

  if (contexto.cargando || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 border rounded-xl bg-card shadow-2xs">
        <Loader2 className="h-8 w-8 animate-spin text-red-700" />
        <p className="text-sm font-medium text-muted-foreground">Cargando documentos normativos...</p>
      </div>
    )
  }

  if (!contexto.gestion) return <p className="p-6">Selecciona una gestión para consultar sus documentos.</p>
  if (contexto.error) return <div className="space-y-3 p-6"><p>No se pudieron validar tus permisos.</p><Button type="button" onClick={contexto.actualizar}>Reintentar</Button></div>
  if (!contexto.puede('documentos.leer')) return <p className="p-6">No tienes permiso para consultar los documentos de esta gestión.</p>

  if (isError) {
    return (
      <div className="p-8 text-center border rounded-xl bg-destructive/10 text-destructive space-y-2">
        <p className="font-bold text-base">Error al cargar documentos</p>
        <p className="text-xs text-muted-foreground">Ocurrió un inconveniente al conectar con el servidor.</p>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <>
      {/* BARRA SUPERIOR DE FILTROS Y BÚSQUEDA */}
      <div className="p-4 border rounded-xl bg-card shadow-2xs space-y-3 mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* BUSCADOR GENERAL */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar por código o nombre del documento..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="pl-9 h-9 text-xs"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* FILTRO POR RANGO DE FECHAS USANDO DatePicker DE LA APLICACIÓN */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">Desde:</span>
              <DatePicker
                value={fechaInicio}
                onChange={(val) => {
                  setFechaInicio(val)
                  setPage(1)
                }}
                placeholder="Fecha inicio"
                className="h-9 w-40 text-xs bg-background"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">Hasta:</span>
              <DatePicker
                value={fechaFin}
                onChange={(val) => {
                  setFechaFin(val)
                  setPage(1)
                }}
                placeholder="Fecha fin"
                className="h-9 w-40 text-xs bg-background"
              />
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 text-xs px-2.5 text-red-700 hover:bg-red-50 hover:text-red-800 gap-1"
              >
                <X className="h-3.5 w-3.5" />
                Limpiar
              </Button>
            )}
          </div>
        </div>

        {/* INDICADOR DE FECHAS ACTIVAS */}
        {(fechaInicio || fechaFin) && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t">
            <Filter className="h-3.5 w-3.5 text-red-700" />
            <span>Filtro de fecha aplicado:</span>
            <Badge variant="outline" className="text-[11px] bg-red-50 text-red-700 border-red-200 font-semibold">
              {fechaInicio ? `Desde: ${fechaInicio}` : "Inicio libre"} → {fechaFin ? `Hasta: ${fechaFin}` : "Hoy"}
            </Badge>
          </div>
        )}
      </div>

      {/* TABLA DE DOCUMENTOS */}
      <div className="border rounded-xl bg-card overflow-hidden shadow-2xs relative">
        {isFetching && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-2xs z-10 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-red-700" />
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-[110px] font-bold text-xs">Código</TableHead>
              <TableHead className="font-bold text-xs">Nombre del Documento</TableHead>
              <TableHead className="font-bold text-xs">Área</TableHead>
              <TableHead className="font-bold text-xs">Fecha Emisión</TableHead>
              <TableHead className="font-bold text-xs">Responsable</TableHead>
              <TableHead className="w-[100px] text-right font-bold text-xs">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documentos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground text-xs">
                  {hasActiveFilters
                    ? "No se encontraron documentos con los filtros seleccionados."
                    : "No hay documentos normativos registrados."}
                </TableCell>
              </TableRow>
            ) : (
              documentos.map((doc) => {
                const firstUrl = doc.pathArchivos?.[0]

                return (
                  <TableRow key={doc.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-mono font-bold text-xs text-red-700">
                      {doc.codigo}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-xs text-foreground line-clamp-1">
                        {doc.nombre}
                      </div>
                      {doc.tipoDocumento?.nombre && (
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {doc.tipoDocumento.nombre}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {doc.area?.nombre ? (
                        <Badge variant="outline" className="text-[10px] bg-slate-50 font-normal">
                          {doc.area.nombre}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {doc.fechaDocumento ? String(doc.fechaDocumento).split("T")[0] : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {doc.responsable?.nombres
                        ? `${doc.responsable.nombres} ${doc.responsable.apellidoPaterno || ''}`.trim()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                              <MoreHorizontalIcon className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => setSelectedDoc(doc)} className="cursor-pointer gap-2">
                            <EyeIcon className="h-4 w-4 text-muted-foreground" />
                            Ver Detalle
                          </DropdownMenuItem>
                          {firstUrl && (
                            <DropdownMenuItem disabled={descargandoArchivo} onClick={() => void handleDescargarPrimero(doc)} className="cursor-pointer gap-2">
                              <FileText className="h-4 w-4 text-red-700" />
                              Descargar archivo
                            </DropdownMenuItem>
                          )}
                          {contexto.puede('documentos.editar') && <DropdownMenuItem onClick={() => navigate(`/inicio/documentos/editar/${doc.id}`)} className="cursor-pointer gap-2">
                            <PencilIcon className="h-4 w-4 text-muted-foreground" />
                            Editar
                          </DropdownMenuItem>}
                          {contexto.puede('documentos.desactivar') && <DropdownMenuItem
                            onClick={() => setDocToDelete(doc.id)}
                            className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                          >
                            <Trash2Icon className="h-4 w-4" />
                            Desactivar
                          </DropdownMenuItem>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>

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
            <span className="ml-2 font-medium">Total: <strong>{total}</strong> documentos</span>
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
      </div>

      {/* MODAL DE DETALLE COMPLETO DEL DOCUMENTO */}
      <Dialog open={selectedDoc !== null} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="sm:max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
          {/* Header fijo */}
          <DialogHeader className="p-5 sm:p-6 pb-4 border-b bg-muted/20 shrink-0 space-y-1 text-left">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400">
                <FileText className="h-4 w-4" />
              </span>
              <DialogTitle className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                Detalle del Documento
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Ficha técnica y expediente digital del documento normativo en el SGC.
            </DialogDescription>
          </DialogHeader>

          {/* Cuerpo con Scroll */}
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
            {/* Banner principal del documento */}
            <div className="p-4 sm:p-5 rounded-2xl border bg-gradient-to-br from-red-50/70 via-card to-muted/30 dark:from-red-950/20 dark:via-card dark:to-muted/10 space-y-3 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="font-mono font-bold bg-red-700 hover:bg-red-700 text-white text-xs px-2.5 py-0.5 shadow-2xs">
                  {selectedDoc?.codigo}
                </Badge>
                {selectedDoc?.tipoDocumento?.nombre && (
                  <Badge variant="outline" className="border-red-200 text-red-700 dark:border-red-900/50 dark:text-red-400 font-semibold text-xs">
                    {selectedDoc.tipoDocumento.nombre}
                  </Badge>
                )}
                <Badge
                  variant={selectedDoc?.activo ? "default" : "secondary"}
                  className={selectedDoc?.activo ? "bg-emerald-600 hover:bg-emerald-600 text-white text-xs font-medium" : "text-xs"}
                >
                  {selectedDoc?.activo ? "Vigente / Activo" : "Inactivo"}
                </Badge>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground leading-snug">
                  {selectedDoc?.nombre}
                </h3>
                {selectedDoc?.fechaDocumento && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                    <Calendar className="h-3.5 w-3.5 text-red-700" />
                    <span>Fecha formal del documento: <strong className="text-foreground">{String(selectedDoc.fechaDocumento).split("T")[0]}</strong></span>
                  </p>
                )}
              </div>
            </div>

            {/* Descripción si existe */}
            {selectedDoc?.descripcion && (
              <div className="p-3.5 sm:p-4 rounded-xl bg-muted/40 border text-xs sm:text-sm leading-relaxed text-muted-foreground space-y-1">
                <p className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5 text-red-700">
                  <Info className="h-3.5 w-3.5" />
                  Descripción y alcance del documento
                </p>
                <p className="text-foreground/90 whitespace-pre-wrap">{selectedDoc.descripcion}</p>
              </div>
            )}

            {/* Grid de atributos y metadatos */}
            <div>
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2.5">
                Ubicación y Estructura Organizacional
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-start gap-3 p-3.5 border rounded-xl bg-card shadow-2xs">
                  <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 shrink-0 mt-0.5 border border-red-100 dark:border-red-900/30">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Unidad de Gestión</p>
                    <p className="font-semibold text-foreground mt-0.5 text-xs sm:text-sm truncate">
                      {selectedDoc?.unidadGestionRel?.nombre || activeUnidad?.nombre || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 border rounded-xl bg-card shadow-2xs">
                  <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 shrink-0 mt-0.5 border border-blue-100 dark:border-blue-900/30">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Área Propietaria</p>
                    <p className="font-semibold text-foreground mt-0.5 text-xs sm:text-sm truncate">
                      {selectedDoc?.area?.nombre || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 border rounded-xl bg-card shadow-2xs">
                  <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 shrink-0 mt-0.5 border border-amber-100 dark:border-amber-900/30">
                    <GitBranch className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Procedimiento Asociado</p>
                    {selectedDoc?.procedimiento ? (
                      <div>
                        <p className="font-semibold text-foreground mt-0.5 text-xs sm:text-sm truncate" title={selectedDoc.procedimiento.nombre}>
                          {selectedDoc.procedimiento.nombre}
                        </p>
                        {selectedDoc.procedimiento.codigo && (
                          <span className="text-[11px] font-mono text-muted-foreground block">
                            Cód: {selectedDoc.procedimiento.codigo}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm truncate">
                        {selectedDoc?.proceso?.nombre || "Sin procedimiento vinculado"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 border rounded-xl bg-card shadow-2xs">
                  <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 shrink-0 mt-0.5 border border-emerald-100 dark:border-emerald-900/30">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Responsable / Custodio</p>
                    {selectedDoc?.responsable?.nombres ? (
                      <div>
                        <p className="font-semibold text-foreground mt-0.5 text-xs sm:text-sm truncate">
                          {`${selectedDoc.responsable.nombres} ${selectedDoc.responsable.apellidoPaterno || ''}`.trim()}
                        </p>
                        {selectedDoc.responsable.username && (
                          <p className="text-[11px] font-mono text-muted-foreground truncate">
                            @{selectedDoc.responsable.username}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="font-medium text-muted-foreground italic mt-0.5 text-xs sm:text-sm">
                        Sin responsable asignado
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Archivos adjuntos */}
            <div>
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-red-700" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Archivos Digitales Adjuntos ({(selectedDoc?.pathArchivos?.length ?? 0)})
                  </h4>
                </div>
              </div>

              {(selectedDoc && (selectedDoc.pathArchivos?.length ?? 0) > 0) ? (
                <div className="space-y-2.5">
                  {(selectedDoc?.pathArchivos ?? []).map((url, idx) => {
                    const fileConfig = getFileConfig(url)
                    const IconComponent = fileConfig.icon

                    return (
                      <div
                        key={idx}
                        className="p-3.5 border rounded-xl bg-card hover:bg-accent/40 transition-colors flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 overflow-hidden min-w-0">
                          <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 ${fileConfig.badgeStyle}`}>
                            <IconComponent className={`h-5 w-5 ${fileConfig.iconColor}`} />
                          </div>
                          <div className="truncate min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-foreground truncate" title={fileConfig.displayName}>
                              {fileConfig.displayName}
                            </p>
                            <span className="text-[10px] text-muted-foreground font-mono inline-block">
                              Archivo {idx + 1}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {selectedDoc && (
                            <DocumentoDescargaButton
                              documentoId={selectedDoc.id}
                              indice={idx}
                              nombre={fileConfig.displayName}
                            />
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed text-center text-xs text-muted-foreground bg-muted/20">
                  <FileText className="h-6 w-6 text-muted-foreground/60 mx-auto mb-1.5" />
                  Este documento no contiene archivos digitales cargados.
                </div>
              )}
            </div>
          </div>

          {/* Footer fijo */}
          <DialogFooter className="p-4 px-6 border-t bg-muted/30 shrink-0 flex items-center justify-between sm:justify-between w-full">
            <span className="text-xs text-muted-foreground hidden sm:inline">
              SIGCS • Gestión de Calidad
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedDoc(null)}>
                Cerrar
              </Button>
              {contexto.puede('documentos.editar') && selectedDoc && (
                <Button
                  size="sm"
                  onClick={() => {
                    const id = selectedDoc.id
                    setSelectedDoc(null)
                    navigate(`/inicio/documentos/editar/${id}`)
                  }}
                  className="gap-1.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs"
                >
                  <PencilIcon className="h-3.5 w-3.5" />
                  Editar Documento
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={docToDelete !== null}
        onOpenChange={(open: boolean) => !open && setDocToDelete(null)}
        title="¿Desactivar documento?"
        description="El documento dejará de estar activo. Sus archivos y su registro se conservan."
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </>
  )
}
