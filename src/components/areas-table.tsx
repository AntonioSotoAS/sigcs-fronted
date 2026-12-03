import { etiquetaTipoArea } from "@/modules/area/tiposArea"
import { useLazyGetAreaQuery } from '@/modules/area/api/areaApi';
import { Input } from '@/components/ui/input';
import { gestionActivaId } from '@/modules/archivos/archivoLogic';
import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, EyeIcon, Loader2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useGetAreasQuery, useDeleteAreaMutation } from "@/modules/area/api/areaApi"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { AreaDetalleModal } from "@/components/area-detalle-modal"
import type { Area } from "@/modules/area/types"

export function AreasTable() {
  const navigate = useNavigate();
  const [buscarArea] = useLazyGetAreaQuery();
  const [buscarId, setBuscarId] = useState('');
  const { data: areas = [], isLoading, isError } = useGetAreasQuery(gestionActivaId() ?? undefined);
  const [deleteArea, { isLoading: isDeleting }] = useDeleteAreaMutation();
  const [areaToDelete, setAreaToDelete] = useState<number | null>(null);

  const [selectedAreaForDetail, setSelectedAreaForDetail] = useState<Area | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const handleOpenDetail = (area: Area) => {
    setSelectedAreaForDetail(area);
    setIsDetailOpen(true);
  }

  const confirmDelete = async () => {
    if (areaToDelete === null) return;
    try {
      await deleteArea(areaToDelete).unwrap();
      toast.success("Área eliminada exitosamente");
    } catch (error: any) {
      console.error("Error al eliminar área:", error);
      const errorMessage = error?.data?.message || "Hubo un error al eliminar el área";
      toast.error(errorMessage);
    } finally {
      setAreaToDelete(null);
    }
  }

  const consultaPorId = (<div className="p-3 flex flex-wrap items-center gap-2"><p className="text-sm">Áreas disponibles en el contexto actual.</p><Input className="w-44" type="number" min={1} value={buscarId} onChange={e => setBuscarId(e.target.value)} placeholder="Buscar por ID" /><Button variant="outline" onClick={async () => { const id = Number(buscarId); if (!Number.isSafeInteger(id) || id <= 0) { toast.error('ID inválido'); return; } try { const area = await buscarArea(id).unwrap(); handleOpenDetail(area); } catch { toast.error('No se pudo consultar el área.'); } }}>Consultar área existente</Button></div>);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 border rounded-md bg-card">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center h-64 border rounded-md bg-card">
        <div className="space-y-3">{consultaPorId}<p className="text-destructive">La API no devolvió el listado de áreas de este contexto. Puedes consultar un área existente por su ID.</p></div>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card">
      {consultaPorId}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Responsable</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead data-acciones className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {areas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="h-24 text-center">
                No hay áreas disponibles.
              </TableCell>
            </TableRow>
          ) : (
            areas.map((area) => (
              <TableRow key={area.id} className="hover:bg-muted/40 transition-colors">
                <TableCell className="font-medium font-mono">#{area.id}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-normal text-xs">
                    {etiquetaTipoArea(area.tipo)}
                  </Badge>
                </TableCell>
                <TableCell
                  className="font-semibold cursor-pointer hover:text-brand-red transition-colors"
                  onClick={() => handleOpenDetail(area)}
                >
                  {area.nombre}
                </TableCell>
                <TableCell className="text-sm">
                  {area.responsable ? (
                    <span className="font-medium">{area.responsable.nombres} {area.responsable.apellidoPaterno}</span>
                  ) : (
                    <span className="text-xs font-medium text-amber-700">Sin responsable</span>
                  )}
                </TableCell>
                <TableCell className="max-w-xs truncate text-muted-foreground">
                  {area.descripcion || "-"}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={area.activo ? "default" : "secondary"}
                    className={area.activo ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                  >
                    {area.activo ? "Activo" : "Inactivo"}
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
                      <DropdownMenuItem onClick={() => handleOpenDetail(area)}>
                        <EyeIcon className="mr-2 h-4 w-4 text-blue-600" />
                        Ver detalle
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate(`/inicio/areas/editar/${area.id}`)}>
                        <PencilIcon className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                        onClick={() => setAreaToDelete(area.id)}
                      >
                        <Trash2Icon className="mr-2 h-4 w-4" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* MODAL DETALLE DE ÁREA */}
      <AreaDetalleModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        area={selectedAreaForDetail}
      />

      <ConfirmDialog
        open={areaToDelete !== null}
        onOpenChange={(open) => !open && setAreaToDelete(null)}
        title="¿Estás seguro?"
        description="Esta acción no se puede deshacer. ¿Deseas eliminar esta área?"
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </div>
  )
}
