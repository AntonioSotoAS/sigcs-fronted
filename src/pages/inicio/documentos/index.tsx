import { Button } from "@/components/ui/button"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { DocumentosTable } from "@/components/documentos-table"
import { useNavigate } from "react-router-dom"
import { PlusIcon } from "lucide-react"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"

export function DocumentosPage() {
  const navigate = useNavigate()
  const { tienePermiso } = usePermisosGestion()

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 border-b px-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Documentos</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-8">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Gestión de Documentos</h2>
              <p className="text-sm text-muted-foreground mt-1">Administra la documentación del sistema de gestión de calidad.</p>
            </div>
            {tienePermiso('documentos.crear') && (
              <Button
                onClick={() => navigate('/inicio/documentos/nuevo')}
                className="gap-2 bg-red-700 hover:bg-red-800 text-white"
              >
                <PlusIcon className="h-4 w-4" />
                Subir Nuevo Documento
              </Button>
            )}
          </div>
          <DocumentosTable />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
