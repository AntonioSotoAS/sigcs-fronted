import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const fakeUsers = [
  { id: 1, dni: "12345678", nombres: "Juan Carlos", apellidos: "Pérez García", correo: "juan.perez@institucion.gob.pe", rol: "Superadmin", activo: true },
  { id: 2, dni: "87654321", nombres: "María Rosa", apellidos: "López Torres", correo: "maria.lopez@institucion.gob.pe", rol: "Admin", activo: true },
  { id: 3, dni: "11223344", nombres: "Carlos Luis", apellidos: "Gómez Ruiz", correo: "carlos.gomez@institucion.gob.pe", rol: "Usuario", activo: false },
]

export function UsuariosTable() {
  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>DNI</TableHead>
            <TableHead>Nombres y Apellidos</TableHead>
            <TableHead>Correo</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fakeUsers.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">{user.dni}</TableCell>
              <TableCell>{user.nombres} {user.apellidos}</TableCell>
              <TableCell>{user.correo}</TableCell>
              <TableCell>{user.rol}</TableCell>
              <TableCell>
                <Badge variant={user.activo ? "default" : "secondary"}>
                  {user.activo ? "Activo" : "Inactivo"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Abrir menú</span>
                      <MoreHorizontalIcon className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <PencilIcon className="mr-2 h-4 w-4" />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                      <Trash2Icon className="mr-2 h-4 w-4" />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
