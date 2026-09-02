import { useState, useMemo } from "react"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Building2Icon,
  UserCheckIcon,
  UsersIcon,
  GitBranchIcon,
  SearchIcon,
  Loader2,
  CheckCircle2Icon,
  ListOrderedIcon,
  ChevronRightIcon,
  MailIcon,
  ShieldIcon,
  LayersIcon,
} from "lucide-react"
import { useGetEstructuraAreasQuery } from "@/modules/area/api/areaApi"
import type { AreaEstructura } from "@/modules/area/types"

export function EstructuraAreasPage() {
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  // Obtener la unidad de gestión activa
  const activeUgId = useMemo(() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion");
      if (raw) {
        const ug = JSON.parse(raw);
        return ug?.id ? Number(ug.id) : undefined;
      }
    } catch {
      return undefined;
    }
    return undefined;
  }, []);

  const { data: areas = [], isLoading, isError } = useGetEstructuraAreasQuery(activeUgId);

  // Filtrar áreas por búsqueda
  const filteredAreas = useMemo(() => {
    if (!search.trim()) return areas;
    const s = search.toLowerCase().trim();
    return areas.filter(
      (a) =>
        a.nombre.toLowerCase().includes(s) ||
        a.tipo.toLowerCase().includes(s) ||
        a.responsable?.nombres?.toLowerCase().includes(s)
    );
  }, [areas, search]);

  // Área seleccionada actual (por defecto la primera)
  const currentArea: AreaEstructura | null = useMemo(() => {
    if (selectedAreaId) {
      const found = areas.find((a) => a.id === selectedAreaId);
      if (found) return found;
    }
    return filteredAreas.length > 0 ? filteredAreas[0] : null;
  }, [areas, filteredAreas, selectedAreaId]);

  const getFullFileUrl = (path?: string) => {
    if (!path) return ""
    if (path.startsWith("http://") || path.startsWith("https://")) return path
    let envUrl = import.meta.env.VITE_API_URL
    if (!envUrl) {
      const protocol = window.location.protocol
      const hostname = window.location.hostname
      envUrl = `${protocol}//${hostname}:3000`
    }
    const baseUrl = envUrl.replace(/\/api\/?$/, "").replace(/\/+$/, "")
    const cleanPath = path.startsWith("/") ? path : `/${path}`
    return `${baseUrl}${cleanPath}`
  }

  const getInitials = (nombres?: string, paterno?: string) => {
    const n = nombres ? nombres.charAt(0) : ""
    const p = paterno ? paterno.charAt(0) : ""
    return (n + p).toUpperCase() || "US"
  }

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
                <BreadcrumbItem>
                  <BreadcrumbPage>Estructura por Áreas</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-4 pt-6 max-w-7xl mx-auto w-full">
          {/* Header principal */}
          <div>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <LayersIcon className="h-7 w-7 text-red-700" />
              Estructura Organizacional por Áreas
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Directorio visual de áreas, responsables asignados, equipo de trabajadores y procedimientos operativos.
            </p>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center h-64 border rounded-xl bg-card">
              <Loader2 className="h-8 w-8 animate-spin text-red-700" />
            </div>
          ) : isError ? (
            <div className="p-8 border rounded-xl bg-card text-center text-destructive">
              Error al cargar la estructura de áreas. Intente nuevamente.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Columna Izquierda: Lista de Áreas */}
              <div className="lg:col-span-4 space-y-4">
                <div className="relative">
                  <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar área o responsable..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-card"
                  />
                </div>

                <div className="space-y-2 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
                  {filteredAreas.length === 0 ? (
                    <div className="p-6 text-center text-sm text-muted-foreground border rounded-xl bg-card">
                      No se encontraron áreas.
                    </div>
                  ) : (
                    filteredAreas.map((area) => {
                      const isSelected = currentArea?.id === area.id;
                      return (
                        <div
                          key={area.id}
                          onClick={() => setSelectedAreaId(area.id)}
                          className={`p-4 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? "bg-red-50/80 dark:bg-red-950/30 border-red-700/50 ring-1 ring-red-700/30 shadow-sm"
                              : "bg-card hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <span className="text-xs font-mono text-muted-foreground">
                                #{area.id} · {area.tipo || "General"}
                              </span>
                              <h3 className="font-bold text-foreground leading-snug">
                                {area.nombre}
                              </h3>
                            </div>
                            <ChevronRightIcon className={`h-5 w-5 shrink-0 transition-transform ${isSelected ? "text-red-700 translate-x-1" : "text-muted-foreground"}`} />
                          </div>

                          <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <UsersIcon className="h-3.5 w-3.5 text-blue-600" />
                              {area.trabajadores?.length || 0} Trabajadores
                            </span>
                            <span className="flex items-center gap-1">
                              <GitBranchIcon className="h-3.5 w-3.5 text-red-600" />
                              {area.procedimientos?.length || 0} Procesos
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Columna Derecha: Vista Detallada del Área Seleccionada */}
              <div className="lg:col-span-8 space-y-6">
                {currentArea ? (
                  <>
                    {/* Header del Área Seleccionada */}
                    <Card className="border-t-4 border-t-red-700 shadow-sm">
                      <CardHeader className="pb-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <Badge variant="outline" className="mb-1 text-xs">
                              {currentArea.tipo || "Área General"}
                            </Badge>
                            <CardTitle className="text-2xl font-bold">
                              {currentArea.nombre}
                            </CardTitle>
                            <CardDescription className="mt-1 text-sm">
                              {currentArea.descripcion || "Sin descripción registrada."}
                            </CardDescription>
                          </div>
                          <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
                            <CheckCircle2Icon className="h-3.5 w-3.5" /> Activo
                          </Badge>
                        </div>
                      </CardHeader>
                    </Card>

                    {/* 1. Responsable del Área */}
                    <Card className="shadow-sm">
                      <CardHeader className="pb-3 border-b bg-muted/20">
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                          <UserCheckIcon className="h-5 w-5 text-amber-600" />
                          Responsable del Área
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        {currentArea.responsable ? (
                          <div className="flex items-center gap-4">
                            <Avatar className="h-14 w-14 border-2 border-amber-600/30">
                              <AvatarImage src={getFullFileUrl(currentArea.responsable.fotoUrl)} />
                              <AvatarFallback className="bg-amber-100 text-amber-800 font-bold text-base">
                                {getInitials(currentArea.responsable.nombres, currentArea.responsable.apellidoPaterno)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="space-y-1">
                              <h4 className="font-bold text-base text-foreground">
                                {currentArea.responsable.nombres} {currentArea.responsable.apellidoPaterno} {currentArea.responsable.apellidoMaterno}
                              </h4>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                <span className="font-mono bg-muted px-2 py-0.5 rounded">
                                  DNI: {currentArea.responsable.dni}
                                </span>
                                {currentArea.responsable.correoInstitucional && (
                                  <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                                    <MailIcon className="h-3.5 w-3.5 text-blue-600" />
                                    {currentArea.responsable.correoInstitucional}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm italic text-muted-foreground py-2">
                            No hay un responsable asignado a esta área.
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {/* 2. Trabajadores Asignados */}
                    <Card className="shadow-sm">
                      <CardHeader className="pb-3 border-b bg-muted/20">
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                          <UsersIcon className="h-5 w-5 text-blue-600" />
                          Equipo de Trabajadores ({currentArea.trabajadores?.length || 0})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        {!currentArea.trabajadores || currentArea.trabajadores.length === 0 ? (
                          <p className="text-sm italic text-muted-foreground py-2">
                            No hay trabajadores asignados a esta área.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {currentArea.trabajadores.map((user) => (
                              <div key={user.id} className="p-3 rounded-lg border bg-muted/20 flex items-center gap-3 hover:bg-muted/40 transition-colors">
                                <Avatar className="h-10 w-10 border shrink-0">
                                  <AvatarImage src={getFullFileUrl(user.fotoUrl)} />
                                  <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold text-xs">
                                    {getInitials(user.nombres, user.apellidoPaterno)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold text-foreground truncate">
                                    {user.nombres} {user.apellidoPaterno}
                                  </p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-normal">
                                      {user.rol?.nombre || "Usuario"}
                                    </Badge>
                                    <span className="text-[11px] font-mono text-muted-foreground truncate">
                                      DNI: {user.dni}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* 3. Procedimientos y Pasos del Área */}
                    <Card className="shadow-sm">
                      <CardHeader className="pb-3 border-b bg-muted/20">
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                          <GitBranchIcon className="h-5 w-5 text-red-700" />
                          Procedimientos Operativos ({currentArea.procedimientos?.length || 0})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-4">
                        {!currentArea.procedimientos || currentArea.procedimientos.length === 0 ? (
                          <p className="text-sm italic text-muted-foreground py-2">
                            No hay procedimientos registrados en esta área.
                          </p>
                        ) : (
                          currentArea.procedimientos.map((proc) => (
                            <div key={proc.id} className="p-4 rounded-xl border bg-card space-y-3">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-red-700 bg-red-50 dark:bg-red-950/50 px-2 py-0.5 rounded border border-red-200">
                                      {proc.codigo}
                                    </span>
                                    <Badge variant="outline" className="text-[10px]">
                                      v{proc.version}
                                    </Badge>
                                  </div>
                                  <h4 className="font-bold text-base text-foreground mt-1">
                                    {proc.nombre}
                                  </h4>
                                </div>
                              </div>

                              {proc.descripcion && (
                                <p className="text-xs text-muted-foreground">
                                  {proc.descripcion}
                                </p>
                              )}

                              {/* Pasos Secuenciales */}
                              {proc.pasos && proc.pasos.length > 0 && (
                                <div className="mt-3 pt-3 border-t space-y-2">
                                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                    <ListOrderedIcon className="h-3.5 w-3.5 text-slate-500" />
                                    Secuencia de Pasos ({proc.pasos.length})
                                  </span>
                                  <div className="space-y-1.5 pl-1">
                                    {proc.pasos.map((paso) => (
                                      <div key={paso.id} className="flex items-center gap-2.5 text-xs">
                                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-700 text-white font-bold text-[10px] shrink-0">
                                          {paso.orden}
                                        </span>
                                        <span className="font-semibold text-foreground">
                                          {paso.nombre}
                                        </span>
                                        {paso.descripcion && (
                                          <span className="text-muted-foreground truncate hidden sm:inline">
                                            - {paso.descripcion}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <div className="p-12 text-center text-muted-foreground border rounded-xl bg-card">
                    Seleccione un área para visualizar sus detalles.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
