import { useState } from "react"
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

  // Estados de filtros y paginación para el backend
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState("")
  const [fechaInicio, setFechaInicio] = useState("")
  const [fechaFin, setFechaFin] = useState("")

  // Consulta RTK Query al Backend con parámetros de paginación y fechas
  const { data: response, isLoading, isFetching, isError } = useGetDocumentosQuery({
    page,
    limit,
    search: search.trim() || undefined,
    fechaInicio: fechaInicio || undefined,
    fechaFin: fechaFin || undefined,
  })

  const [deleteDocumento, { isLoading: isDeleting }] = useDeleteDocumentoMutation()

  const [selectedDoc, setSelectedDoc] = useState<Documento | null>(null)
  const [docToDelete, setDocToDelete] = useState<number | null>(null)

  // Extraer datos del response (soporta objeto paginado { items, total, totalPages } o array tradicional)
  const documentos = Array.isArray(response) ? response : (response?.items || [])
  const total = Array.isArray(response) ? response.length : (response?.total || 0)
  const totalPages = Array.isArray(response) ? 1 : (response?.totalPages || 1)

  const activeUnidad = (() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  const handleClearFilters = () => {
    setSearch("")
    setFechaInicio("")
    setFechaFin("")
    setPage(1)
  }

  const hasActiveFilters = Boolean(search || fechaInicio || fechaFin)

  const confirmDelete = async () => {
    if (docToDelete === null) return
    try {
      await deleteDocumento(docToDelete).unwrap()
      toast.success("Documento eliminado exitosamente")
    } catch (error: any) {
      console.error("Error al eliminar documento:", error)
      const errorMessage = error?.data?.message || "Hubo un error al eliminar el documento"
      toast.error(errorMessage)
    } finally {
      setDocToDelete(null)
    }
  }

  const getFullUrl = (url: string) => {
    if (!url) return ""
    if (url.startsWith("http://") || url.startsWith("https://")) return url
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
    const cleanPath = url.startsWith("/") ? url : `/${url}`
    return `${baseUrl}${cleanPath}`
  }

  const handleViewFileUrl = (url: string) => {
    window.open(getFullUrl(url), "_blank")
  }

  const handleDownloadFileUrl = async (url: string, fileName?: string) => {
    const fullUrl = getFullUrl(url)
    const name = fileName || url.split("/").pop() || "documento"
    try {
      toast.loading("Iniciando descarga...", { id: "downloading" })
      const res = await fetch(fullUrl)
      if (!res.ok) throw new Error("Error en servidor")
      const blob = await res.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      a.download = name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(blobUrl)
      toast.success("Descarga iniciada", { id: "downloading" })
    } catch {
      const a = document.createElement("a")
      a.href = fullUrl
      a.download = name
      a.target = "_blank"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      toast.success("Abriendo archivo", { id: "downloading" })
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 border rounded-xl bg-card shadow-2xs">
        <Loader2 className="h-8 w-8 animate-spin text-red-700" />
        <p className="text-sm font-medium text-muted-foreground">Cargando documentos normativos...</p>
      </div>
    )
  }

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
                const firstUrl = doc.pathArchivos?.[0] || doc.archivoUrl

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
                            <DropdownMenuItem onClick={() => handleViewFileUrl(firstUrl)} className="cursor-pointer gap-2">
                              <FileText className="h-4 w-4 text-red-700" />
                              Ver Archivo
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => navigate(`/inicio/documentos/${doc.id}/editar`)} className="cursor-pointer gap-2">
                            <PencilIcon className="h-4 w-4 text-muted-foreground" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDocToDelete(doc.id)}
                            className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                          >
                            <Trash2Icon className="h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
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
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center font-mono text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold">
                {selectedDoc?.codigo}
              </span>
              {selectedDoc?.tipoDocumento?.nombre && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium border">
                  {selectedDoc.tipoDocumento.nombre}
                </span>
              )}
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
              {selectedDoc?.nombre}
            </DialogTitle>
            {selectedDoc?.fechaDocumento && (
              <DialogDescription className="flex items-center gap-1.5 text-xs text-muted-foreground pt-0.5">
                <Calendar className="h-3.5 w-3.5" />
                <span>Fecha del documento: {String(selectedDoc.fechaDocumento).split("T")[0]}</span>
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="space-y-4 py-1">
            {selectedDoc?.descripcion && (
              <div className="p-3.5 rounded-xl bg-muted/30 border text-xs leading-relaxed text-muted-foreground flex gap-2.5 items-start">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-0.5">Descripción</p>
                  <p>{selectedDoc.descripcion}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 bg-muted/30 border rounded-xl text-sm">
              <div className="flex items-start gap-2.5">
                <Building2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Unidad de Gestión de Calidad</p>
                  <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm">{selectedDoc?.unidadGestion || activeUnidad?.nombre || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Layers className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Área</p>
                  <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm">{selectedDoc?.area?.nombre || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <GitBranch className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Proceso Relacionado</p>
                  <p className="font-semibold text-primary mt-0.5 text-xs sm:text-sm">{selectedDoc?.procedimiento?.nombre || selectedDoc?.proceso?.nombre || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <UserCheck className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Responsable</p>
                  <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm">
                    {selectedDoc?.responsable?.nombres
                      ? `${selectedDoc.responsable.nombres} ${selectedDoc.responsable.apellidoPaterno || ''}`.trim()
                      : "—"}
                  </p>
                </div>
              </div>
            </div>

            {((selectedDoc?.pathArchivos && selectedDoc.pathArchivos.length > 0) || selectedDoc?.archivoUrl) && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Archivos adjuntos ({(selectedDoc?.pathArchivos?.length || 1)})
                  </p>
                </div>
                <div className="space-y-2">
                  {(selectedDoc?.pathArchivos && selectedDoc.pathArchivos.length > 0
                    ? selectedDoc.pathArchivos
                    : [selectedDoc!.archivoUrl!]
                  ).map((url, idx) => {
                    const fileConfig = getFileConfig(url, selectedDoc?.archivoNombre)
                    const IconComponent = fileConfig.icon

                    return (
                      <div
                        key={idx}
                        className="p-3 border rounded-xl bg-card hover:bg-accent/40 transition-colors flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 overflow-hidden min-w-0">
                          <div className={`p-2 rounded-lg border flex items-center justify-center shrink-0 ${fileConfig.badgeStyle}`}>
                            <IconComponent className={`h-4 w-4 ${fileConfig.iconColor}`} />
                          </div>
                          <div className="truncate min-w-0">
                            <p className="text-xs font-bold text-foreground truncate" title={fileConfig.displayName}>
                              {fileConfig.displayName}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono truncate" title={url}>
                              {url}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs px-3 gap-1.5 shadow-2xs hover:bg-accent"
                            onClick={() => handleViewFileUrl(url)}
                          >
                            <EyeIcon className="h-3.5 w-3.5 text-primary" />
                            Ver
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            className="h-8 text-xs px-3 gap-1.5 shadow-xs"
                            onClick={() => handleDownloadFileUrl(url, fileConfig.displayName)}
                          >
                            <DownloadIcon className="h-3.5 w-3.5" />
                            Descargar
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="-mx-6 -mb-6 mt-4 px-6 py-3.5 bg-muted/40 border-t flex justify-end rounded-b-xl">
            <Button variant="outline" className="h-8 text-xs px-4" onClick={() => setSelectedDoc(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={docToDelete !== null}
        onOpenChange={(open: boolean) => !open && setDocToDelete(null)}
        title="¿Eliminar documento?"
        description="Esta acción eliminará el documento del sistema."
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </>
  )
}
