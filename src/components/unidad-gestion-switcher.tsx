import * as React from "react"
import { ChevronsUpDown, Building2Icon } from "lucide-react"
import { useGetMisUnidadesGestionQuery } from "@/modules/unidad-gestion/api/unidadGestionApi"
import type { UnidadGestion } from "@/modules/unidad-gestion/types"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export function UnidadGestionSwitcher() {
  const { isMobile } = useSidebar()
  const { data: unidades = [], isLoading } = useGetMisUnidadesGestionQuery()
  const [activeUnidad, setActiveUnidad] = React.useState<UnidadGestion | null>(null)

  // Set default active unidad when data loads
  React.useEffect(() => {
    if (unidades.length > 0 && !activeUnidad) {
      setActiveUnidad(unidades[0])
    }
  }, [unidades, activeUnidad])

  if (isLoading) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" disabled>
            <div className="flex aspect-square size-8 animate-pulse rounded-lg bg-sidebar-accent" />
            <div className="grid flex-1 gap-1">
              <div className="h-3 w-24 animate-pulse rounded bg-sidebar-accent" />
              <div className="h-2.5 w-16 animate-pulse rounded bg-sidebar-accent" />
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  if (unidades.length === 0) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" disabled>
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
              <Building2Icon className="size-4" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold text-muted-foreground">Sin unidades</span>
              <span className="truncate text-xs text-muted-foreground">No tienes acceso</span>
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              />
            }
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <Building2Icon className="size-4" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">
                {activeUnidad?.nombre ?? "Seleccionar..."}
              </span>
              <span className="truncate text-xs">
                {activeUnidad?.codigo ?? "Unidad de Gestión de Calidad"}
              </span>
            </div>
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Mis Unidades de Gestión de Calidad
              </DropdownMenuLabel>
              {unidades.map((unidad, index) => (
                <DropdownMenuItem
                  key={unidad.id}
                  onClick={() => setActiveUnidad(unidad)}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-sm border">
                    <Building2Icon className="size-4 shrink-0" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{unidad.nombre}</span>
                    <span className="text-xs text-muted-foreground">{unidad.codigo}</span>
                  </div>
                  <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

