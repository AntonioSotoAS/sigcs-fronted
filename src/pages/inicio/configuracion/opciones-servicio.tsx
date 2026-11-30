import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { skipToken } from "@reduxjs/toolkit/query"
import { ListChecksIcon, LoaderCircleIcon, PencilIcon, PlusIcon, PowerIcon } from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/ui/page-header"
import { EmptyState } from "@/components/ui/empty-state"
import { SelectBuscable } from "@/components/ui/select-buscable"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { useGetAreasGestionQuery } from "@/modules/area/api/areaApi"
import { useGetProcedimientosQuery } from "@/modules/procedimiento/api/procedimientoApi"
import { useGetFormatosProcedimientoQuery } from "@/modules/formato/api/formatoApi"
import {
  useActualizarOpcionServicioMutation,
  useCrearOpcionServicioMutation,
  useGetOpcionesServicioQuery,
  useGetServiciosApoyoQuery,
  type OpcionServicio,
} from "@/modules/servicio-apoyo/servicioApoyoApi"
import { mensajeError } from "@/lib/notify"
import { FormatoDinamico } from "@/formatos/FormatoDinamico"
import { useFormatoDef } from "@/formatos/registro"
import { useContextoFormato } from "@/formatos/contexto"
import { diferenciaValores, fusionarValores } from "@/formatos/prefill"

interface Borrador {
  id?: number
  servicioId: string
  nombre: string
  areaId: string
  codigoProcedimiento: string
  codigoFormato: string
  /** Solo los campos que la opción deja llenos en el formato */
  valoresFormato?: Record<string, unknown>
  orden: string
}

const vacio: Borrador = { servicioId: "", nombre: "", areaId: "", codigoProcedimiento: "", codigoFormato: "", orden: "1" }

/**
 * Configuración › Opciones de servicio: lo que el solicitante elige dentro de un servicio
 * (ej. Soporte → «Mi PC no prende») y con qué área, procedimiento y formato digital se atiende.
 */
export function ConfiguracionOpcionesServicioPage() {
  const { gestionId, tienePermiso } = usePermisosGestion()
  const puedeEditar = tienePermiso("procedimientos.editar")
  const { currentData: areas = [] } = useGetAreasGestionQuery(gestionId ?? skipToken)
  const areasApoyo = areas.filter((a) => a.tipoGestion === "APOYO")
  const { currentData: servicios = [] } = useGetServiciosApoyoQuery(gestionId ? { unidadGestionId: gestionId, incluirInactivos: puedeEditar } : skipToken)
  const { currentData: opciones = [], isFetching } = useGetOpcionesServicioQuery(
    gestionId ? { unidadGestionId: gestionId, incluirInactivos: puedeEditar } : skipToken,
  )
  const [crear, { isLoading: creando }] = useCrearOpcionServicioMutation()
  const [actualizar, { isLoading: actualizando }] = useActualizarOpcionServicioMutation()
  const [borrador, setBorrador] = useState<Borrador | null>(null)

  // Área efectiva: la elegida o la del servicio
  const servicioSel = servicios.find((s) => String(s.id) === borrador?.servicioId)
  const areaEfectiva = borrador?.areaId || (servicioSel ? String(servicioSel.area.id) : "")

  const { currentData: procs } = useGetProcedimientosQuery(
    gestionId && areaEfectiva ? { unidadGestionId: gestionId, areaId: Number(areaEfectiva), soloPrincipales: true, page: 1, limit: 100 } : skipToken,
  )
  const listaProcs = useMemo(() => {
    const items = (procs?.items ?? []) as { id: number; codigo: string; nombre: string; version?: string }[]
    const vistos = new Set<string>()
    return items.filter((p) => !vistos.has(p.codigo) && vistos.add(p.codigo))
  }, [procs])
  const procSel = listaProcs.find((p) => p.codigo === borrador?.codigoProcedimiento)
  const { currentData: formatos = [] } = useGetFormatosProcedimientoQuery(procSel ? { procedimientoId: procSel.id } : skipToken)
  const formatosRegistro = formatos.filter((f) => f.activo && f.momento === "REGISTRO")
  const formatoSel = formatosRegistro.find((f) => f.codigo === borrador?.codigoFormato)
  const { def: defFormato } = useFormatoDef(formatoSel?.codigo, formatoSel?.revision)
  // Contexto vacío: así lo que se guarda es solo lo que fija la opción, no los datos de quien configura
  const contextoVacio = useContextoFormato(null, null)
  const baseFormato = useMemo(() => (defFormato ? defFormato.valoresIniciales({ ...contextoVacio, usuario: undefined }) : undefined), [defFormato, contextoVacio])

  const porServicio = useMemo(() => {
    const m = new Map<string, OpcionServicio[]>()
    opciones.forEach((o) => {
      const k = `${o.servicio.area.nombre} › ${o.servicio.nombre}`
      m.set(k, [...(m.get(k) ?? []), o])
    })
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [opciones])

  const guardar = async () => {
    if (!borrador || !gestionId) return
    if (!borrador.servicioId) return toast.error("Elige el servicio de apoyo.")
    if (!borrador.nombre.trim()) return toast.error("Escribe el nombre de la opción.")
    const data = {
      servicioId: Number(borrador.servicioId),
      nombre: borrador.nombre.trim(),
      areaId: borrador.areaId ? Number(borrador.areaId) : null,
      codigoProcedimiento: borrador.codigoProcedimiento || null,
      codigoFormato: borrador.codigoFormato || null,
      valoresFormato: borrador.codigoFormato ? borrador.valoresFormato ?? null : null,
      orden: Number(borrador.orden) || 1,
    }
    try {
      if (borrador.id) await actualizar({ id: borrador.id, data }).unwrap()
      else await crear({ ...data, unidadGestionId: gestionId }).unwrap()
      toast.success("Opción guardada.")
      setBorrador(null)
    } catch (e) { toast.error(mensajeError(e)) }
  }

  const alternarActivo = async (o: OpcionServicio) => {
    try {
      await actualizar({ id: o.id, data: { activo: !o.activo } }).unwrap()
      toast.success(o.activo ? "Opción desactivada." : "Opción activada.")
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
                <BreadcrumbItem><BreadcrumbPage>Opciones de servicio</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<ListChecksIcon />}
            title="Opciones de servicio"
            description="Lo que el solicitante elige dentro de cada servicio (ej. Soporte → «Mi PC no prende») y con qué área, procedimiento y formato digital se atiende."
            actions={puedeEditar ? (
              <Button className="gap-2" onClick={() => setBorrador({ ...vacio, servicioId: servicios[0] ? String(servicios[0].id) : "" })}>
                <PlusIcon className="h-4 w-4" /> Nueva opción
              </Button>
            ) : undefined}
          />

          {isFetching && !opciones.length ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</div>
          ) : !opciones.length ? (
            <EmptyState icon={<ListChecksIcon />} title="Sin opciones" description="Agrega las opciones de cada servicio de apoyo." />
          ) : (
            porServicio.map(([grupo, lista]) => (
              <section key={grupo} className="overflow-hidden rounded-[14px] border border-border bg-white">
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <p className="font-bold text-brand-ink">{grupo}</p>
                  <span className="text-xs text-brand-slate">{lista.filter((o) => o.activo).length} activa(s)</span>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Orden</TableHead>
                      <TableHead>Opción</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Procedimiento</TableHead>
                      <TableHead>Formato digital</TableHead>
                      <TableHead>Estado</TableHead>
                      {puedeEditar && <TableHead className="text-right">Acciones</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lista.map((o) => (
                      <TableRow key={o.id} className={o.activo ? "" : "opacity-60"}>
                        <TableCell className="text-xs text-muted-foreground">{o.orden}</TableCell>
                        <TableCell className="font-semibold">{o.nombre}</TableCell>
                        <TableCell className="text-xs">{o.area.nombre}</TableCell>
                        <TableCell className="text-xs">
                          {o.procedimiento ? <>{o.procedimiento.nombre} <span className="text-muted-foreground">(v{o.procedimiento.version})</span></>
                            : o.codigoProcedimiento ? <span className="text-amber-700">No vigente en {o.area.nombre}</span>
                              : <span className="text-muted-foreground">— El jefe elige</span>}
                        </TableCell>
                        <TableCell className="text-xs">
                          {o.formato ? <>{o.formato.anexo ? `${o.formato.anexo} · ` : ""}{o.formato.nombre}</>
                            : o.codigoFormato ? <span className="text-amber-700">No disponible</span>
                              : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>{o.activo ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Activa</Badge> : <Badge variant="secondary">Inactiva</Badge>}</TableCell>
                        {puedeEditar && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button variant="outline" size="sm" className="gap-1" onClick={() => setBorrador({
                                id: o.id, servicioId: String(o.servicio.id), nombre: o.nombre, areaId: o.areaPropia ? String(o.area.id) : "",
                                codigoProcedimiento: o.codigoProcedimiento ?? "", codigoFormato: o.codigoFormato ?? "", orden: String(o.orden),
                                valoresFormato: o.valoresFormato ?? undefined,
                              })}><PencilIcon className="h-3.5 w-3.5" />Editar</Button>
                              <Button variant="ghost" size="sm" className="gap-1" disabled={actualizando} onClick={() => void alternarActivo(o)}>
                                <PowerIcon className="h-3.5 w-3.5" />{o.activo ? "Desactivar" : "Activar"}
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
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
              <DialogHeader>
                <DialogTitle>{borrador.id ? "Editar opción" : "Nueva opción"}</DialogTitle>
                <DialogDescription>El solicitante la elige dentro del servicio; define a dónde va y con qué se atiende.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-3">
                <label className="grid gap-1.5 text-sm font-medium">Servicio de apoyo *
                  <SelectBuscable value={borrador.servicioId}
                    onChange={(v) => setBorrador({ ...borrador, servicioId: v, areaId: "", codigoProcedimiento: "", codigoFormato: "" })}
                    opciones={servicios.map((s) => ({ value: String(s.id), label: s.nombre, descripcion: s.area.nombre }))} placeholder="Selecciona el servicio" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Nombre de la opción *
                  <Input value={borrador.nombre} maxLength={150} placeholder="Ej. Mi PC no prende" onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Área
                  <SelectBuscable value={borrador.areaId} limpiable
                    onChange={(v) => setBorrador({ ...borrador, areaId: v, codigoProcedimiento: "", codigoFormato: "" })}
                    opciones={areasApoyo.map((a) => ({ value: String(a.id), label: a.nombre }))}
                    placeholder={servicioSel ? `La del servicio (${servicioSel.area.nombre})` : "Primero elige el servicio"} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Procedimiento
                  <SelectBuscable value={borrador.codigoProcedimiento} limpiable buscadorDesde={1} disabled={!areaEfectiva}
                    onChange={(v) => setBorrador({ ...borrador, codigoProcedimiento: v, codigoFormato: "", valoresFormato: undefined })}
                    opciones={listaProcs.map((p) => ({ value: p.codigo, label: p.nombre, descripcion: p.version ? `Versión vigente ${p.version}` : undefined }))}
                    placeholder="Opcional: el jefe lo elige" placeholderBusqueda="Buscar por nombre…" />
                  <span className="text-xs font-normal text-muted-foreground">Se guarda por código: al publicar una versión nueva se usa la vigente.</span>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Formato digital (lo llena el solicitante)
                  <SelectBuscable value={borrador.codigoFormato} limpiable disabled={!procSel}
                    onChange={(v) => setBorrador({ ...borrador, codigoFormato: v, valoresFormato: undefined })}
                    opciones={formatosRegistro.map((f) => ({ value: f.codigo, label: `${f.anexo ? `${f.anexo} · ` : ""}${f.nombre}`, descripcion: `${f.codigo} rev. ${f.revision}` }))}
                    placeholder={!procSel ? "Primero elige el procedimiento" : formatosRegistro.length ? "Opcional" : "Este procedimiento no tiene formatos de registro"} />
                  <span className="text-xs font-normal text-muted-foreground">Solo aparecen los formatos configurados con el momento «Registro».</span>
                </label>
                {formatoSel && defFormato && baseFormato !== undefined && (
                  <div className="grid gap-1.5 text-sm font-medium">
                    Llenado previo del formato (opcional)
                    <span className="text-xs font-normal text-muted-foreground">Marca lo que esta opción deja lleno al solicitante (ej. la casilla del asunto). Solo se guarda lo que cambies.</span>
                    <div className="max-h-[50vh] overflow-y-auto rounded-[10px] border bg-muted/20 p-3">
                      <FormatoDinamico codigo={formatoSel.codigo} revision={formatoSel.revision} modo="formulario"
                        valor={fusionarValores(baseFormato, borrador.valoresFormato)} contexto={contextoVacio}
                        onChange={(v) => setBorrador({ ...borrador, valoresFormato: diferenciaValores(baseFormato, v) })} />
                    </div>
                  </div>
                )}
                <label className="grid w-28 gap-1.5 text-sm font-medium">Orden
                  <Input type="number" min={1} value={borrador.orden} onChange={(e) => setBorrador({ ...borrador, orden: e.target.value })} />
                </label>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setBorrador(null)}>Cancelar</Button>
                <Button disabled={creando || actualizando} onClick={() => void guardar()}>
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
