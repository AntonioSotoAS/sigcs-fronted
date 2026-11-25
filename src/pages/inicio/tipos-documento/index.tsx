import { FolderTreeIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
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
import { TiposDocumentoTable } from "@/components/tipos-documento-table"

export function TiposDocumentoPage() {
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
                  <BreadcrumbPage>Tipos de Documento</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<FolderTreeIcon />}
            title="Tipos de documento"
            description="Categorías y tipos de documentos del sistema."
          />
          <TiposDocumentoTable />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
