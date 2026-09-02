import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  EyeIcon,
  Target,
  Settings,
  Users,
  Calendar,
  ShieldCheck,
  DownloadIcon,
  BookOpen
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useNavigate } from "react-router-dom"
import { useGetUnidadesGestionQuery, useDeleteUnidadGestionMutation } from "@/modules/unidad-gestion/api/unidadGestionApi"
import { TipoGestion, type UnidadGestion } from "@/modules/unidad-gestion/types"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import toast from "react-hot-toast"

export function UnidadesGestionTable() {
  const navigate = useNavigate();
  const { data: unidades = [], isLoading } = useGetUnidadesGestionQuery();
  const [deleteUnidadGestion, { isLoading: isDeleting }] = useDeleteUnidadGestionMutation();

  const [selectedUnidad, setSelectedUnidad] = useState<UnidadGestion | null>(null);
  const [unidadToDelete, setUnidadToDelete] = useState<number | null>(null);

  const getFullFileUrl = (rawUrl: string) => {
    if (!rawUrl) return ""
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
    const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`
    return `${baseUrl}${cleanPath}`
  }

  const handleViewManual = (url: string) => {
    if (!url) return
    window.open(getFullFileUrl(url), "_blank", "noopener,noreferrer")
  }

  const handleDownloadManual = async (url: string, defaultName?: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    const fileName = defaultName || url.split("/").pop() || "manual-gestion-calidad.pdf"

    try {
      toast.loading("Iniciando descarga del Manual...", { id: "downloading-manual" })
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
      toast.success("Manual descargado con éxito", { id: "downloading-manual" })
    } catch (error) {
      console.error("Error descargando el manual:", error)
      toast.error("Error al descargar el manual", { id: "downloading-manual" })
      window.open(fullUrl, "_blank")
    }
  }

  const confirmDelete = async () => {
    if (unidadToDelete === null) return;
    try {
      await deleteUnidadGestion(unidadToDelete).unwrap();
      toast.success("Unidad de Gestión desactivada (eliminación lógica) exitosamente");
    } catch (error: any) {
      console.error("Error al eliminar la unidad de gestión:", error);
      const errorMessage = error?.data?.message || "Hubo un error al eliminar la unidad de gestión";
      toast.error(errorMessage);
    } finally {
      setUnidadToDelete(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre de la Unidad</TableHead>
              <TableHead>Año (ISO)</TableHead>
              <TableHead>Manual SGC</TableHead>
              <TableHead>Áreas Asignadas</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {unidades.map((ug) => {
              const areas = ug.areasAsignadas || [];
              const estrategicas = areas.filter(a => a.tipo === TipoGestion.ESTRATEGICO).length;
              const operativas = areas.filter(a => a.tipo === TipoGestion.OPERATIVO).length;
              const apoyo = areas.filter(a => a.tipo === TipoGestion.APOYO).length;

              return (
                <TableRow key={ug.id} className="hover:bg-muted/40 transition-colors">
                  <TableCell className="font-mono text-xs font-bold text-red-700 whitespace-nowrap">
                    {ug.codigo}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-xs text-foreground">{ug.nombre}</div>
                    {ug.alcances && ug.alcances.length > 0 && (
                      <div className="text-[10px] text-muted-foreground truncate max-w-xs mt-0.5">
                        {ug.alcances.map(a => a.servicio).join(" • ")}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-bold bg-amber-50 text-amber-700 border-amber-200">
                      <Calendar className="h-3 w-3 mr-1" />
                      ISO {ug.anioISO || new Date().getFullYear()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {ug.pathManual ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewManual(ug.pathManual!)}
                        className="h-7 px-2 text-xs font-semibold text-red-700 hover:bg-red-50 gap-1 border border-red-200"
                        title="Ver Manual General de Gestión de Calidad"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Ver Manual
                      </Button>
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">Sin manual</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {areas.length === 0 ? (
                      <span className="text-muted-foreground text-xs italic">Sin áreas</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {estrategicas > 0 && (
                          <Badge variant="secondary" className="text-[10px]">
                            {estrategicas} Estratégica(s)
                          </Badge>
                        )}
                        {operativas > 0 && (
                          <Badge className="text-[10px] bg-blue-600 hover:bg-blue-700">
                            {operativas} Operativa(s)
                          </Badge>
                        )}
                        {apoyo > 0 && (
                          <Badge variant="outline" className="text-[10px] border-orange-500 text-orange-600">
                            {apoyo} Apoyo
                          </Badge>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={ug.activo ? "default" : "secondary"} className={ug.activo ? "bg-emerald-600 hover:bg-emerald-700" : ""}>
                      {ug.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isDeleting}>
                          <span className="sr-only">Abrir menú</span>
                          <MoreHorizontalIcon className="h-4 w-4" />
                        </Button>
                      } />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setSelectedUnidad(ug)}>
                          <EyeIcon className="mr-2 h-4 w-4 text-blue-600" />
                          Ver Detalle
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(`/inicio/unidades-gestion/${ug.id}/editar`)}>
                          <PencilIcon className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                          onClick={() => setUnidadToDelete(ug.id)}
                        >
                          <Trash2Icon className="mr-2 h-4 w-4" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}

            {unidades.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No hay unidades de gestión de calidad registradas.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* CONFIRM DIALOG PARA ELIMINACIÓN LÓGICA */}
      <ConfirmDialog
        open={unidadToDelete !== null}
        onOpenChange={(open) => !open && setUnidadToDelete(null)}
        title="¿Estás seguro de eliminar esta Unidad?"
        description="Esta acción realizará una eliminación lógica marcando la Unidad de Gestión como inactiva (activo = false). ¿Deseas continuar?"
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />

      {/* MODAL DETALLE DE UNIDAD DE GESTIÓN */}
      <Dialog open={!!selectedUnidad} onOpenChange={(open) => !open && setSelectedUnidad(null)}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              {selectedUnidad?.nombre}
              <Badge variant={selectedUnidad?.activo ? "default" : "secondary"}>
                {selectedUnidad?.activo ? "Activo" : "Inactivo"}
              </Badge>
              <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                Año ISO {selectedUnidad?.anioISO || new Date().getFullYear()}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              Código: {selectedUnidad?.codigo}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-6">

            {/* SECCIÓN DESTACADA: MANUAL GENERAL DE GESTIÓN DE CALIDAD */}
            {selectedUnidad?.pathManual && (
              <div className="p-4 border rounded-xl bg-red-50/30 border-red-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-lg bg-red-700 text-white shrink-0">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-red-900">
                      Manual General de Gestión de Calidad (SGC)
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      Documento institucional cargado para el año {selectedUnidad.anioISO || new Date().getFullYear()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleViewManual(selectedUnidad.pathManual!)}
                    className="text-xs font-semibold text-red-700 hover:bg-red-100 gap-1"
                  >
                    <EyeIcon className="h-4 w-4" />
                    Ver Manual
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadManual(selectedUnidad.pathManual!)}
                    className="text-xs font-semibold border-red-300 text-red-800 hover:bg-red-50 gap-1"
                  >
                    <DownloadIcon className="h-4 w-4" />
                    Descargar
                  </Button>
                </div>
              </div>
            )}

            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-2">Descripción</h4>
              <p className="text-sm">{selectedUnidad?.descripcion || <span className="italic text-muted-foreground">Sin descripción</span>}</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-2">Alcance del SGC</h4>
              <div className="bg-muted p-4 rounded-md text-sm whitespace-pre-wrap">
                {selectedUnidad?.alcance || <span className="italic text-muted-foreground">Sin alcance general definido</span>}
              </div>
            </div>

            {/* Servicios y Alcances ISO */}
            {selectedUnidad?.alcances && selectedUnidad.alcances.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-amber-600" />
                  Servicios Incluidos en el Alcance ISO ({selectedUnidad.alcances.length})
                </h4>
                <div className="space-y-2">
                  {selectedUnidad.alcances.map((alc, index) => (
                    <div key={index} className="p-3 border rounded-lg bg-card shadow-2xs">
                      <p className="text-xs font-bold text-red-700 uppercase tracking-wide">{alc.servicio}</p>
                      {alc.descripcion && (
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{alc.descripcion}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-4">Áreas Involucradas</h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Estratégicas */}
                <div className="border border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 mb-3 font-medium">
                    <Target className="h-4 w-4" />
                    Estratégicas
                  </div>
                  <ul className="space-y-2">
                    {selectedUnidad?.areasAsignadas?.filter(a => a.tipo === TipoGestion.ESTRATEGICO).map(a => (
                      <li key={a.id} className="text-sm bg-white dark:bg-zinc-900 px-2 py-1.5 rounded border shadow-sm">
                        {a.area.nombre}
                      </li>
                    ))}
                    {(!selectedUnidad?.areasAsignadas || selectedUnidad.areasAsignadas.filter(a => a.tipo === TipoGestion.ESTRATEGICO).length === 0) && (
                      <li className="text-xs italic text-muted-foreground text-center py-2">Ninguna</li>
                    )}
                  </ul>
                </div>

                {/* Operativas */}
                <div className="border border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-3 font-medium">
                    <Settings className="h-4 w-4" />
                    Operativas
                  </div>
                  <ul className="space-y-2">
                    {selectedUnidad?.areasAsignadas?.filter(a => a.tipo === TipoGestion.OPERATIVO).map(a => (
                      <li key={a.id} className="text-sm bg-white dark:bg-zinc-900 px-2 py-1.5 rounded border shadow-sm">
                        {a.area.nombre}
                      </li>
                    ))}
                    {(!selectedUnidad?.areasAsignadas || selectedUnidad.areasAsignadas.filter(a => a.tipo === TipoGestion.OPERATIVO).length === 0) && (
                      <li className="text-xs italic text-muted-foreground text-center py-2">Ninguna</li>
                    )}
                  </ul>
                </div>

                {/* Apoyo */}
                <div className="border border-blue-200 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-950/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-3 font-medium">
                    <Users className="h-4 w-4" />
                    Apoyo
                  </div>
                  <ul className="space-y-2">
                    {selectedUnidad?.areasAsignadas?.filter(a => a.tipo === TipoGestion.APOYO).map(a => (
                      <li key={a.id} className="text-sm bg-white dark:bg-zinc-900 px-2 py-1.5 rounded border shadow-sm">
                        {a.area.nombre}
                      </li>
                    ))}
                    {(!selectedUnidad?.areasAsignadas || selectedUnidad.areasAsignadas.filter(a => a.tipo === TipoGestion.APOYO).length === 0) && (
                      <li className="text-xs italic text-muted-foreground text-center py-2">Ninguna</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
