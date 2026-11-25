import { FileTextIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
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
        <AppTopbar>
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
        </AppTopbar>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<FileTextIcon />}
            title="Documentos"
            description="Administra la documentación del sistema de gestión de calidad."
            actions={<>{tienePermiso('documentos.crear') && (<Button
                onClick={() => navigate('/inicio/documentos/nuevo')}
                className="gap-2"
              >
                <PlusIcon className="h-4 w-4" />
                Subir documento
              </Button>)}</>}
          />
          <DocumentosTable />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
