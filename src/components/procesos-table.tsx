import { GitBranchPlusIcon, LayersIcon, RotateCcwIcon } from "lucide-react"
import { SelectBuscable } from "@/components/ui/select-buscable"
import {usePermisosGestion} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import {useArchivoAutorizado, usePdfProcedimiento} from '@/modules/archivos/useArchivoAutorizado';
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
import { useGetProcesosQuery, useDeleteProcesoMutation, useReactivarProcedimientoMutation } from "@/modules/proceso/api/procesoApi"
import toast from "react-hot-toast"
import { SelectNativo } from "@/components/ui/select-nativo"

export function ProcesosTable() {
  const navigate = useNavigate()
  const {gestionId,tienePermiso}=usePermisosGestion();
  const {descargar}=useArchivoAutorizado();

  // Estados de filtros y paginación para el backend
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState("")
  const [selectedAreaId, setSelectedAreaId] = useState<number | undefined>()
  const [estado, setEstado] = useState<"ACTIVOS" | "INACTIVOS" | "TODOS">("ACTIVOS")
  const puedeVerInactivos = tienePermiso("procedimientos.desactivar")

  const { currentData: response, isLoading, isFetching, isError } = useGetProcesosQuery({
    unidadGestionId:gestionId || undefined,
    soloPrincipales: true,
    page,
    limit,
    search: search.trim() || undefined,
    areaId: selectedAreaId,
    estado: puedeVerInactivos ? estado : "ACTIVOS",
  })

  const [deleteProceso, { isLoading: isDeleting }] = useDeleteProcesoMutation()
  const [procesoToDelete, setProcesoToDelete] = useState<number | null>(null)
  const [reactivarProceso, { isLoading: isReactivating }] = useReactivarProcedimientoMutation()
  const [procesoToReactivar, setProcesoToReactivar] = useState<number | null>(null)

  const confirmReactivar = async () => {
    if (procesoToReactivar === null) return
    try {
      await reactivarProceso(procesoToReactivar).unwrap()
      toast.success("Procedimiento reactivado")
    } catch (error: any) {
      toast.error(error?.data?.message || "No se pudo reactivar el procedimiento.")
    } finally {
      setProcesoToReactivar(null)
    }
  }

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
    setEstado("ACTIVOS")
    setPage(1)
  }

  const hasActiveFilters = Boolean(search || selectedAreaId || estado !== "ACTIVOS")

  const confirmDelete = async () => {
    if (procesoToDelete === null) return
    try {
      await deleteProceso(procesoToDelete).unwrap()
      toast.success("Procedimiento desactivado")
    } catch (error: any) {
      console.error("Error al eliminar procedimiento:", error)
      const errorMessage = error?.data?.message || "Ocurrió un error al intentar eliminar el procedimiento."
      toast.error(errorMessage)
    } finally {
      setProcesoToDelete(null)
    }
  }

  const handleViewFileUrl=(id:number)=>descargar(`/procedimiento/${id}/formatos/0`,'formato',true);
  const handleDownloadFileUrl=(id:number)=>descargar(`/procedimiento/${id}/formatos/0`,'formato');

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center py-16 gap-3 border rounded-xl bg-card shadow-2xs">
        <Loader2 className="h-8 w-8 animate-spin text-brand-red" />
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

            {puedeVerInactivos && (
              <div className="w-full md:w-44 shrink-0">
                <SelectBuscable
                  id="filtro-estado"
                  value={estado}
                  onChange={(v) => {
                    setEstado((v || "ACTIVOS") as typeof estado)
                    setPage(1)
                  }}
                  opciones={[
                    { value: "ACTIVOS", label: "Activos", icono: <span className="block size-2.5 rounded-full bg-[#16A34A]" /> },
                    { value: "INACTIVOS", label: "Inactivos", icono: <span className="block size-2.5 rounded-full bg-[#9CA3AF]" /> },
                    { value: "TODOS", label: "Todos", icono: <span className="block size-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#9CA3AF]" /> },
                  ]}
                />
              </div>
            )}

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 text-xs px-2.5 text-brand-red hover:bg-red-50 hover:text-brand-red-dark gap-1 shrink-0"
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
            <Loader2 className="h-6 w-6 animate-spin text-brand-red" />
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="font-bold text-xs w-[120px]">Código</TableHead>
              <TableHead className="font-bold text-xs">Nombre del procedimiento</TableHead>
              <TableHead className="font-bold text-xs">Unidad de gestión</TableHead>
              <TableHead className="font-bold text-xs">Versión</TableHead>
              <TableHead className="font-bold text-xs">Formatos</TableHead>
              <TableHead className="font-bold text-xs">Área</TableHead>
              <TableHead className="font-bold text-xs">Responsable</TableHead>
              <TableHead className="font-bold text-xs">Estado</TableHead>
              <TableHead data-acciones className="w-[100px] text-right">Acciones</TableHead>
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
                <TableRow key={proceso.id} className={`group hover:bg-muted/30 transition-colors ${proceso.activo ? "" : "bg-muted/20 [&>td:not(:last-child)]:opacity-60"}`}>
                  <TableCell className="font-mono text-xs font-bold text-brand-red">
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
                    className="font-semibold text-xs text-foreground cursor-pointer hover:text-brand-red transition-colors"
                    onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}
                  >
                    {proceso.nombre}
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline" className="font-mono text-[10px] bg-red-50 text-brand-red border-red-200">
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
                          Vigente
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
                    <div className="flex items-center justify-end gap-1.5">
                      {!proceso.activo ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1 text-[#15803D] border-[#BBF7D0] hover:bg-[#F0FDF4] hover:text-[#15803D]"
                          disabled={isReactivating || !puedeVerInactivos}
                          onClick={() => setProcesoToReactivar(proceso.id)}
                        >
                          <RotateCcwIcon className="h-3.5 w-3.5" />
                          Reactivar
                        </Button>
                      ) : (<>
                      {tienePermiso('procedimientos.editar') ? (
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => navigate(`/inicio/procesos/editar/${proceso.id}`)}>
                          <PencilIcon className="h-3.5 w-3.5" />
                          Editar
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}>
                          <EyeIcon className="h-3.5 w-3.5" />
                          Ver
                        </Button>
                      )}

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
                            <EyeIcon className="mr-2 h-4 w-4 text-brand-red" />
                            Ver detalle
                          </DropdownMenuItem>
                          {tienePermiso('procedimientos.crear') && (
                            <DropdownMenuItem onClick={() => navigate(`/inicio/procesos/nueva-version/${proceso.id}`)}>
                              <GitBranchPlusIcon className="mr-2 h-4 w-4" />
                              Nueva versión
                            </DropdownMenuItem>
                          )}
                          {tienePermiso('procedimientos.editar') && (
                            <DropdownMenuItem onClick={() => navigate(`/inicio/procesos/editar/${proceso.id}#formatos-digitales`)}>
                              <LayersIcon className="mr-2 h-4 w-4" />
                              Formatos digitales
                            </DropdownMenuItem>
                          )}
                          {proceso.pathFormatos && proceso.pathFormatos.length > 0 && (
                            <>
                              <DropdownMenuItem onClick={() => handleViewFileUrl(proceso.id)}>
                                <Paperclip className="mr-2 h-4 w-4 text-primary" />
                                Ver primer formato
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDownloadFileUrl(proceso.id)}>
                                <DownloadIcon className="mr-2 h-4 w-4 text-primary" />
                                Descargar primer formato
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            disabled={!tienePermiso('procedimientos.desactivar')} onClick={() => setProcesoToDelete(proceso.id)}
                          >
                            <Trash2Icon className="mr-2 h-4 w-4" />
                            Desactivar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      </>)}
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
            <SelectNativo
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
            </SelectNativo>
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
        description="El procedimiento dejará de mostrarse en la biblioteca. Podrás reactivarlo desde el filtro «Inactivos»."
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />

      <ConfirmDialog
        open={procesoToReactivar !== null}
        onOpenChange={(open: boolean) => !open && setProcesoToReactivar(null)}
        title="¿Reactivar procedimiento?"
        description="Volverá a estar disponible en la biblioteca. Si no hay otra versión vigente de este código, esta pasará a ser la vigente."
        onConfirm={confirmReactivar}
        isLoading={isReactivating}
      />
    </>
  )
}
