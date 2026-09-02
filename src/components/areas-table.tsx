import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, Loader2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useGetAreasQuery, useDeleteAreaMutation } from "@/modules/area/api/areaApi"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

export function AreasTable() {
  const navigate = useNavigate();
  const { data: areas = [], isLoading, isError } = useGetAreasQuery();
  const [deleteArea, { isLoading: isDeleting }] = useDeleteAreaMutation();
  const [areaToDelete, setAreaToDelete] = useState<number | null>(null);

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
        <p className="text-destructive">Error al cargar áreas. Intenta nuevamente.</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {areas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                No hay áreas disponibles.
              </TableCell>
            </TableRow>
          ) : (
            areas.map((area) => (
              <TableRow key={area.id}>
                <TableCell className="font-medium">{area.id}</TableCell>
                <TableCell>{area.tipo}</TableCell>
                <TableCell>{area.nombre}</TableCell>
                <TableCell>{area.descripcion || "-"}</TableCell>
                <TableCell>
                  <Badge variant={area.activo ? "default" : "secondary"}>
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
