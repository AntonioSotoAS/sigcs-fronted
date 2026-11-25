import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  Avatar,
  AvatarFallback,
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
import { ChevronDownIcon, LogOutIcon, RefreshCwIcon, DownloadIcon } from "lucide-react"
import { sentenceCase } from "@/lib/texto"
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

  const rol = activeUser?.rol?.nombre ? sentenceCase(String(activeUser.rol.nombre)) : ""
  void avatarUrl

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
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menú de usuario"
        className="flex h-10 max-w-[240px] items-center gap-2.5 rounded-full border border-border bg-white py-1 pr-2.5 pl-1 text-left transition-colors outline-none hover:border-[#C9CDD8] hover:bg-[#F8F9FB] focus-visible:ring-3 focus-visible:ring-[rgb(167_17_0/0.25)] aria-expanded:bg-[#F8F9FB]"
      >
        <Avatar className="size-8 shrink-0 rounded-full">
          <AvatarFallback className="rounded-full bg-brand-gradient text-xs font-bold text-white">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>
        <span className="hidden min-w-0 flex-col leading-tight sm:flex">
          <span className="truncate text-[0.84rem] font-semibold text-brand-ink">{name}</span>
          <span className="truncate text-[0.72rem] text-brand-slate">{rol || username}</span>
        </span>
        <ChevronDownIcon className="hidden size-4 shrink-0 text-brand-slate sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-64" side="bottom" align="end" sideOffset={8}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex flex-col items-center gap-2 px-3 pt-4 pb-3 text-center">
              <Avatar className="size-14 rounded-full">
                <AvatarFallback className="rounded-full bg-brand-gradient text-base font-bold text-white">
                  {getInitials(name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-bold text-brand-ink">{name}</p>
                <p className="truncate text-xs text-brand-slate">{email}</p>
              </div>
              {rol && (
                <span className="rounded-[8px] bg-[#FBE9E7] px-2 py-0.5 text-[0.74rem] font-semibold text-brand-red-dark">
                  {rol}
                </span>
              )}
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {deferredPrompt && (
          <DropdownMenuItem onClick={handleInstallPWA} className="cursor-pointer">
            <DownloadIcon className="mr-2 h-4 w-4" />
            Instalar aplicación
          </DropdownMenuItem>
        )}
        {isSuperAdmin && (
          <DropdownMenuItem onClick={handleCambiarUnidad} className="cursor-pointer">
            <RefreshCwIcon className="mr-2 h-4 w-4" />
            Cambiar unidad de gestión
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onClick={handleLogout}
          className="cursor-pointer font-semibold text-brand-red focus:bg-[#FBE9E7] focus:text-brand-red-dark"
        >
          <LogOutIcon className="mr-2 h-4 w-4 text-brand-red" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
