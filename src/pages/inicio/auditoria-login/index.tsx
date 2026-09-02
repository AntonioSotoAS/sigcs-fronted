import { useState } from "react"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DatePicker } from "@/components/ui/date-picker"
import {
  SearchIcon,
  Loader2,
  XIcon,
  ShieldCheckIcon,
  ShieldAlertIcon,
  LaptopIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HistoryIcon,
} from "lucide-react"
import { useGetAuditoriaLoginsQuery } from "@/modules/auditoria-login/api/auditoriaLoginApi"
import { format } from "date-fns"
import { es } from "date-fns/locale"

export function AuditoriaLoginPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [exitosoFilter, setExitosoFilter] = useState<string>("TODOS");
  const [fechaInicio, setFechaInicio] = useState<string>("");
  const [fechaFin, setFechaFin] = useState<string>("");

  const exitosoBool = exitosoFilter === "TODOS" ? undefined : exitosoFilter === "EXITOSO";

  const { data, isLoading, isError } = useGetAuditoriaLoginsQuery({
    page,
    limit: 15,
    search: search.trim() || undefined,
    exitoso: exitosoBool,
    fechaInicio: fechaInicio || undefined,
    fechaFin: fechaFin || undefined,
  });

  const logs = data?.items || [];
  const totalPages = data?.totalPages || 1;
  const totalLogs = data?.total || 0;

  const handleClearFilters = () => {
    setSearch("");
    setExitosoFilter("TODOS");
    setFechaInicio("");
    setFechaFin("");
    setPage(1);
  };

  const formatFechaHora = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "dd/MM/yyyy HH:mm:ss", { locale: es });
    } catch {
      return dateStr;
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbPage>Configuraciones</BreadcrumbPage>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Auditoría de Logins</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <HistoryIcon className="h-6 w-6 text-purple-600" />
                Auditoría de Logins
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Historial detallado de inicios de sesión, dirección IP, navegador y hora de acceso.
              </p>
            </div>
          </div>

          {/* Filtros Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 bg-card p-4 rounded-xl border">
            {/* Buscar */}
            <div className="lg:col-span-4 relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar usuario, IP o navegador..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>

            {/* Estado */}
            <div className="lg:col-span-2">
              <Select
                value={exitosoFilter}
                onValueChange={(val) => {
                  setExitosoFilter(val || "TODOS");
                  setPage(1);
                }}
              >
                <SelectTrigger render={<SelectValue placeholder="Estado" />} />
                <SelectContent>
                  <SelectItem value="TODOS">Todos los estados</SelectItem>
                  <SelectItem value="EXITOSO">Exitosos</SelectItem>
                  <SelectItem value="FALLIDO">Fallidos</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Fecha Inicio */}
            <div className="lg:col-span-2">
              <DatePicker
                value={fechaInicio}
                onChange={(d) => {
                  setFechaInicio(d);
                  setPage(1);
                }}
                placeholder="Fecha Desde"
              />
            </div>

            {/* Fecha Fin */}
            <div className="lg:col-span-2">
              <DatePicker
                value={fechaFin}
                onChange={(d) => {
                  setFechaFin(d);
                  setPage(1);
                }}
                placeholder="Fecha Hasta"
              />
            </div>

            {/* Limpiar Filtros */}
            <div className="lg:col-span-2 flex gap-2">
              {(search || exitosoFilter !== "TODOS" || fechaInicio || fechaFin) && (
                <Button variant="outline" onClick={handleClearFilters} className="w-full gap-1.5 text-xs">
                  <XIcon className="h-3.5 w-3.5" />
                  Limpiar
                </Button>
              )}
            </div>
          </div>

          {/* Tabla */}
          <div className="rounded-xl border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Usuario</TableHead>
                  <TableHead>Dirección IP</TableHead>
                  <TableHead>Navegador / Sistema</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha y Hora</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-purple-600" />
                      <span className="text-xs text-muted-foreground mt-2 block">Cargando registros...</span>
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-destructive">
                      Error al cargar los registros de auditoría.
                    </TableCell>
                  </TableRow>
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                      No se encontraron registros de inicios de sesión.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => {
                    const usuarioNombre = log.usuario
                      ? `${log.usuario.nombres} ${log.usuario.apellidoPaterno}`
                      : null;

                    return (
                      <TableRow key={log.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-foreground font-mono text-sm">
                              {log.username}
                            </span>
                            {usuarioNombre && (
                              <span className="text-xs text-muted-foreground">
                                {usuarioNombre} {log.usuario?.area?.nombre ? `(${log.usuario.area.nombre})` : ''}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border">
                            {log.ip || '127.0.0.1'}
                          </span>
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-2">
                            <LaptopIcon className="h-4 w-4 text-slate-500 shrink-0" />
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">{log.navegador}</span>
                              <span className="text-[11px] text-muted-foreground max-w-xs truncate" title={log.userAgent}>
                                {log.userAgent}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          {log.exitoso ? (
                            <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-medium">
                              <ShieldCheckIcon className="h-3 w-3" />
                              Exitoso
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="gap-1 font-medium" title={log.motivoFallo}>
                              <ShieldAlertIcon className="h-3 w-3" />
                              Fallido ({log.motivoFallo || 'Error credenciales'})
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-300">
                          {formatFechaHora(log.createdAt)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>

            {/* Pagination Controls */}
            {!isLoading && logs.length > 0 && (
              <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20">
                <span className="text-xs text-muted-foreground font-medium">
                  Mostrando {logs.length} de {totalLogs} registros
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground mr-2 font-medium">
                    Página {page} de {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    disabled={page <= 1}
                    className="h-8 px-2"
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                    disabled={page >= totalPages}
                    className="h-8 px-2"
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
