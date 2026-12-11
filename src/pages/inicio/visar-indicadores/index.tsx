import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Building2Icon, FileTextIcon, BadgeCheckIcon, ShieldCheckIcon, EyeIcon, FolderSearchIcon, LoaderCircleIcon, MessageSquareWarningIcon, SearchIcon, StampIcon } from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { PageHeader } from "@/components/ui/page-header"
import { EmptyState } from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SelectNativo } from "@/components/ui/select-nativo"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EstadoVisadoBadge } from "@/components/procedimientos/EstadoVisadoBadge"
import { fechaHora } from "@/lib/fecha-hora"
import { EvidenciasIndicadorDialog } from "@/components/procedimientos/EvidenciasIndicadorDialog"
import { VisarIndicadorDialog } from "@/components/procedimientos/VisarIndicadorDialog"
import {
  useGetBandejaVisadoQuery,
  useGetPermisoVisadoQuery,
  useObservarIndicadorMutation,
  type EstadoVisado,
  type FormatoHistorico,
} from "@/modules/formato/api/formatoApi"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import { useAppSelector } from "@/store/hooks"
import { esSuperadmin } from "@/modules/auth/utils/es-superadmin"
import { mensajeError } from "@/lib/notify"
import { cn } from "@/lib/utils"

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

type Pestana = EstadoVisado | "TODOS"
const PESTANAS: { id: Pestana; titulo: string }[] = [
  { id: "PENDIENTE", titulo: "Pendientes" },
  { id: "VISADO", titulo: "Visados" },
  { id: "OBSERVADO", titulo: "Observados" },
  { id: "TODOS", titulo: "Todos" },
]

/** Bandeja del Coordinador del SGC: revisa y visa los indicadores que suben las áreas. */
export function VisarIndicadoresPage() {
  const gestionId = gestionActivaId() ?? 0
  // El superadmin puede todo; el resto, si tiene el rol Coordinador del SGC en la gestión
  const superadmin = esSuperadmin(useAppSelector((s) => s.auth.user))
  const { data: permiso, isLoading: cargandoPermiso } = useGetPermisoVisadoQuery(gestionId, { skip: !gestionId || superadmin })
  const puede = superadmin || !!permiso?.puedeVisar
  const { data: todos = [], isLoading, isFetching, isError, error } = useGetBandejaVisadoQuery({ gestionId, estado: "TODOS" }, { skip: !puede || !gestionId })
  const { descargar } = useArchivoAutorizado()
  const [pestana, setPestana] = useState<Pestana>("PENDIENTE")
  const [busqueda, setBusqueda] = useState("")
  const [areaFiltro, setAreaFiltro] = useState("")
  const [porVisar, setPorVisar] = useState<FormatoHistorico | null>(null)
  const [porObservar, setPorObservar] = useState<FormatoHistorico | null>(null)
  const [evidencias, setEvidencias] = useState<FormatoHistorico | null>(null)

  const estadoDe = (h: FormatoHistorico): EstadoVisado => h.estadoVisado ?? "PENDIENTE"
  const conteo = useMemo(() => {
    const c: Record<Pestana, number> = { PENDIENTE: 0, VISADO: 0, OBSERVADO: 0, TODOS: todos.length }
    todos.forEach((h) => { c[estadoDe(h)]++ })
    return c
  }, [todos])

  const areaDe = (h: FormatoHistorico) => h.procedimiento?.area?.nombre ?? "Sin área"
  const enPestana = todos.filter((h) => pestana === "TODOS" || estadoDe(h) === pestana)
  // Áreas con indicadores en la pestaña actual (para el filtro)
  const areas = [...enPestana.reduce((m, h) => m.set(areaDe(h), (m.get(areaDe(h)) ?? 0) + 1), new Map<string, number>())]
    .sort((a, b) => a[0].localeCompare(b[0]))
  const visibles = enPestana
    .filter((h) => !areaFiltro || areaDe(h) === areaFiltro)
    .filter((h) => {
      const q = sinTildes(busqueda.trim())
      if (!q) return true
      return sinTildes(`${h.titulo} ${h.procedimiento?.codigo ?? ""} ${h.procedimiento?.nombre ?? ""} ${areaDe(h)}`).includes(q)
    })
    // Pendientes: los más antiguos primero (orden de llegada)
    .sort((a, b) => (pestana === "PENDIENTE" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)))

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
                <BreadcrumbItem className="hidden md:block">Inicio</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem><BreadcrumbPage>Visar indicadores</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-5 p-4 md:p-8">
          <PageHeader icon={<StampIcon />} title="Visar indicadores" description="Revisa los indicadores que suben las áreas. Al visarlo, el PDF queda con el sello del Coordinador del SGC."
            actions={<a href="/verificar" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border bg-white px-3 text-sm font-medium hover:border-green-600 hover:text-green-800"><ShieldCheckIcon className="h-4 w-4 text-green-700" />Verificar visado</a>} />

          {!gestionId ? (
            <EmptyState icon={<StampIcon />} title="Elige una unidad de gestión" description="Selecciona la unidad de gestión para ver sus indicadores." />
          ) : cargandoPermiso ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</p>
          ) : !puede ? (
            <EmptyState icon={<StampIcon />} title="Sin acceso" description="Solo el Coordinador del SGC puede visar indicadores." />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap gap-1 rounded-[12px] border bg-white p-1">
                  {PESTANAS.map((p) => (
                    <button key={p.id} type="button" onClick={() => setPestana(p.id)}
                      className={cn("flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold transition-colors",
                        pestana === p.id ? "bg-brand-red text-white" : "text-muted-foreground hover:bg-muted hover:text-brand-ink")}>
                      {p.titulo}
                      <span className={cn("rounded-full px-1.5 text-[10px]", pestana === p.id ? "bg-white/25" : p.id === "PENDIENTE" && conteo.PENDIENTE ? "bg-amber-100 text-amber-800" : "bg-muted")}>
                        {conteo[p.id]}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="relative min-w-[220px] flex-1">
                  <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por indicador, procedimiento o área…" className="h-9 pl-9 text-sm" />
                </div>
                <SelectNativo value={areaFiltro} onChange={(e) => setAreaFiltro(e.target.value)} aria-label="Filtrar por área" className="w-56">
                  <option value="">Todas las áreas ({enPestana.length})</option>
                  {areas.map(([a, n]) => <option key={a} value={a}>{a} ({n})</option>)}
                </SelectNativo>
                {isFetching && <LoaderCircleIcon className="h-4 w-4 animate-spin text-muted-foreground" />}
              </div>

              {isError ? (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  No se pudo cargar la bandeja: {mensajeError(error)}. Si acabas de actualizar el sistema, reinicia el backend.
                </p>
              ) : isLoading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando indicadores…</p>
              ) : !visibles.length ? (
                <EmptyState icon={pestana === "PENDIENTE" ? <BadgeCheckIcon /> : <StampIcon />}
                  title={pestana === "PENDIENTE" ? "No hay indicadores pendientes" : "Sin indicadores"}
                  description={pestana === "PENDIENTE" ? "Todos los indicadores subidos ya fueron revisados." : "No hay indicadores en esta lista."} />
              ) : (
                <div className="space-y-6">
                  {[...new Set(visibles.map(areaDe))].sort((a, b) => a.localeCompare(b)).map((area) => {
                    const deArea = visibles.filter((h) => areaDe(h) === area)
                    return (
                <section key={area} className="space-y-3">
                  <h2 className="flex items-center gap-2 border-b pb-1.5 text-sm font-bold uppercase tracking-wide text-brand-ink">
                    <Building2Icon className="h-4 w-4 text-brand-red" />Área: {area}
                    <span className="rounded-full bg-muted px-2 text-[11px] font-semibold text-muted-foreground">{deArea.length}</span>
                  </h2>
                <ul className="space-y-3">
                  {deArea.map((h) => {
                    const estado = estadoDe(h)
                    return (
                      <li key={h.id} className={cn("rounded-[14px] border bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,.04)]",
                        estado === "PENDIENTE" && "border-l-4 border-l-amber-400", estado === "VISADO" && "border-l-4 border-l-green-600", estado === "OBSERVADO" && "border-l-4 border-l-red-500")}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              <span className="inline-flex items-center gap-1 rounded-md bg-brand-red px-1.5 py-0.5 text-[10px] font-bold text-white"><Building2Icon className="h-3 w-3" />{areaDe(h)}</span>
                              {h.procedimiento?.codigo}{h.procedimiento?.nombre && h.procedimiento.nombre !== h.procedimiento.codigo ? ` · ${h.procedimiento.nombre}` : ""}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-brand-ink">{h.titulo}</p>
                              <EstadoVisadoBadge h={h} detalle />
                            </div>
                            <p className="text-xs text-muted-foreground">
                              <span className="font-semibold text-brand-ink">
                                {h.fechaHasta ? `Periodo del ${fecha(h.fechaDocumento)} al ${fecha(h.fechaHasta)}` : `${fecha(h.fechaDocumento)} · sin periodo`}
                              </span>
                              {h.subidoPor && <> · Subido por {h.subidoPor.nombres} {h.subidoPor.apellidoPaterno} el {fechaHora(h.createdAt)}</>}
                            </p>
                            {h.anexos.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {h.anexos.map((a) => (
                                  <span key={`${a.codigo}-${a.revision}`} title={a.nombre} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-red-dark">
                                    {a.anexo ? <strong>{a.anexo}</strong> : null}<span className="font-mono">{a.codigo}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                            <p className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                              <FileTextIcon className="h-3.5 w-3.5" />
                              <strong className="text-brand-ink">Documentos a revisar:</strong> PDF del indicador ({h.nombreArchivo})
                              {h.fechaHasta ? ` + evidencias del periodo${h.anexos.length ? ` de ${h.anexos.length} anexo${h.anexos.length === 1 ? "" : "s"}` : ""} (botón «Evidencias»)` : " · sin periodo: no se pueden reunir evidencias"}
                            </p>
                            {estado === "OBSERVADO" && h.observacionVisado && (
                              <p className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-800"><strong>Observación:</strong> {h.observacionVisado}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo, true)}>
                              <EyeIcon className="h-3.5 w-3.5" /> {estado === "VISADO" ? "Ver PDF visado" : "Ver PDF"}
                            </Button>
                            {h.fechaHasta && h.procedimiento && (
                              <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => setEvidencias(h)}>
                                <FolderSearchIcon className="h-3.5 w-3.5" /> Evidencias
                              </Button>
                            )}
                            {estado !== "VISADO" && (
                              <>
                                <Button type="button" variant="outline" size="sm" className="gap-1 text-red-700 hover:text-red-800" onClick={() => setPorObservar(h)}>
                                  <MessageSquareWarningIcon className="h-3.5 w-3.5" /> Observar
                                </Button>
                                <Button type="button" size="sm" className="gap-1 bg-green-700 text-white hover:bg-green-800" onClick={() => setPorVisar(h)}>
                                  <StampIcon className="h-3.5 w-3.5" /> Visar
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
                </section>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </SidebarInset>

      {porVisar && <VisarIndicadorDialog h={porVisar} onClose={() => setPorVisar(null)} />}
      {porObservar && <ObservarDialog h={porObservar} onClose={() => setPorObservar(null)} />}
      {evidencias?.procedimiento && (
        <EvidenciasIndicadorDialog indicador={evidencias} procedimiento={evidencias.procedimiento} onClose={() => setEvidencias(null)} />
      )}
    </SidebarProvider>
  )
}

/** Devuelve el indicador al área con una observación. */
function ObservarDialog({ h, onClose }: { h: FormatoHistorico; onClose: () => void }) {
  const [observar, { isLoading }] = useObservarIndicadorMutation()
  const [texto, setTexto] = useState(h.observacionVisado ?? "")
  const confirmar = async () => {
    try {
      await observar({ id: h.id, observacion: texto.trim() }).unwrap()
      toast.success("Indicador observado. El área verá tu comentario.")
      onClose()
    } catch (e) {
      toast.error(mensajeError(e))
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && !isLoading && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Observar indicador</DialogTitle>
          <DialogDescription>{h.titulo}</DialogDescription>
        </DialogHeader>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">¿Qué debe corregir el área?</span>
          <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} placeholder="Ej.: el periodo no coincide con el informe; falta el Anexo 3…" disabled={isLoading} />
        </label>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
          <Button type="button" className="gap-1.5" onClick={() => void confirmar()} disabled={isLoading || !texto.trim()}>
            {isLoading && <LoaderCircleIcon className="h-4 w-4 animate-spin" />}Enviar observación
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
