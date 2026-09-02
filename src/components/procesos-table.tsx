import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { AreaCombobox } from "@/components/area-combobox"
import {
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  EyeIcon,
  Loader2,
  Paperclip,
  Star,
  DownloadIcon,
  ExternalLink,
  Building2,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from "lucide-react"
import { useGetProcesosQuery, useDeleteProcesoMutation } from "@/modules/proceso/api/procesoApi"
import toast from "react-hot-toast"

export function ProcesosTable() {
  const navigate = useNavigate()

  // Estados de filtros y paginación para el backend
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState("")
  const [selectedAreaId, setSelectedAreaId] = useState<number | undefined>()

  const { data: response, isLoading, isFetching, isError } = useGetProcesosQuery({
    page,
    limit,
    search: search.trim() || undefined,
    areaId: selectedAreaId,
  })

  const [deleteProceso, { isLoading: isDeleting }] = useDeleteProcesoMutation()
  const [procesoToDelete, setProcesoToDelete] = useState<number | null>(null)

  const procesos = Array.isArray(response) ? response : (response?.items || [])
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
    setSelectedAreaId(undefined)
    setPage(1)
  }

  const hasActiveFilters = Boolean(search || selectedAreaId)

  const confirmDelete = async () => {
    if (procesoToDelete === null) return
    try {
      await deleteProceso(procesoToDelete).unwrap()
      toast.success("Procedimiento eliminado con éxito")
    } catch (error: any) {
      console.error("Error al eliminar procedimiento:", error)
      const errorMessage = error?.data?.message || "Ocurrió un error al intentar eliminar el procedimiento."
      toast.error(errorMessage)
    } finally {
      setProcesoToDelete(null)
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
    const name = fileName || url.split("/").pop() || "formato"
    try {
      toast.loading("Iniciando descarga...", { id: "downloading-proc" })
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
      toast.success("Descarga completada", { id: "downloading-proc" })
    } catch {
      const a = document.createElement("a")
      a.href = fullUrl
      a.download = name
      a.target = "_blank"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      toast.success("Abriendo formato", { id: "downloading-proc" })
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center py-16 gap-3 border rounded-xl bg-card shadow-2xs">
        <Loader2 className="h-8 w-8 animate-spin text-red-700" />
        <p className="text-sm font-medium text-muted-foreground">Cargando procedimientos de gestión...</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-8 text-center border rounded-xl bg-destructive/10 text-destructive space-y-2">
        <p className="font-bold text-base">Error al cargar procedimientos</p>
        <p className="text-xs text-muted-foreground">Ocurrió un inconveniente al conectar con el servidor.</p>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <>
      {/* BARRA DE FILTROS Y BÚSQUEDA DEL SERVIDOR */}
      <div className="p-4 border rounded-xl bg-card shadow-2xs space-y-3 mb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* BUSCADOR POR CÓDIGO O NOMBRE */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar por código o nombre de procedimiento..."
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

          {/* FILTRO POR ÁREA */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="w-full md:w-64">
              <AreaCombobox
                value={selectedAreaId}
                onChange={(val) => {
                  setSelectedAreaId(val)
                  setPage(1)
                }}
              />
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 text-xs px-2.5 text-red-700 hover:bg-red-50 hover:text-red-800 gap-1 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                Limpiar
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* TABLA DE PROCEDIMIENTOS CON PAGINACIÓN DESDE EL BACKEND */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-2xs relative">
        {isFetching && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-2xs z-10 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-red-700" />
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="font-bold text-xs w-[120px]">Código</TableHead>
              <TableHead className="font-bold text-xs">Nombre del Procedimiento</TableHead>
              <TableHead className="font-bold text-xs">Unidad de Gestión</TableHead>
              <TableHead className="font-bold text-xs">Versión</TableHead>
              <TableHead className="font-bold text-xs">Formatos</TableHead>
              <TableHead className="font-bold text-xs">Área</TableHead>
              <TableHead className="font-bold text-xs">Responsable</TableHead>
              <TableHead className="font-bold text-xs">Estado</TableHead>
              <TableHead className="w-[100px] text-right font-bold text-xs">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {procesos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-32 text-center text-muted-foreground text-xs">
                  {hasActiveFilters
                    ? "No se encontraron procedimientos con los filtros seleccionados."
                    : "No hay procedimientos registrados en el sistema."}
                </TableCell>
              </TableRow>
            ) : (
              procesos.map((proceso: any) => (
                <TableRow key={proceso.id} className="group hover:bg-muted/30 transition-colors">
                  <TableCell className="font-mono text-xs font-bold text-red-700">
                    <span
                      onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}
                      className="cursor-pointer hover:underline flex items-center gap-1"
                      title="Ver página de detalle"
                    >
                      {proceso.codigo}
                      <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </TableCell>

                  <TableCell
                    className="font-semibold text-xs text-foreground cursor-pointer hover:text-red-700 transition-colors"
                    onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}
                  >
                    {proceso.nombre}
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline" className="font-mono text-[10px] bg-red-50 text-red-700 border-red-200">
                      <Building2 className="h-3 w-3 mr-1 shrink-0" />
                      {activeUnidad?.nombre || "Gestión de Calidad"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-muted font-semibold">
                        v{proceso.version || "1.0"}
                      </span>
                      {proceso.esPrincipal && (
                        <Badge variant="outline" className="text-[10px] border-primary text-primary font-semibold gap-1">
                          <Star className="h-2.5 w-2.5 fill-primary" />
                          Principal
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    {proceso.pathFormatos && proceso.pathFormatos.length > 0 ? (
                      <Badge variant="secondary" className="gap-1 font-mono text-[10px] font-normal">
                        <Paperclip className="h-3 w-3 text-primary" />
                        {proceso.pathFormatos.length} formato(s)
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground">
                    {proceso.area?.nombre ?? "—"}
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground">
                    {proceso.responsable?.nombres
                      ? `${proceso.responsable.nombres} ${proceso.responsable.apellidoPaterno || ''}`
                      : (proceso.responsable as any) ?? "—"}
                  </TableCell>

                  <TableCell>
                    <Badge variant={proceso.activo ? "default" : "secondary"} className="text-[10px]">
                      {proceso.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}
                        title="Ver Detalle Completo"
                        className="h-8 w-8 text-slate-700 hover:text-red-700 hover:bg-red-50"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button variant="ghost" size="icon" className="h-8 w-8 p-0 border rounded-md flex items-center justify-center hover:bg-muted" disabled={isDeleting}>
                              <MoreHorizontalIcon className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}>
                            <EyeIcon className="mr-2 h-4 w-4 text-red-700" />
                            Ver Detalle Completo
                          </DropdownMenuItem>
                          {proceso.pathFormatos && proceso.pathFormatos.length > 0 && (
                            <>
                              <DropdownMenuItem onClick={() => handleViewFileUrl(proceso.pathFormatos![0])}>
                                <Paperclip className="mr-2 h-4 w-4 text-primary" />
                                Ver primer formato
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDownloadFileUrl(proceso.pathFormatos![0])}>
                                <DownloadIcon className="mr-2 h-4 w-4 text-primary" />
                                Descargar primer formato
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem onClick={() => navigate(`/inicio/procesos/editar/${proceso.id}`)}>
                            <PencilIcon className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onClick={() => setProcesoToDelete(proceso.id)}
                          >
                            <Trash2Icon className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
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
            <span className="ml-2 font-medium">Total: <strong>{total}</strong> procedimientos</span>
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

      {/* DIÁLOGO DE CONFIRMACIÓN DE ELIMINACIÓN */}
      <ConfirmDialog
        open={procesoToDelete !== null}
        onOpenChange={(open: boolean) => !open && setProcesoToDelete(null)}
        title="¿Estás seguro?"
        description="Esta acción no se puede deshacer. ¿Deseas eliminar este procedimiento?"
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </>
  )
}
