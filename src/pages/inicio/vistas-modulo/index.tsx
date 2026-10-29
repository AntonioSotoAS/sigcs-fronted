import { Button } from '@/components/ui/button';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { VistasModuloTable } from '@/components/vistas-modulo-table';
import { useNavigate } from 'react-router-dom';
import { PlusIcon } from 'lucide-react';

export function VistasModuloPage() {
  const navigate = useNavigate();

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 border-b px-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Vistas de Módulo</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-8">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Catálogo de Vistas y Módulos</h2>
              <p className="text-sm text-muted-foreground">
                Configura las pantallas del sistema, sus rutas y su visibilidad en el menú.
              </p>
            </div>
            <Button
              onClick={() => navigate('/inicio/vistas-modulo/nuevo')}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white"
            >
              <PlusIcon className="h-4 w-4" />
              Nueva Vista
            </Button>
          </div>
          <VistasModuloTable />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

