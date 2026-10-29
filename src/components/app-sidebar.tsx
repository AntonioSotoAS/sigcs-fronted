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
import { useGetUsuarioQuery } from "@/modules/usuario/api/usuarioApi"
import { renderLucideIcon } from "@/lib/icon-helper"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const reduxUser = useAppSelector((state) => state.auth.user)

  const cachedUser = React.useMemo(() => {
    if (reduxUser) return reduxUser
    try {
      const raw = localStorage.getItem("user") || localStorage.getItem("usuario")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [reduxUser])

  const userId = cachedUser?.id ? Number(cachedUser.id) : 0
  const { data: freshUser } = useGetUsuarioQuery(userId, {
    skip: !userId,
  })

  const currentUser = freshUser || cachedUser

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
  const {
    data: misVistas = [],
    isLoading: isLoadingVistas,
    refetch: refetchMisVistas,
  } = useGetMisVistasQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  })

  // Escuchar evento personalizado de actualización de permisos para refrescar el menú instantáneamente
  React.useEffect(() => {
    const handlePermissionsUpdated = () => {
      refetchMisVistas()
    }
    window.addEventListener("sigcs:permissions-updated", handlePermissionsUpdated)
    return () => {
      window.removeEventListener("sigcs:permissions-updated", handlePermissionsUpdated)
    }
  }, [refetchMisVistas])

  // Refrescar vistas cuando cambie el usuario autenticado o su rol
  React.useEffect(() => {
    if (currentUser?.id) {
      refetchMisVistas()
    }
  }, [currentUser?.id, currentUser?.rol?.id, refetchMisVistas])

  const activeUnidadRaw = typeof window !== 'undefined' ? localStorage.getItem('active_unidad_gestion') : null
  const isSegundaSalaCivil = React.useMemo(() => {
    if (!activeUnidadRaw) return false
    try {
      const u = JSON.parse(activeUnidadRaw)
      const name = (u.nombre || '').toLowerCase()
      return name.includes('segunda sala civil') || name.includes('sala civil') || u.id === 1 || u.id === 5
    } catch {
      return false
    }
  }, [activeUnidadRaw])

  const dynamicNavGroups = React.useMemo<NavGroup[]>(() => {
    if ((!misVistas || misVistas.length === 0) && isSegundaSalaCivil) {
      return [
        {
          items: [
            {
              title: 'Expedientes SIJ',
              url: '/inicio/expedientes-sij',
              icon: renderLucideIcon('Scale', 'h-4 w-4 shrink-0'),
            },
          ],
        },
      ]
    }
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

    // Garantizar acceso directo para Segunda Sala Civil
    if (isSegundaSalaCivil) {
      if (!groupsMap['Principal']) {
        groupsMap['Principal'] = []
      }
      const alreadyHasSij = Object.values(groupsMap).some((items) =>
        items.some((it) => it.url === '/inicio/expedientes-sij')
      )
      if (!alreadyHasSij) {
        groupsMap['Principal'].push({
          title: 'Expedientes SIJ',
          url: '/inicio/expedientes-sij',
          icon: renderLucideIcon('Scale', 'h-4 w-4 shrink-0'),
        })
      }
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
        {isLoadingVistas && (!misVistas || misVistas.length === 0) ? (
          <div className="p-3 space-y-2">
            <div className="h-4 bg-muted/60 animate-pulse rounded w-2/3 mb-3" />
            <div className="h-8 bg-muted/40 animate-pulse rounded" />
            <div className="h-8 bg-muted/40 animate-pulse rounded" />
            <div className="h-8 bg-muted/40 animate-pulse rounded" />
            <div className="h-8 bg-muted/40 animate-pulse rounded" />
          </div>
        ) : (
          <NavMain groups={dynamicNavGroups} />
        )}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
