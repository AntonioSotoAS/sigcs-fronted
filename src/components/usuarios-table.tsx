import { useEffect, useMemo, useState } from "react"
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
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, EyeIcon, Loader2, KeyRoundIcon, SearchIcon, XIcon, IdCardIcon, MailIcon } from "lucide-react"
import { abrirCartillas } from "@/modules/usuario/cartillaAcceso"
import { Checkbox } from "@/components/ui/checkbox"
import { EnviarCartillasDialog } from "@/components/correo/EnviarCartillasDialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useGetAreasQuery } from "@/modules/area/api/areaApi"
import { useGetRolesQuery } from "@/modules/rol/api/rolApi"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useGetUsuariosQuery, useDeleteUsuarioMutation, useResetPasswordUsuarioMutation, useEnviarAccesoCorreoMutation } from "@/modules/usuario/api/usuarioApi"
import { mensajeError } from "@/lib/notify"
import { useNavigate } from "react-router-dom"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import toast from "react-hot-toast"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { UsuarioDetalleModal } from "@/components/usuario-detalle-modal"
import type { Usuario, FiltrosUsuarios } from "@/modules/usuario/types"
import { useFotoUsuario } from "@/modules/usuario/useFotoUsuario"

function FotoAvatar({ user }: { user: Usuario }) {
  const src = useFotoUsuario(user.id, user.fotoUrl)
  return src ? <AvatarImage src={src} alt="" className="object-cover" /> : null
}

export function UsuariosTable() {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState("");
  const [busquedaDebounced, setBusquedaDebounced] = useState("");
  const [areaFiltro, setAreaFiltro] = useState("todas");
  const [rolFiltro, setRolFiltro] = useState("todos");
  const [estadoFiltro, setEstadoFiltro] = useState("todos");

  useEffect(() => {
    const t = setTimeout(() => setBusquedaDebounced(busqueda), 300);
    return () => clearTimeout(t);
  }, [busqueda]);

  const filtros = useMemo<FiltrosUsuarios>(() => ({
    q: busquedaDebounced || undefined,
    areaId: areaFiltro === "todas" ? undefined : areaFiltro === "sin" ? 0 : Number(areaFiltro),
    rolId: rolFiltro === "todos" ? undefined : Number(rolFiltro),
    activo: estadoFiltro === "todos" ? undefined : estadoFiltro === "activo",
  }), [busquedaDebounced, areaFiltro, rolFiltro, estadoFiltro]);

  const hayFiltros = !!busqueda || areaFiltro !== "todas" || rolFiltro !== "todos" || estadoFiltro !== "todos";
  const limpiarFiltros = () => {
    setBusqueda(""); setBusquedaDebounced(""); setAreaFiltro("todas"); setRolFiltro("todos"); setEstadoFiltro("todos");
  };

  const { data: usuarios = [], isLoading, isFetching, isError } = useGetUsuariosQuery(filtros);
  const [enviarAcceso] = useEnviarAccesoCorreoMutation();
  // Selección de usuarios para acciones en lote (cartillas)
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set());
  const [enviarLoteOpen, setEnviarLoteOpen] = useState(false);
  const seleccionados = usuarios.filter((u) => seleccion.has(u.id));
  const todosMarcados = usuarios.length > 0 && seleccionados.length === usuarios.length;
  const alternarUno = (id: number, marcado: boolean) =>
    setSeleccion((prev) => { const n = new Set(prev); if (marcado) n.add(id); else n.delete(id); return n; });
  const alternarTodos = (marcado: boolean) => setSeleccion(marcado ? new Set(usuarios.map((u) => u.id)) : new Set());
  const enviarAccesoPorCorreo = async (u: Usuario) => {
    const t = toast.loading(`Enviando acceso a ${u.correoInstitucional}…`);
    try {
      const r = await enviarAcceso(u.id).unwrap();
      toast.success(`Correo enviado a ${r.para}`, { id: t });
    } catch (e) {
      toast.error(mensajeError(e), { id: t });
    }
  };
  const { data: areas = [] } = useGetAreasQuery();
  const { data: roles = [] } = useGetRolesQuery();
  const areasOrdenadas = useMemo(() => [...areas].sort((a, b) => a.nombre.localeCompare(b.nombre)), [areas]);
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

  const barraFiltros = (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <div className="relative flex-1 md:max-w-md">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, DNI, username, correo o cargo..."
          className="pl-9 pr-9 bg-card"
        />
        {busqueda && (
          <button
            type="button"
            onClick={() => setBusqueda("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label="Limpiar búsqueda"
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <Select value={areaFiltro} onValueChange={(v) => v != null && setAreaFiltro(v)}>
        <SelectTrigger className="w-full md:w-56 bg-card">
          <SelectValue>
            {areaFiltro === "todas" ? "Todas las áreas" : areaFiltro === "sin" ? "Sin área" : areas.find(a => String(a.id) === areaFiltro)?.nombre ?? "Área"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las áreas</SelectItem>
          <SelectItem value="sin">Sin área</SelectItem>
          {areasOrdenadas.map((a) => (
            <SelectItem key={a.id} value={String(a.id)}>{a.nombre}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={rolFiltro} onValueChange={(v) => v != null && setRolFiltro(v)}>
        <SelectTrigger className="w-full md:w-40 bg-card">
          <SelectValue>
            {rolFiltro === "todos" ? "Todos los roles" : roles.find(r => String(r.id) === rolFiltro)?.nombre ?? "Rol"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todos">Todos los roles</SelectItem>
          {roles.map((r) => (
            <SelectItem key={r.id} value={String(r.id)}>{r.nombre}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={estadoFiltro} onValueChange={(v) => v != null && setEstadoFiltro(v)}>
        <SelectTrigger className="w-full md:w-36 bg-card">
          <SelectValue>
            {estadoFiltro === "todos" ? "Todos" : estadoFiltro === "activo" ? "Activos" : "Inactivos"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todos">Todos</SelectItem>
          <SelectItem value="activo">Activos</SelectItem>
          <SelectItem value="inactivo">Inactivos</SelectItem>
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2 md:ml-auto">
        {isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        <span className="text-sm text-muted-foreground whitespace-nowrap">
          {usuarios.length} usuario{usuarios.length === 1 ? "" : "s"}
        </span>
        {usuarios.length > 0 && (
          <Button variant="outline" size="sm" className="gap-1.5"
            onClick={() => { if (!abrirCartillas(usuarios)) toast.error("Permite las ventanas emergentes para generar las cartillas.") }}>
            <IdCardIcon className="h-4 w-4" />
            Cartillas ({usuarios.length})
          </Button>
        )}
        {hayFiltros && (
          <Button variant="ghost" size="sm" onClick={limpiarFiltros} className="gap-1">
            <XIcon className="h-4 w-4" />
            Limpiar
          </Button>
        )}
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {barraFiltros}
        <div className="flex justify-center items-center h-64 border rounded-md bg-card">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-4">
        {barraFiltros}
        <div className="flex justify-center items-center h-64 border rounded-md bg-card">
          <p className="text-destructive">Error al cargar usuarios. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
    {barraFiltros}
    {seleccionados.length > 0 && (
      <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-brand-red/25 bg-red-50/50 px-3 py-2">
        <span className="text-sm font-semibold text-brand-ink">{seleccionados.length} seleccionado{seleccionados.length === 1 ? "" : "s"}</span>
        <Button size="sm" className="gap-1.5" onClick={() => setEnviarLoteOpen(true)}>
          <MailIcon className="h-4 w-4" />Enviar cartillas por correo
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5"
          onClick={() => { if (!abrirCartillas(seleccionados)) toast.error("Permite las ventanas emergentes para generar las cartillas.") }}>
          <IdCardIcon className="h-4 w-4" />Cartillas PDF
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto gap-1" onClick={() => setSeleccion(new Set())}>
          <XIcon className="h-4 w-4" />Quitar selección
        </Button>
      </div>
    )}
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox aria-label="Seleccionar todos" checked={todosMarcados}
                indeterminate={seleccionados.length > 0 && !todosMarcados}
                onCheckedChange={(v) => alternarTodos(!!v)} />
            </TableHead>
            <TableHead className="w-12">Foto</TableHead>
            <TableHead>DNI</TableHead>
            <TableHead>Username</TableHead>
            <TableHead>Nombres y apellidos</TableHead>
            <TableHead>Correo</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Área</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead data-acciones className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {usuarios.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10} className="h-24 text-center">
                {hayFiltros ? "Ningún usuario coincide con los filtros." : "No hay usuarios disponibles."}
              </TableCell>
            </TableRow>
          ) : (
            usuarios.map((user) => {
              const usernameValue = user.username || (user.correoInstitucional ? user.correoInstitucional.split("@")[0] : "-")

              return (
                <TableRow key={user.id} className="hover:bg-muted/40 transition-colors" data-state={seleccion.has(user.id) ? "selected" : undefined}>
                  <TableCell>
                    <Checkbox aria-label={`Seleccionar a ${user.nombres}`} checked={seleccion.has(user.id)}
                      onCheckedChange={(v) => alternarUno(user.id, !!v)} />
                  </TableCell>
                  <TableCell>
                    <Avatar
                      className="h-8 w-8 border cursor-pointer hover:ring-2 hover:ring-brand-red/50 transition-all"
                      onClick={() => handleOpenDetail(user)}
                    >
                      <FotoAvatar user={user} />
                      <AvatarFallback className="bg-red-50 text-brand-red font-semibold text-xs">
                        {getInitials(user.nombres, user.apellidoPaterno)}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-mono font-medium">{user.dni}</TableCell>
                  <TableCell className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {usernameValue}
                  </TableCell>
                  <TableCell className="font-semibold cursor-pointer hover:text-brand-red transition-colors" onClick={() => handleOpenDetail(user)}>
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
                        <DropdownMenuItem onClick={() => { if (!abrirCartillas([user])) toast.error("Permite las ventanas emergentes para generar la cartilla.") }}>
                          <IdCardIcon className="mr-2 h-4 w-4 text-brand-red" />
                          Cartilla de acceso (PDF)
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!user.correoInstitucional} onClick={() => void enviarAccesoPorCorreo(user)}>
                          <MailIcon className="mr-2 h-4 w-4 text-blue-600" />
                          Enviar acceso por correo
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setUsuarioToReset(user)}>
                          <KeyRoundIcon className="mr-2 h-4 w-4 text-amber-600" />
                          Resetear contraseña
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
      <EnviarCartillasDialog usuarios={seleccionados} open={enviarLoteOpen} onOpenChange={setEnviarLoteOpen}
        onTerminar={() => undefined} />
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
    </div>
  )
}
