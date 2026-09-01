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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ConfirmDialog } from "@/components/confirm-dialog"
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
  Building2
} from "lucide-react"
import { useGetProcesosQuery, useDeleteProcesoMutation } from "@/modules/proceso/api/procesoApi"
import toast from "react-hot-toast"

export function ProcesosTable() {
  const navigate = useNavigate()
  const { data: procesos = [], isLoading, isError } = useGetProcesosQuery()
  const [deleteProceso, { isLoading: isDeleting }] = useDeleteProcesoMutation()

  const [procesoToDelete, setProcesoToDelete] = useState<number | null>(null)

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

  const handleViewFileUrl = (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    window.open(fullUrl, "_blank", "noopener,noreferrer")
  }

  const handleDownloadFileUrl = async (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    const fileName = url.split("/").pop() || "formato-descargado"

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

  const confirmDelete = async () => {
    if (procesoToDelete === null) return
    try {
      await deleteProceso(procesoToDelete).unwrap()
      toast.success("Procedimiento eliminado exitosamente")
    } catch (error: any) {
      console.error("Error al eliminar procedimiento:", error)
      const errorMessage = error?.data?.message || "Hubo un error al eliminar el procedimiento"
      toast.error(errorMessage)
    } finally {
      setProcesoToDelete(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 border rounded-md bg-card">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center h-64 border rounded-md bg-card">
        <p className="text-destructive">Error al cargar los procedimientos. Intenta nuevamente.</p>
      </div>
    )
  }

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Nombre del Procedimiento</TableHead>
            <TableHead>Unidad de Gestión</TableHead>
            <TableHead>Versión</TableHead>
            <TableHead>Formatos</TableHead>
            <TableHead>Área</TableHead>
            <TableHead>Responsable</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {procesos.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                No hay procedimientos registrados para esta unidad de gestión.
              </TableCell>
            </TableRow>
          ) : (
            procesos.map((proceso) => (
              <TableRow key={proceso.id} className="group">
                <TableCell className="font-mono text-sm font-bold text-red-700">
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
                  className="font-medium cursor-pointer hover:text-red-700 transition-colors"
                  onClick={() => navigate(`/inicio/procesos/detalle/${proceso.id}`)}
                >
                  {proceso.nombre}
                </TableCell>

                <TableCell>
                  <Badge variant="outline" className="font-mono text-xs bg-red-50 text-red-700 border-red-200">
                    <Building2 className="h-3 w-3 mr-1 shrink-0" />
                    {activeUnidad?.nombre || "Gestión de Calidad"}
                  </Badge>
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted font-semibold">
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
                    <Badge variant="secondary" className="gap-1 font-mono text-xs font-normal">
                      <Paperclip className="h-3 w-3 text-primary" />
                      {proceso.pathFormatos.length} formato(s)
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-sm text-muted-foreground">
                  {proceso.area?.nombre ?? "—"}
                </TableCell>

                <TableCell className="text-sm">
                  {proceso.responsable?.nombres
                    ? `${proceso.responsable.nombres} ${proceso.responsable.apellidoPaterno || ''}`
                    : (proceso.responsable as any) ?? "—"}
                </TableCell>

                <TableCell>
                  <Badge variant={proceso.activo ? "default" : "secondary"}>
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
                        className="h-8 w-8 p-0 border rounded-md flex items-center justify-center hover:bg-muted"
                        disabled={isDeleting}
                      >
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontalIcon className="h-4 w-4" />
                      </DropdownMenuTrigger>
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

      {/* DIÁLOGO DE CONFIRMACIÓN DE ELIMINACIÓN */}
      <ConfirmDialog
        open={procesoToDelete !== null}
        onOpenChange={(open: boolean) => !open && setProcesoToDelete(null)}
        title="¿Estás seguro?"
        description="Esta acción no se puede deshacer. ¿Deseas eliminar este proceso?"
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </div>
  )
}
