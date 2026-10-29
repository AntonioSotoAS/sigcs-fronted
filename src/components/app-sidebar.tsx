import * as React from "react"
import { NavMain, type NavGroup, type NavItem } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import { UnidadGestionSwitcher } from "./unidad-gestion-switcher"
import { NotificacionesPopover } from "@/components/notificaciones-popover"
import { useAppSelector } from "@/store/hooks"
import { useGetMisVistasQuery } from "@/modules/vista-modulo/api/vistaModuloApi"
import { renderLucideIcon } from "@/lib/icon-helper"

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

      // Cargar las vistas permitidas dinámicamente según el rol del usuario
      const { data: misVistas = [] } = useGetMisVistasQuery()

      const dynamicNavGroups = React.useMemo<NavGroup[]>(() => {
        if (!misVistas || misVistas.length === 0) {
          return []
        }

      // Filtrar solo las que están activas
      const activas = misVistas.filter((v) => v.activo)

      // Agrupar por sección
      const groupsMap: Record<string, NavItem[]> = {}

      for (const vista of activas) {
        const seccion = vista.seccion || "Principal"
        if (!groupsMap[seccion]) {
          groupsMap[seccion] = []
        }

        groupsMap[seccion].push({
          title: vista.nombre,
          url: vista.url,
          icon: renderLucideIcon(vista.icono, "h-4 w-4 shrink-0"),
        })
      }

      const result: NavGroup[] = []

      // 1. Añadir primero la sección "Principal" sin label para que aparezca limpia arriba
      if (groupsMap["Principal"]) {
        result.push({
          items: groupsMap["Principal"],
        })
        delete groupsMap["Principal"]
      }

      // 2. Añadir el resto de secciones con su label correspondiente (ej: "Configuraciones", etc.)
      for (const [seccionLabel, items] of Object.entries(groupsMap)) {
        result.push({
          label: seccionLabel,
          items,
        })
      }

      return result
    }, [misVistas, isSuperAdmin])

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <div className="flex items-center justify-between gap-1">
          <div className="flex-1 min-w-0">
            <UnidadGestionSwitcher />
          </div>
          <NotificacionesPopover />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={dynamicNavGroups} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
