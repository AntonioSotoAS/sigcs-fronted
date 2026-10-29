import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { EllipsisVerticalIcon, LogOutIcon, RefreshCwIcon, DownloadIcon } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { logout } from "@/modules/auth/store/authSlice"
import { baseApi } from "@/store/api/baseApi"
import { useGetUsuarioQuery } from "@/modules/usuario/api/usuarioApi"

export function NavUser({
  user: initialUser,
}: {
  user?: {
    name: string
    email: string
    avatar: string
    username?: string
  }
}) {
  const { isMobile } = useSidebar()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
    }
  };

  // Obtener usuario desde Redux o LocalStorage
  const reduxUser = useAppSelector((state) => state.auth.user)

  const cachedUser = (() => {
    if (reduxUser) return reduxUser
    try {
      const raw = localStorage.getItem("user") || localStorage.getItem("usuario")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  // Obtener información en tiempo real del backend si se conoce el ID
  const userId = cachedUser?.id ? Number(cachedUser.id) : 0
  const { data: freshUser } = useGetUsuarioQuery(userId, {
    skip: !userId,
  })

  const activeUser = freshUser || cachedUser

  const isSuperAdmin = (() => {
    const rolNombre = activeUser?.rol?.nombre?.toUpperCase() || "";
    return rolNombre === "SUPERADMIN";
  })();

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

  const name = activeUser?.nombres
    ? `${activeUser.nombres} ${activeUser.apellidoPaterno || ''}`.trim()
    : initialUser?.name || "Usuario SIGCS"

  const email = activeUser?.correoInstitucional || initialUser?.email || "usuario@pj.gob.pe"
  const username = activeUser?.username ? `@${activeUser.username}` : (email ? `@${email.split("@")[0]}` : "@usuario")
  const avatarUrl = activeUser?.fotoUrl ? getFullFileUrl(activeUser.fotoUrl) : (initialUser?.avatar || "")

  const getInitials = (str: string) => {
    const parts = str.trim().split(" ")
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return str.slice(0, 2).toUpperCase() || "US"
  }

  const handleCambiarUnidad = () => {
    localStorage.removeItem("active_unidad_gestion")
    navigate("/seleccionar-unidad")
  }

  const handleLogout = () => {
    localStorage.removeItem("active_unidad_gestion")
    dispatch(logout())
    dispatch(baseApi.util.resetApiState())
    navigate("/", { replace: true })
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />
            }
          >
            <Avatar className="size-8 rounded-lg border shrink-0">
              <AvatarImage src={avatarUrl} alt={name} className="object-cover" />
              <AvatarFallback className="rounded-lg bg-red-100 text-red-700 font-bold text-xs">
                {getInitials(name)}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
              <span className="truncate font-bold text-foreground">{name}</span>
              <span className="truncate text-xs text-muted-foreground font-mono">
                {username}
              </span>
            </div>
            <EllipsisVerticalIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1.5 py-2 text-left text-sm">
                  <Avatar className="size-9 rounded-lg border shrink-0">
                    <AvatarImage src={avatarUrl} alt={name} className="object-cover" />
                    <AvatarFallback className="rounded-lg bg-red-100 text-red-700 font-bold text-xs">
                      {getInitials(name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
                    <span className="truncate font-bold text-foreground">{name}</span>
                    <span className="truncate text-xs text-muted-foreground font-mono">
                      {username}
                    </span>
                    <span className="truncate text-[11px] text-slate-500">
                      {email}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {deferredPrompt && (
              <DropdownMenuItem onClick={handleInstallPWA} className="cursor-pointer font-semibold text-emerald-700 dark:text-emerald-400">
                <DownloadIcon className="mr-2 h-4 w-4" />
                Instalar Aplicación (PWA)
              </DropdownMenuItem>
            )}
            {isSuperAdmin && (
              <DropdownMenuItem onClick={handleCambiarUnidad} className="cursor-pointer font-semibold text-red-700 dark:text-red-400">
                <RefreshCwIcon className="mr-2 h-4 w-4" />
                Cambiar Unidad de Gestión
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
              <LogOutIcon className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
