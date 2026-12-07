import { UsersIcon } from "lucide-react"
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
import { UsuariosTable } from "@/components/usuarios-table"
import { useNavigate } from "react-router-dom"
import { PlusIcon, FileSpreadsheetIcon, MailIcon } from "lucide-react"
import { ProbarCorreoDialog } from "@/components/correo/ProbarCorreoDialog"
import { useState } from "react"
import { ImportarUsuariosDialog } from "@/components/importar-usuarios-dialog"

export function UsuariosPage() {
  const navigate = useNavigate();
  const [importarOpen, setImportarOpen] = useState(false);
  const [correoOpen, setCorreoOpen] = useState(false);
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
                  <BreadcrumbPage>Usuarios</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<UsersIcon />}
            title="Usuarios"
            description="Cuentas de acceso, datos personales y área asignada."
            actions={<><Button variant="outline" onClick={() => setCorreoOpen(true)} className="gap-2">
              <MailIcon className="h-4 w-4" />
              Probar correo
            </Button><Button variant="outline" onClick={() => setImportarOpen(true)} className="gap-2">
              <FileSpreadsheetIcon className="h-4 w-4" />
              Importar Excel
            </Button><Button onClick={() => navigate('/inicio/usuarios/nuevo')} className="gap-2">
              <PlusIcon className="h-4 w-4" />
              Crear usuario
            </Button></>}
          />
          <UsuariosTable />
          <ImportarUsuariosDialog open={importarOpen} onOpenChange={setImportarOpen} />
          <ProbarCorreoDialog open={correoOpen} onOpenChange={setCorreoOpen} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

