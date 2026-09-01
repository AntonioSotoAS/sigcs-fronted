import * as React from "react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import { UnidadGestionSwitcher } from "./unidad-gestion-switcher"
import { LayoutDashboardIcon, ListIcon, UsersIcon, GitBranchIcon, FileTextIcon, FileTypeIcon } from "lucide-react"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "Inicio",
      url: "/inicio",
      icon: (<LayoutDashboardIcon />),
    },
    {
      title: "Usuarios",
      url: "/inicio/usuarios",
      icon: (<UsersIcon />),
    },
    {
      title: "Roles",
      url: "/inicio/roles",
      icon: (<UsersIcon />),
    },
    {
      title: "Áreas",
      url: "/inicio/areas",
      icon: (<ListIcon />),
    },
    {
      title: "Uni. de Gestión de Calidad",
      url: "/inicio/unidades-gestion",
      icon: (<ListIcon />),
    },
    {
      title: "Procedimientos",
      url: "/inicio/procesos",
      icon: (<GitBranchIcon />),
    },
    {
      title: "Tipos de Documento",
      url: "/inicio/tipos-documento",
      icon: (<FileTypeIcon />),
    },
    {
      title: "Documentos",
      url: "/inicio/documentos",
      icon: (<FileTextIcon />),
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        {/* El switcher obtiene sus datos directamente del backend */}
        <UnidadGestionSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}

