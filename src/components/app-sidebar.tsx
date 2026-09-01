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
  Building2
} from "lucide-react"

const currentUser = (() => {
  try {
    const raw = localStorage.getItem("usuario")
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
})()

const defaultUser = {
  name: currentUser?.nombres ? `${currentUser.nombres} ${currentUser.apellidoPaterno || ''}`.trim() : "Usuario SIGCS",
  email: currentUser?.email || "usuario@pj.gob.pe",
  avatar: "/avatars/shadcn.jpg",
}

const navGroups: NavGroup[] = [
  {
    items: [
      {
        title: "Inicio",
        url: "/inicio",
        icon: <LayoutDashboardIcon className="h-4 w-4 shrink-0" />,
      },
      {
        title: "Procedimientos",
        url: "/inicio/procesos",
        icon: <GitBranchIcon className="h-4 w-4 shrink-0 text-red-700" />,
      },
      {
        title: "Documentos",
        url: "/inicio/documentos",
        icon: <FileTextIcon className="h-4 w-4 shrink-0 text-blue-600" />,
      },
      {
        title: "Cronogramas",
        url: "/inicio/cronogramas",
        icon: <CalendarClock className="h-4 w-4 shrink-0 text-amber-600" />,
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
    ],
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <UnidadGestionSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={navGroups} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={defaultUser} />
      </SidebarFooter>
    </Sidebar>
  )
}
