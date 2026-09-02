import { useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, EyeIcon, Loader2, KeyRoundIcon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useGetUsuariosQuery, useDeleteUsuarioMutation, useResetPasswordUsuarioMutation } from "@/modules/usuario/api/usuarioApi"
import { useNavigate } from "react-router-dom"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import toast from "react-hot-toast"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { UsuarioDetalleModal } from "@/components/usuario-detalle-modal"
import type { Usuario } from "@/modules/usuario/types"

export function UsuariosTable() {
  const navigate = useNavigate();
  const { data: usuarios = [], isLoading, isError } = useGetUsuariosQuery();
  const [deleteUsuario, { isLoading: isDeleting }] = useDeleteUsuarioMutation();
  const [resetPassword, { isLoading: isResetting }] = useResetPasswordUsuarioMutation();

  const [usuarioToDelete, setUsuarioToDelete] = useState<number | null>(null);
  const [usuarioToReset, setUsuarioToReset] = useState<Usuario | null>(null);
  const [selectedUsuarioForDetail, setSelectedUsuarioForDetail] = useState<Usuario | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const getFullFileUrl = (path?: string) => {
    if (!path) return ""
    if (path.startsWith("http://") || path.startsWith("https://")) return path
    let envUrl = import.meta.env.VITE_API_URL
    if (!envUrl) {
      const protocol = window.location.protocol
      const hostname = window.location.hostname
      envUrl = `${protocol}//${hostname}:3000`
    }
    const baseUrl = envUrl.replace(/\/api\/?$/, "").replace(/\/+$/, "")
    const cleanPath = path.startsWith("/") ? path : `/${path}`
    return `${baseUrl}${cleanPath}`
  }

  const getInitials = (nombres?: string, paterno?: string) => {
    const n = nombres ? nombres.charAt(0) : ""
    const p = paterno ? paterno.charAt(0) : ""
    return (n + p).toUpperCase() || "US"
  }

  const handleOpenDetail = (user: Usuario) => {
    setSelectedUsuarioForDetail(user);
    setIsDetailOpen(true);
  }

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

  const confirmResetPassword = async () => {
    if (!usuarioToReset) return;
    try {
      await resetPassword(usuarioToReset.id).unwrap();
      toast.success(`La contraseña se ha reseteado al número de DNI (${usuarioToReset.dni}) exitosamente.`);
    } catch (error: any) {
      console.error("Error al resetear contraseña:", error);
      const errorMessage = error?.data?.message || "Hubo un error al resetear la contraseña";
      toast.error(errorMessage);
    } finally {
      setUsuarioToReset(null);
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
            <TableHead className="w-12">Foto</TableHead>
            <TableHead>DNI</TableHead>
            <TableHead>Username</TableHead>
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
              <TableCell colSpan={9} className="h-24 text-center">
                No hay usuarios disponibles.
              </TableCell>
            </TableRow>
          ) : (
            usuarios.map((user) => {
              const usernameValue = user.username || (user.correoInstitucional ? user.correoInstitucional.split("@")[0] : "-")

              return (
                <TableRow key={user.id} className="hover:bg-muted/40 transition-colors">
                  <TableCell>
                    <Avatar
                      className="h-8 w-8 border cursor-pointer hover:ring-2 hover:ring-red-700/50 transition-all"
                      onClick={() => handleOpenDetail(user)}
                    >
                      <AvatarImage src={getFullFileUrl(user.fotoUrl)} alt={user.nombres} className="object-cover" />
                      <AvatarFallback className="bg-red-50 text-red-700 font-semibold text-xs">
                        {getInitials(user.nombres, user.apellidoPaterno)}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-mono font-medium">{user.dni}</TableCell>
                  <TableCell className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {usernameValue}
                  </TableCell>
                  <TableCell className="font-semibold cursor-pointer hover:text-red-700 transition-colors" onClick={() => handleOpenDetail(user)}>
                    {user.nombres} {user.apellidoPaterno} {user.apellidoMaterno}
                  </TableCell>
                  <TableCell>{user.correoInstitucional}</TableCell>
                  <TableCell>{user.rol?.nombre}</TableCell>
                  <TableCell>{user.area?.nombre || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={user.activo ? "default" : "secondary"} className={user.activo ? "bg-emerald-600 hover:bg-emerald-700" : ""}>
                      {user.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isDeleting || isResetting}>
                          <span className="sr-only">Abrir menú</span>
                          <MoreHorizontalIcon className="h-4 w-4" />
                        </Button>
                      } />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleOpenDetail(user)}>
                          <EyeIcon className="mr-2 h-4 w-4 text-blue-600" />
                          Ver detalle
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(`/inicio/usuarios/editar/${user.id}`)}>
                          <PencilIcon className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setUsuarioToReset(user)}>
                          <KeyRoundIcon className="mr-2 h-4 w-4 text-amber-600" />
                          Resetear Contraseña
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
              )
            })
          )}
        </TableBody>
      </Table>

      {/* MODAL DETALLE USUARIO */}
      <UsuarioDetalleModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        usuario={selectedUsuarioForDetail}
      />

      <ConfirmDialog
        open={usuarioToReset !== null}
        onOpenChange={(open) => !open && setUsuarioToReset(null)}
        title="Resetear Contraseña"
        description={`¿Deseas resetear la contraseña del usuario ${usuarioToReset?.nombres} ${usuarioToReset?.apellidoPaterno}? La nueva contraseña será su número de DNI (${usuarioToReset?.dni}).`}
        onConfirm={confirmResetPassword}
        isLoading={isResetting}
      />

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
