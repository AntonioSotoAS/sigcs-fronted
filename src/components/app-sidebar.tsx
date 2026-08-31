import * as React from "react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { Link } from "react-router-dom"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { UnidadGestionSwitcher } from "./unidad-gestion-switcher"
import { LayoutDashboardIcon, ListIcon, UsersIcon, CommandIcon, BriefcaseIcon, Building2Icon } from "lucide-react"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  unidades: [
    {
      name: "Segunda Sala Civil",
      rol: "Área Operativa",
      logo: Building2Icon,
    },
    {
      name: "Juzgado de Familia",
      rol: "Área de Apoyo",
      logo: BriefcaseIcon,
    },
    {
      name: "Corte Suprema",
      rol: "Área Estratégica",
      logo: CommandIcon,
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: (
        <LayoutDashboardIcon />
      ),
    },

    {
      title: "Usuarios",
      url: "/dashboard/usuarios",
      icon: (
        <UsersIcon />
      ),
    },
    {
      title: "Roles",
      url: "/dashboard/roles",
      icon: (
        <UsersIcon />
      ),
    },
    {
      title: "Áreas",
      url: "/dashboard/areas",
      icon: (
        <ListIcon />
      ),
    },
    {
      title: "Uni. Gestión de Calidad",
      url: "/dashboard/unidades-gestion",
      icon: (
        <ListIcon />
      ),
    },
  ],

}
export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <UnidadGestionSwitcher unidades={data.unidades} />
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
