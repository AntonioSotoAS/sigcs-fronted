import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, Loader2, ShieldCheck } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useGetRolesQuery, useDeleteRolMutation } from "@/modules/rol/api/rolApi"
import { useState } from "react"
import toast from "react-hot-toast"
import { useNavigate } from "react-router-dom"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

export function RolesTable() {
  const navigate = useNavigate();
  const { data: roles = [], isLoading, isError } = useGetRolesQuery();
  const [deleteRol, { isLoading: isDeleting }] = useDeleteRolMutation();

  const [roleToDelete, setRoleToDelete] = useState<number | null>(null);

  const confirmDelete = async () => {
    if (roleToDelete === null) return;
    try {
      await deleteRol(roleToDelete).unwrap();
      toast.success("Rol eliminado exitosamente");
    } catch (error) {
      console.error("Error al eliminar rol:", error);
      toast.error("Hubo un error al eliminar el rol");
    } finally {
      setRoleToDelete(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-8 text-center text-destructive">
        Error al cargar los roles.
      </div>
    )
  }

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center">
                No hay roles disponibles.
              </TableCell>
            </TableRow>
          ) : (
            roles.map((rol) => (
              <TableRow key={rol.id}>
                <TableCell className="font-medium">{rol.id}</TableCell>
                <TableCell>{rol.nombre}</TableCell>
                <TableCell>{rol.descripcion}</TableCell>
                <TableCell>
                  <Badge variant={rol.activo ? "default" : "secondary"}>
                    {rol.activo ? "Activo" : "Inactivo"}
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
                      <DropdownMenuItem onClick={() => navigate(`/inicio/roles/editar/${rol.id}`)}>
                        <PencilIcon className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate(`/inicio/roles-vista?rolId=${rol.id}`)}>
                        <ShieldCheck className="mr-2 h-4 w-4 text-red-700" />
                        Asignar Vistas
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                        onClick={() => setRoleToDelete(rol.id)}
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
        open={roleToDelete !== null}
        onOpenChange={(open) => !open && setRoleToDelete(null)}
        title="¿Estás seguro?"
        description="Esta acción no se puede deshacer. ¿Deseas eliminar este rol?"
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </div>
  )
}

