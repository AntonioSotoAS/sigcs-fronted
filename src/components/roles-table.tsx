import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const fakeRoles = [
  { id: 1, nombre: "SUPERADMIN", descripcion: "Control total del sistema", activo: true },
  { id: 2, nombre: "ADMIN", descripcion: "Administrador de usuarios y reportes", activo: true },
  { id: 3, nombre: "AUDITOR", descripcion: "Solo lectura de auditoría", activo: true },
  { id: 4, nombre: "USUARIO", descripcion: "Acceso básico", activo: false },
]

export function RolesTable() {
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
          {fakeRoles.map((rol) => (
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
