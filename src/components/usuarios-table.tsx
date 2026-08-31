import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, Loader2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useGetUsuariosQuery, useDeleteUsuarioMutation } from "@/modules/usuario/api/usuarioApi"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

export function UsuariosTable() {
  const navigate = useNavigate();
  const { data: usuarios = [], isLoading, isError } = useGetUsuariosQuery();
  const [deleteUsuario, { isLoading: isDeleting }] = useDeleteUsuarioMutation();
  const [usuarioToDelete, setUsuarioToDelete] = useState<number | null>(null);

  const confirmDelete = async () => {
    if (usuarioToDelete === null) return;
    try {
      await deleteUsuario(usuarioToDelete).unwrap();
      toast.success("Usuario eliminado exitosamente");
    } catch (error: any) {
      console.error("Error al eliminar usuario:", error);
      const errorMessage = error?.data?.message || "Hubo un error al eliminar el usuario";
      toast.error(errorMessage);
    } finally {
      setUsuarioToDelete(null);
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
        <p className="text-destructive">Error al cargar usuarios. Intenta nuevamente.</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>DNI</TableHead>
            <TableHead>Nombres y Apellidos</TableHead>
            <TableHead>Correo</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Área</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {usuarios.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="h-24 text-center">
                No hay usuarios disponibles.
              </TableCell>
            </TableRow>
          ) : (
            usuarios.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.dni}</TableCell>
                <TableCell>{user.nombres} {user.apellidoPaterno} {user.apellidoMaterno}</TableCell>
                <TableCell>{user.correoInstitucional}</TableCell>
                <TableCell>{user.rol?.nombre}</TableCell>
                <TableCell>{user.area?.nombre || "-"}</TableCell>
                <TableCell>
                  <Badge variant={user.activo ? "default" : "secondary"}>
                    {user.activo ? "Activo" : "Inactivo"}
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
                      <DropdownMenuItem onClick={() => navigate(`/dashboard/usuarios/editar/${user.id}`)}>
                        <PencilIcon className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                        onClick={() => setUsuarioToDelete(user.id)}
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
        open={usuarioToDelete !== null}
        onOpenChange={(open) => !open && setUsuarioToDelete(null)}
        title="¿Estás seguro?"
        description="Esta acción no se puede deshacer. ¿Deseas eliminar este usuario?"
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </div>
  )
}
