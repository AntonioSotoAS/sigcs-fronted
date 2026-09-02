import * as React from "react"
import { NavMain, type NavGroup } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import { UnidadGestionSwitcher } from "./unidad-gestion-switcher"
import {
  LayoutDashboardIcon,
  ListIcon,
  UsersIcon,
  ShieldCheck,
  GitBranchIcon,
  FileTextIcon,
  FileTypeIcon,
  CalendarClock,
  CheckSquare,
  Building2,
  HistoryIcon,
  LayersIcon,
} from "lucide-react"
import { useAppSelector } from "@/store/hooks"

const navGroups: NavGroup[] = [
  {
    items: [
      {
        title: "Inicio",
        url: "/inicio",
        icon: <LayoutDashboardIcon className="h-4 w-4 shrink-0" />,
      },
      {
        title: "Estructura por Áreas",
        url: "/inicio/estructura-areas",
        icon: <LayersIcon className="h-4 w-4 shrink-0 text-red-700" />,
      },
      {
        title: "Procedimientos",
        url: "/inicio/procesos",
        icon: <GitBranchIcon className="h-4 w-4 shrink-0 text-amber-700" />,
      },
      {
        title: "Documentos",
        url: "/inicio/documentos",
        icon: <FileTextIcon className="h-4 w-4 shrink-0 text-blue-600" />,
      },
      {
        title: "Cronogramas",
        url: "/inicio/cronogramas",
        icon: <CalendarClock className="h-4 w-4 shrink-0 text-purple-600" />,
      },
      {
        title: "Tareas Específicas",
        url: "/inicio/tareas",
        icon: <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />,
      },
    ],
  },
  {
    label: "Configuraciones",
    items: [
      {
        title: "Roles",
        url: "/inicio/roles",
        icon: <ShieldCheck className="h-4 w-4 shrink-0 text-slate-600" />,
      },
      {
        title: "Usuarios",
        url: "/inicio/usuarios",
        icon: <UsersIcon className="h-4 w-4 shrink-0 text-slate-600" />,
      },
      {
        title: "Áreas",
        url: "/inicio/areas",
        icon: <ListIcon className="h-4 w-4 shrink-0 text-slate-600" />,
      },
      {
        title: "Unidad de Gestión de Calidad",
        url: "/inicio/unidades-gestion",
        icon: <Building2 className="h-4 w-4 shrink-0 text-slate-600" />,
      },
      {
        title: "Tipos de Documento",
        url: "/inicio/tipos-documento",
        icon: <FileTypeIcon className="h-4 w-4 shrink-0 text-slate-600" />,
      },
      {
        title: "Auditoría de Logins",
        url: "/inicio/auditoria-login",
        icon: <HistoryIcon className="h-4 w-4 shrink-0 text-purple-600" />,
      },
    ],
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const reduxUser = useAppSelector((state) => state.auth.user)

  const currentUser = React.useMemo(() => {
    if (reduxUser) return reduxUser
    try {
      const raw = localStorage.getItem("user") || localStorage.getItem("usuario")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [reduxUser])

  const isSuperAdmin = React.useMemo(() => {
    const rolName = typeof currentUser?.rol === "object" ? currentUser?.rol?.nombre : currentUser?.rol
    return (
      rolName?.toUpperCase() === "SUPERADMIN" ||
      rolName?.toUpperCase() === "SUPER ADMIN" ||
      currentUser?.rol?.id === 1 ||
      currentUser?.rolId === 1
    )
  }, [currentUser])

  const visibleNavGroups = React.useMemo(() => {
    if (isSuperAdmin) {
      return navGroups
    }
    // Si no es SuperAdmin, ocultar la sección de "Configuraciones"
    return navGroups.filter((group) => group.label !== "Configuraciones")
  }, [isSuperAdmin])

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <UnidadGestionSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={visibleNavGroups} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
