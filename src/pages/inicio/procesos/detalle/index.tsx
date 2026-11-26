import { FormatosHistoricosPanel } from "@/components/procedimientos/FormatosHistoricosPanel"
import { HistorialVersiones, AvisoVersionHistorica } from "@/components/procedimientos/VersionesProcedimiento"
import { AppTopbar } from "@/components/app-topbar"
import {usePermisosGestion} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import {gestionActivaId} from '@/modules/archivos/archivoLogic';
import {useArchivoAutorizado, usePdfProcedimiento} from '@/modules/archivos/useArchivoAutorizado';
import { useParams, useNavigate } from "react-router-dom"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useGetProcesoQuery } from "@/modules/proceso/api/procesoApi"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Paperclip,
  Eye,
  Download,
  Building2,
  User,
  GitBranch,
  Layers,
  CheckSquare,
  Sparkles,
  Loader2
} from "lucide-react"
import toast from "react-hot-toast"

export function ProcesoDetallePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {descargar}=useArchivoAutorizado();
  const {tienePermiso}=usePermisosGestion();
  const procesoId = id ? parseInt(id, 10) : 0

  const { data: proceso, isLoading, isError } = useGetProcesoQuery(procesoId, {
    skip: !procesoId,
  })

  const getFullFileUrl=(path:string)=> {
    const i=(proceso?.pathFormatos||[]).indexOf(path);
    if(i>=0)return `/procedimiento/${procesoId}/formatos/${i}`;
    const tareas=[...(proceso?.tareas||[]),...(proceso?.cronogramas||[]).flatMap(c=>c.tareas||[])];
    for(const t of tareas){const index=(t.pathEvidencias||[]).indexOf(path);if(index>=0)return `/procedimiento/tareas/${t.id}/evidencias/${index}`;}
    return '';
  };
  const handleDownloadFile=(path:string,name:string)=>descargar(getFullFileUrl(path),path.split('/').pop()||name);

  if (isLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-col items-center justify-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-brand-red" />
            <p className="text-sm text-muted-foreground mt-2 font-medium">Cargando detalle del procedimiento...</p>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (isError || !proceso || proceso.unidadGestion?.id !== gestionActivaId()) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="p-8 text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-3" />
            <h3 className="text-lg font-bold">No se encontró el procedimiento</h3>
            <p className="text-sm text-muted-foreground mt-1">El procedimiento solicitado no existe o fue eliminado.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/inicio/procesos")}>
              Volver al listado
            </Button>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  const cronogramas = (proceso as any).cronogramas || []
  const tareasEspecificas = proceso.tareas || []
  const pasos = proceso.pasos || []
  const formatos = proceso.pathFormatos || []

  // Calcular métricas de tareas de este procedimiento
  const todasLasTareas = [
    ...tareasEspecificas,
    ...cronogramas.flatMap((c: any) => c.tareas || []),
  ]

  const getSemaforoCategory = (t: any): "VERDE" | "AMARILLO" | "ROJO" => {
    if (t.estado === "COMPLETADO" || (t.pathEvidencias && t.pathEvidencias.length > 0)) {
      return "VERDE"
    }
    if (!t.fechaLimite) return "VERDE"
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const limit = new Date(t.fechaLimite)
    limit.setHours(0, 0, 0, 0)
    const diffDays = Math.ceil((limit.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays < 0) return "ROJO"
    if (diffDays <= 3) return "AMARILLO"
    return "VERDE"
  }

  const countCompletadas = todasLasTareas.filter((t) => t.estado === "COMPLETADO" || (t.pathEvidencias && t.pathEvidencias.length > 0)).length
  const countVencidas = todasLasTareas.filter((t) => getSemaforoCategory(t) === "ROJO").length
  const countPorVencer = todasLasTareas.filter((t) => getSemaforoCategory(t) === "AMARILLO").length

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* Header Breadcrumbs */}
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
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio/procesos">Procedimientos</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Detalle ({proceso.codigo})</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <Button variant="outline" size="sm" onClick={() => navigate("/inicio/procesos")} className="gap-1.5 font-medium">
            <ArrowLeft className="h-4 w-4" />
            Volver a procedimientos
          </Button>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 w-full">
          <AvisoVersionHistorica procedimiento={proceso} />

          {/* HEADER CABECERA DEL PROCEDIMIENTO */}
          <div className="bg-card border rounded-[14px] p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="font-mono bg-[#FBE9E7] text-brand-red-dark font-bold text-xs px-2.5 py-0.5">
                    {proceso.codigo}
                  </Badge>
                  <Badge variant="outline" className="font-mono text-xs border-slate-300">
                    v{proceso.version || "1.0"}
                  </Badge>
                  {proceso.esPrincipal && (
                    <Badge variant="outline" className="text-xs border-amber-500 text-amber-700 bg-amber-50 font-semibold gap-1">
                      <Sparkles className="h-3 w-3 fill-amber-500 text-amber-500" />
                      Versión vigente
                    </Badge>
                  )}
                  <Badge variant={proceso.activo ? "default" : "secondary"} className="text-xs">
                    {proceso.activo ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
                <h1 className="text-[1.35rem] md:text-[1.6rem] font-extrabold tracking-[-0.025em] text-brand-ink text-foreground pt-1">{proceso.nombre}</h1>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <Button disabled={!tienePermiso('procedimientos.editar')} onClick={() => navigate(`/inicio/procesos/editar/${proceso.id}`)} variant="outline" className="gap-1.5 shrink-0">
                  Editar procedimiento
                </Button>
              </div>
            </div>

            {/* METADATOS RÁPIDOS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/40 border">
                <Building2 className="h-4 w-4 text-red-600 shrink-0" />
                <div>
                  <p className="text-muted-foreground font-semibold text-[10px]">Área Perteneciente</p>
                  <p className="font-bold text-foreground">{proceso.area?.nombre || "No asignada"}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/40 border">
                <User className="h-4 w-4 text-red-600 shrink-0" />
                <div>
                  <p className="text-muted-foreground font-semibold text-[10px]">Responsable</p>
                  <p className="font-bold text-foreground">
                    {proceso.responsable?.nombres
                      ? `${proceso.responsable.nombres} ${proceso.responsable.apellidoPaterno || ''}`
                      : "No asignado"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/40 border">
                <GitBranch className="h-4 w-4 text-red-600 shrink-0" />
                <div>
                  <p className="text-muted-foreground font-semibold text-[10px]">Resumen de Estructura</p>
                  <p className="font-bold text-foreground">
                    {pasos.length} pasos • {cronogramas.length} cronogramas • {tareasEspecificas.length} tareas
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* TARJETAS DE CUMPLIMIENTO / MÉTRICAS DE ESTE PROCEDIMIENTO */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-emerald-600/30 bg-emerald-50/20">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Cumplidas / Evidencia Subida</p>
                  <p className="text-2xl font-extrabold text-emerald-700 mt-1">{countCompletadas} / {todasLasTareas.length}</p>
                </div>
                <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-500/30 bg-amber-50/20">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Por Vencer (≤3d)</p>
                  <p className="text-2xl font-extrabold text-amber-700 mt-1">{countPorVencer}</p>
                </div>
                <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-red-600/30 bg-red-50/20">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-brand-red dark:text-red-400">Vencidas</p>
                  <p className="text-2xl font-extrabold text-brand-red mt-1">{countVencidas}</p>
                </div>
                <div className="p-3 bg-red-100 text-brand-red rounded-xl">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* HISTORIAL DE VERSIONES */}
          <HistorialVersiones procedimiento={proceso} />

          {/* FORMATOS HISTÓRICOS (PDF escaneados, para auditoría) */}
          <FormatosHistoricosPanel procedimiento={proceso} puedeSubir={tienePermiso('procedimientos.editar')} />

          {/* OBJETIVO Y DESCRIPCIÓN */}
          {(proceso.objetivo || proceso.descripcion) && (
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-base font-bold">Objetivo y descripción del procedimiento</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-sm">
                {proceso.objetivo && (
                  <div>
                    <h4 className="font-semibold text-xs text-muted-foreground">Objetivo</h4>
                    <p className="text-foreground mt-0.5">{proceso.objetivo}</p>
                  </div>
                )}

                {proceso.descripcion && (
                  <div>
                    <h4 className="font-semibold text-xs text-muted-foreground">Descripción</h4>
                    <p className="text-foreground mt-0.5">{proceso.descripcion}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* FORMATOS Y PLANTILLAS DE TRABAJO */}
          {formatos.length > 0 && (
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-red-600" />
                  Formatos y Plantillas Adjuntas ({formatos.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {formatos.map((url: string, idx: number) => {
                    const filename = url.split("/").pop() || `Formato ${idx + 1}`
                    const fullUrl = getFullFileUrl(url)

                    return (
                      <div key={idx} className="flex items-center justify-between p-3 border rounded-xl bg-card text-sm">
                        <div className="flex items-center gap-2.5 truncate">
                          <FileText className="h-4 w-4 text-brand-red shrink-0" />
                          <span className="font-medium text-foreground truncate">{filename}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => void descargar(fullUrl,"archivo",true)}
                            title="Ver en nueva pestaña"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleDownloadFile(url, filename)}
                            title="Descargar archivo"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* PASOS / ACTIVIDADES DEL PROCEDIMIENTO */}
          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-red-600" />
                Actividades / Pasos Secuenciales del Procedimiento ({pasos.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {pasos.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground text-xs">
                  Este procedimiento no tiene pasos secuenciales registrados.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-16 text-center">Orden</TableHead>
                      <TableHead>Nombre de la Actividad</TableHead>
                      <TableHead>Responsable del paso</TableHead>
                      <TableHead>Descripción / Instrucciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pasos.map((paso: any, pIdx: number) => (
                      <TableRow key={pIdx}>
                        <TableCell className="text-center font-bold text-xs">{paso.orden}</TableCell>
                        <TableCell className="font-semibold text-xs text-foreground">{paso.nombre}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {paso.responsable?.nombres
                            ? `${paso.responsable.nombres} ${paso.responsable.apellidoPaterno || ''}`
                            : "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{paso.descripcion || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* CRONOGRAMAS DE TRABAJO Y SUS EVIDENCIAS */}
          <Card className="border-red-600/30">
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Layers className="h-5 w-5 text-red-600" />
                Cronogramas de Trabajo ({cronogramas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {cronogramas.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground text-xs">
                  No hay cronogramas creados para este procedimiento.
                </div>
              ) : (
                cronogramas.map((crono: any, cIdx: number) => (
                  <div key={cIdx} className="border rounded-xl bg-card overflow-hidden">
                    <div className="p-4 bg-muted/40 flex items-center justify-between border-b">
                      <div>
                        <h3 className="font-bold text-sm text-foreground">{crono.titulo}</h3>
                        {crono.descripcion && <p className="text-xs text-muted-foreground">{crono.descripcion}</p>}
                      </div>
                      <Badge variant="outline" className="font-semibold text-xs border-red-300 text-brand-red bg-red-50">
                        {crono.tareas?.length || 0} sub-tarea(s)
                      </Badge>
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/20">
                          <TableHead className="text-xs">Sub-tarea Programada</TableHead>
                          <TableHead className="text-xs">Fecha límite</TableHead>
                          <TableHead className="text-xs">Semáforo</TableHead>
                          <TableHead className="text-xs">Responsable</TableHead>
                          <TableHead className="text-xs">Evidencias / Pruebas Subidas</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(crono.tareas || []).map((st: any, sIdx: number) => {
                          const evidencias = st.pathEvidencias || []
                          return (
                            <TableRow key={sIdx}>
                              <TableCell className="font-semibold text-xs">{st.nombre}</TableCell>
                              <TableCell className="text-xs font-medium">
                                {st.fechaLimite
                                  ? new Date(st.fechaLimite).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })
                                  : "—"}
                              </TableCell>
                              <TableCell>
                                <TareaSemaforoBadge estado={st.estado} fechaLimite={st.fechaLimite} pathEvidencias={st.pathEvidencias} />
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {st.responsable?.nombres
                                  ? `${st.responsable.nombres} ${st.responsable.apellidoPaterno || ''}`
                                  : "—"}
                              </TableCell>
                              <TableCell>
                                {evidencias.length > 0 ? (
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {evidencias.map((evUrl: string, evIdx: number) => {
                                      const fullUrl = getFullFileUrl(evUrl)
                                      const fn = evUrl.split("/").pop() || `Prueba ${evIdx + 1}`
                                      return (
                                        <Badge
                                          key={evIdx}
                                          variant="secondary"
                                          className="gap-1 cursor-pointer hover:bg-muted font-normal text-[11px]"
                                          onClick={() => void descargar(fullUrl,"archivo",true)}
                                          title={`Ver ${fn}`}
                                        >
                                          <FileText className="h-3 w-3 text-emerald-600" />
                                          <span className="max-w-[120px] truncate">{fn}</span>
                                        </Badge>
                                      )
                                    })}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground italic">Sin evidencia</span>
                                )}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* TAREAS ESPECÍFICAS / ÓRDENES DIRECTAS */}
          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-slate-700" />
                Tareas Específicas / Órdenes Directas ({tareasEspecificas.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {tareasEspecificas.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground text-xs">
                  No hay tareas específicas independientes creadas para este procedimiento.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead>Tarea / Orden Directa</TableHead>
                      <TableHead>Fecha límite</TableHead>
                      <TableHead>Semáforo / Estado</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Evidencias / Pruebas Subidas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tareasEspecificas.map((tarea: any, tIdx: number) => {
                      const evidencias = tarea.pathEvidencias || []
                      return (
                        <TableRow key={tIdx}>
                          <TableCell>
                            <p className="font-bold text-xs text-foreground">{tarea.nombre}</p>
                            {tarea.descripcion && <p className="text-[11px] text-muted-foreground line-clamp-1">{tarea.descripcion}</p>}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {tarea.fechaLimite
                              ? new Date(tarea.fechaLimite).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <TareaSemaforoBadge estado={tarea.estado} fechaLimite={tarea.fechaLimite} pathEvidencias={tarea.pathEvidencias} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {tarea.responsable?.nombres
                              ? `${tarea.responsable.nombres} ${tarea.responsable.apellidoPaterno || ''}`
                              : "—"}
                          </TableCell>
                          <TableCell>
                            {evidencias.length > 0 ? (
                              <div className="flex items-center gap-2 flex-wrap">
                                {evidencias.map((evUrl: string, evIdx: number) => {
                                  const fullUrl = getFullFileUrl(evUrl)
                                  const fn = evUrl.split("/").pop() || `Prueba ${evIdx + 1}`
                                  return (
                                    <Badge
                                      key={evIdx}
                                      variant="secondary"
                                      className="gap-1 cursor-pointer hover:bg-muted font-normal text-[11px]"
                                      onClick={() => void descargar(fullUrl,"archivo",true)}
                                      title={`Ver ${fn}`}
                                    >
                                      <FileText className="h-3 w-3 text-emerald-600" />
                                      <span className="max-w-[120px] truncate">{fn}</span>
                                    </Badge>
                                  )
                                })}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Sin evidencia</span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
