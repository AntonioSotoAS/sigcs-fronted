import { Building2Icon } from "lucide-react"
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
import { AreasTable } from "@/components/areas-table"
import { useNavigate } from "react-router-dom"
import { PlusIcon } from "lucide-react"

export function AreasPage() {
  const navigate = useNavigate();
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppTopbar>
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">
                    Inicio
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Áreas</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<Building2Icon />}
            title="Áreas"
            description="Áreas de la organización y su estructura dentro del sistema de calidad."
            actions={<><Button onClick={() => navigate('/inicio/areas/nuevo')} className="gap-2">
              <PlusIcon className="h-4 w-4" />
              Crear área
            </Button></>}
          />
          <AreasTable />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

