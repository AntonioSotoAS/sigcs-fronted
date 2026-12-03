import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useFotoUsuario } from "@/modules/usuario/useFotoUsuario"
import { Separator } from "@/components/ui/separator"
import { PencilIcon, User, Mail, Phone, Briefcase, ShieldCheck, Building2, CreditCard, Calendar } from "lucide-react"
import { useNavigate } from "react-router-dom"
import type { Usuario } from "@/modules/usuario/types"

interface UsuarioDetalleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  usuario: Usuario | null
}

export function UsuarioDetalleModal({ open, onOpenChange, usuario }: UsuarioDetalleModalProps) {
  const navigate = useNavigate()
  const fotoSrc = useFotoUsuario(usuario?.id, usuario?.fotoUrl)

  if (!usuario) return null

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

  const fullName = `${usuario.nombres} ${usuario.apellidoPaterno || ''} ${usuario.apellidoMaterno || ''}`.trim()
  const username = usuario.username ? `@${usuario.username}` : (usuario.correoInstitucional ? `@${usuario.correoInstitucional.split("@")[0]}` : "")

  const handleEdit = () => {
    onOpenChange(false)
    navigate(`/inicio/usuarios/editar/${usuario.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="pb-2 border-b">
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <User className="h-5 w-5 text-brand-red" />
            Detalle del usuario
          </DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-6 py-3">
          {/* TARJETA SUPERIOR DE PERFIL */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border rounded-xl bg-gradient-to-br from-red-50/50 via-background to-muted/20">
            <Avatar className="h-20 w-20 border-2 border-brand-red/30 shadow-md shrink-0">
              {fotoSrc && <AvatarImage src={fotoSrc} alt="" className="object-cover" />}
              <AvatarFallback className="bg-red-100 text-brand-red font-bold text-lg">
                {getInitials(usuario.nombres, usuario.apellidoPaterno)}
              </AvatarFallback>
            </Avatar>

            <div className="text-center sm:text-left flex-1 min-w-0">
              <h3 className="text-lg font-bold leading-snug text-foreground break-words">{fullName}</h3>
              <p className="text-xs font-mono text-muted-foreground">{username}</p>
              <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Badge variant={usuario.activo ? "default" : "secondary"} className={usuario.activo ? "bg-emerald-600 hover:bg-emerald-700" : ""}>
                  {usuario.activo ? "Usuario Activo" : "Inactivo"}
                </Badge>
                {usuario.rol?.nombre && (
                  <Badge variant="outline" className="border-red-200 text-brand-red font-medium">
                    {usuario.rol.nombre}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* DETALLES EN GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-3 p-3 border rounded-lg bg-card">
              <CreditCard className="h-4 w-4 text-brand-red mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground font-medium">DNI</p>
                <p className="font-mono font-bold text-foreground">{usuario.dni || "—"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg bg-card">
              <Mail className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">Correo Institucional</p>
                <p className="font-medium text-foreground truncate">{usuario.correoInstitucional || "—"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg bg-card">
              <Phone className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground font-medium">Teléfono / Contacto</p>
                <p className="font-medium text-foreground">{usuario.telefono || "No especificado"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg bg-card">
              <Briefcase className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <div className="grid gap-1">
                <p className="text-xs text-muted-foreground font-medium">Cargo · Dependencia · Escalafón</p>
                <p className="font-medium text-foreground">{usuario.cargo || "Sin cargo"}</p>
                <p className="text-xs text-muted-foreground">{usuario.dependencia || "Sin dependencia"} · Escalafón {usuario.escalafon || "—"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg bg-card">
              <ShieldCheck className="h-4 w-4 text-slate-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground font-medium">Rol Asignado</p>
                <p className="font-medium text-foreground">{usuario.rol?.nombre || "—"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg bg-card sm:col-span-2">
              <Building2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">Área Perteneciente</p>
                <p className="font-medium text-foreground">{usuario.area?.nombre || "Sin área asignada"}</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button type="button" onClick={handleEdit} className="gap-2 font-semibold">
            <PencilIcon className="h-4 w-4" />
            Editar usuario
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
