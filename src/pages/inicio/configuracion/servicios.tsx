import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { skipToken } from "@reduxjs/toolkit/query"
import { LayoutListIcon, LoaderCircleIcon, PencilIcon, PlusIcon, PowerIcon } from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/ui/page-header"
import { EmptyState } from "@/components/ui/empty-state"
import { SelectBuscable } from "@/components/ui/select-buscable"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { useGetAreasGestionQuery } from "@/modules/area/api/areaApi"
import { useGetProcedimientosQuery } from "@/modules/procedimiento/api/procedimientoApi"
import {
  useActualizarServicioApoyoMutation,
  useCrearServicioApoyoMutation,
  useGetServiciosApoyoQuery,
  useGetAsignacionesAtencionQuery,
  useAsignarAtencionMutation,
  type ServicioApoyo,
} from "@/modules/servicio-apoyo/servicioApoyoApi"
import { mensajeError } from "@/lib/notify"

interface Borrador {
  id?: number
  areaId: string
  nombre: string
  descripcion: string
  codigoProcedimiento: string
  responsableId: string
  orden: string
}

const vacio: Borrador = { areaId: "", nombre: "", descripcion: "", codigoProcedimiento: "", responsableId: "", orden: "1" }

/**
 * Configuración › Servicios de apoyo: catálogo del formulario estándar.
 * Cada servicio pertenece a un área de apoyo y puede sugerir un procedimiento
 * (por código: siempre se usa su versión vigente).
 */
export function ConfiguracionServiciosPage() {
  const { gestionId, tienePermiso } = usePermisosGestion()
  const puedeEditar = tienePermiso("procedimientos.editar")
  const { currentData: areas = [] } = useGetAreasGestionQuery(gestionId ?? skipToken)
  const areasApoyo = areas.filter((a) => a.tipoGestion === "APOYO")
  const { currentData: servicios = [], isFetching } = useGetServiciosApoyoQuery(
    gestionId ? { unidadGestionId: gestionId, incluirInactivos: puedeEditar } : skipToken,
  )
  const [crear, { isLoading: creando }] = useCrearServicioApoyoMutation()
  const [actualizar, { isLoading: actualizando }] = useActualizarServicioApoyoMutation()
  const [borrador, setBorrador] = useState<Borrador | null>(null)
  const [asignarAtencion, { isLoading: asignando }] = useAsignarAtencionMutation()
  const { currentData: asignaciones = [] } = useGetAsignacionesAtencionQuery(puedeEditar ? undefined : skipToken)

  // Personal responsable del procedimiento (por área + código)
  const responsableDe = (areaId: string | number, codigo?: string | null) =>
    codigo ? asignaciones.find((g) => String(g.area.id) === String(areaId))?.procedimientos.find((p) => p.codigo === codigo)?.responsable ?? null : null
  const personalArea = asignaciones.find((g) => String(g.area.id) === borrador?.areaId)?.personal ?? []
  const nombrePersona = (u: { nombres: string; apellidoPaterno?: string }) => `${u.nombres} ${u.apellidoPaterno ?? ""}`.trim()

  // Procedimientos vigentes del área elegida (para sugerir por código)
  const { currentData: procs } = useGetProcedimientosQuery(
    gestionId && borrador?.areaId
      ? { unidadGestionId: gestionId, areaId: Number(borrador.areaId), soloPrincipales: true, page: 1, limit: 100 }
      : skipToken,
  )
  const opcionesProc = useMemo(() => {
    const items = ((procs?.items ?? []) as { codigo: string; nombre: string; version?: string }[])
    const vistos = new Set<string>()
    return items.filter((p) => !vistos.has(p.codigo) && vistos.add(p.codigo))
      .map((p) => ({ value: p.codigo, label: p.nombre, etiqueta: p.codigo, descripcion: p.version ? `Versión vigente ${p.version}` : undefined }))
  }, [procs])

  const porArea = useMemo(() => {
    const m = new Map<string, ServicioApoyo[]>()
    servicios.forEach((s) => m.set(s.area.nombre, [...(m.get(s.area.nombre) ?? []), s]))
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [servicios])

  const guardar = async () => {
    if (!borrador || !gestionId) return
    if (!borrador.areaId) return toast.error("Elige el área de apoyo.")
    if (!borrador.nombre.trim()) return toast.error("Escribe el nombre del servicio.")
    const data = {
      areaId: Number(borrador.areaId),
      nombre: borrador.nombre.trim(),
      descripcion: borrador.descripcion.trim() || null,
      codigoProcedimiento: borrador.codigoProcedimiento || null,
      orden: Number(borrador.orden) || 1,
    }
    try {
      if (borrador.id) await actualizar({ id: borrador.id, data }).unwrap()
      else await crear({ ...data, unidadGestionId: gestionId }).unwrap()
      const previo = responsableDe(borrador.areaId, borrador.codigoProcedimiento)
      if (borrador.codigoProcedimiento && String(previo?.id ?? "") !== borrador.responsableId) {
        await asignarAtencion({
          areaId: Number(borrador.areaId),
          codigo: borrador.codigoProcedimiento,
          usuarioId: borrador.responsableId ? Number(borrador.responsableId) : null,
        }).unwrap()
      }
      toast.success("Servicio guardado.")
      setBorrador(null)
    } catch (e) { toast.error(mensajeError(e)) }
  }

  const alternarActivo = async (s: ServicioApoyo) => {
    try {
      await actualizar({ id: s.id, data: { activo: !s.activo } }).unwrap()
      toast.success(s.activo ? "Servicio desactivado." : "Servicio activado.")
    } catch (e) { toast.error(mensajeError(e)) }
  }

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
                <BreadcrumbItem className="hidden md:block">Configuración</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem><BreadcrumbPage>Servicios de apoyo</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<LayoutListIcon />}
            title="Servicios de apoyo"
            description="Lo que el personal puede pedir a cada área de apoyo en el formulario estándar. El jefe del área solicitante decide el procedimiento; aquí defines el sugerido."
            actions={puedeEditar ? (
              <Button className="gap-2" onClick={() => setBorrador({ ...vacio, areaId: areasApoyo[0] ? String(areasApoyo[0].id) : "" })}>
                <PlusIcon className="h-4 w-4" /> Nuevo servicio
              </Button>
            ) : undefined}
          />

          {isFetching && !servicios.length ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</div>
          ) : !servicios.length ? (
            <EmptyState icon={<LayoutListIcon />} title="Sin servicios" description="Agrega los servicios que ofrece cada área de apoyo." />
          ) : (
            porArea.map(([area, lista]) => (
              <section key={area} className="overflow-hidden rounded-[14px] border border-border bg-white">
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <p className="font-bold text-brand-ink">{area}</p>
                  <span className="text-xs text-brand-slate">{lista.filter((s) => s.activo).length} activo(s)</span>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Orden</TableHead>
                      <TableHead>Servicio</TableHead>
                      <TableHead>Procedimiento sugerido</TableHead>
                      <TableHead>Personal responsable</TableHead>
                      <TableHead>Estado</TableHead>
                      {puedeEditar && <TableHead className="text-right">Acciones</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lista.map((s) => (
                      <TableRow key={s.id} className={s.activo ? "" : "opacity-60"}>
                        <TableCell className="text-xs text-muted-foreground">{s.orden}</TableCell>
                        <TableCell>
                          <p className="font-semibold">{s.nombre}</p>
                          {s.descripcion && <p className="text-xs text-muted-foreground">{s.descripcion}</p>}
                        </TableCell>
                        <TableCell className="text-xs">
                          {s.codigoProcedimiento ? (
                            s.procedimientoSugerido
                              ? <><span className="font-mono font-bold text-brand-red">{s.procedimientoSugerido.codigo}</span> · {s.procedimientoSugerido.nombre} <span className="text-muted-foreground">(v{s.procedimientoSugerido.version})</span></>
                              : <span className="text-amber-700"><span className="font-mono">{s.codigoProcedimiento}</span> · aún no existe o no está vigente</span>
                          ) : <span className="text-muted-foreground">— El jefe elige</span>}
                        </TableCell>
                        <TableCell className="text-xs">
                          {(() => { const r = responsableDe(s.area.id, s.codigoProcedimiento); return r ? <span className="font-semibold">{nombrePersona(r)}</span> : <span className="text-muted-foreground">—</span> })()}
                        </TableCell>
                        <TableCell>{s.activo ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Activo</Badge> : <Badge variant="secondary">Inactivo</Badge>}</TableCell>
                        {puedeEditar && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button variant="outline" size="sm" className="gap-1" onClick={() => setBorrador({
                                id: s.id, areaId: String(s.area.id), nombre: s.nombre, descripcion: s.descripcion ?? "",
                                codigoProcedimiento: s.codigoProcedimiento ?? "", orden: String(s.orden),
                                responsableId: String(responsableDe(s.area.id, s.codigoProcedimiento)?.id ?? ""),
                              })}><PencilIcon className="h-3.5 w-3.5" />Editar</Button>
                              <Button variant="ghost" size="sm" className="gap-1" disabled={actualizando} onClick={() => void alternarActivo(s)}>
                                <PowerIcon className="h-3.5 w-3.5" />{s.activo ? "Desactivar" : "Activar"}
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            ))
          )}
        </div>

        {borrador && (
          <Dialog open onOpenChange={(o) => !o && setBorrador(null)}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{borrador.id ? "Editar servicio" : "Nuevo servicio"}</DialogTitle>
                <DialogDescription>Aparece en el formulario estándar cuando el personal elige el área de apoyo.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-3">
                <label className="grid gap-1.5 text-sm font-medium">Área de apoyo *
                  <SelectBuscable value={borrador.areaId} onChange={(v) => setBorrador({ ...borrador, areaId: v, codigoProcedimiento: "", responsableId: "" })}
                    opciones={areasApoyo.map((a) => ({ value: String(a.id), label: a.nombre }))} placeholder="Selecciona el área" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Nombre del servicio *
                  <Input value={borrador.nombre} maxLength={120} placeholder="Ej. Soporte" onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Descripción
                  <Textarea rows={2} value={borrador.descripcion} placeholder="Ayuda al personal a elegir el servicio correcto" onChange={(e) => setBorrador({ ...borrador, descripcion: e.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Procedimiento sugerido
                  <SelectBuscable value={borrador.codigoProcedimiento} onChange={(v) => setBorrador({ ...borrador, codigoProcedimiento: v, responsableId: String(responsableDe(borrador.areaId, v)?.id ?? "") })}
                    opciones={opcionesProc} limpiable buscadorDesde={1} disabled={!borrador.areaId}
                    placeholder="Opcional: el jefe lo elige" placeholderBusqueda="Buscar por código o nombre…" />
                  <span className="text-xs font-normal text-muted-foreground">Se guarda por código: al publicar una versión nueva se usa la vigente.</span>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Personal responsable del procedimiento
                  <SelectBuscable value={borrador.responsableId} onChange={(v) => setBorrador({ ...borrador, responsableId: v })}
                    opciones={personalArea.map((u) => ({ value: String(u.id), label: nombrePersona(u), descripcion: u.username }))}
                    limpiable buscadorDesde={6} disabled={!borrador.codigoProcedimiento}
                    placeholder={borrador.codigoProcedimiento ? "Opcional: el jefe lo elige al derivar" : "Primero elige el procedimiento"} />
                  <span className="text-xs font-normal text-muted-foreground">Al derivar una solicitud de este procedimiento se autocompleta con esta persona; el jefe del área puede cambiarla.</span>
                </label>
                <label className="grid w-28 gap-1.5 text-sm font-medium">Orden
                  <Input type="number" min={1} value={borrador.orden} onChange={(e) => setBorrador({ ...borrador, orden: e.target.value })} />
                </label>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setBorrador(null)}>Cancelar</Button>
                <Button disabled={creando || actualizando || asignando} onClick={() => void guardar()}>
                  {(creando || actualizando) && <LoaderCircleIcon className="mr-1.5 h-4 w-4 animate-spin" />}Guardar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </SidebarInset>
    </SidebarProvider>
  )
}
