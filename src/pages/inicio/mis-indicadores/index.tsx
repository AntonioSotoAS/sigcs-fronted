import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import toast from "react-hot-toast"
import { ChartColumnIcon, PlusIcon, ExternalLinkIcon, EyeIcon, FileUpIcon, FolderSearchIcon, LoaderCircleIcon, PencilIcon, SearchIcon } from "lucide-react"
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
import { SelectBuscable } from "@/components/ui/select-buscable"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EstadoVisadoBadge } from "@/components/procedimientos/EstadoVisadoBadge"
import { EvidenciasIndicadorDialog } from "@/components/procedimientos/EvidenciasIndicadorDialog"
import { IndicadorDialog } from "@/components/procedimientos/PdfIndicadores"
import { EliminarIndicadorBoton } from "@/components/procedimientos/EliminarIndicadorBoton"
import {
  useGetMisIndicadoresQuery,
  useGetPermisoMisIndicadoresQuery,
  useReemplazarArchivoIndicadorMutation,
  type EstadoVisado,
  type FormatoHistorico,
} from "@/modules/formato/api/formatoApi"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import { useAppSelector } from "@/store/hooks"
import { esSuperadmin } from "@/modules/auth/utils/es-superadmin"
import { mensajeError } from "@/lib/notify"
import { fechaHora } from "@/lib/fecha-hora"
import { cn } from "@/lib/utils"

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

type Pestana = EstadoVisado | "TODOS"
const PESTANAS: { id: Pestana; titulo: string; tono: string }[] = [
  { id: "OBSERVADO", titulo: "Observados", tono: "bg-red-100 text-red-800" },
  { id: "PENDIENTE", titulo: "Pendientes", tono: "bg-amber-100 text-amber-800" },
  { id: "VISADO", titulo: "Visados", tono: "bg-green-100 text-green-800" },
  { id: "TODOS", titulo: "Todos", tono: "bg-muted" },
]

/**
 * Jefes de área (y quien sube indicadores): seguimiento de sus indicadores.
 * Ven los pendientes de visado, los observados (para corregirlos) y los visados.
 */
export function MisIndicadoresPage() {
  const gestionId = gestionActivaId() ?? 0
  const superadmin = esSuperadmin(useAppSelector((s) => s.auth.user))
  const { data: permiso, isLoading: cargandoPermiso } = useGetPermisoMisIndicadoresQuery(gestionId, { skip: !gestionId })
  const puede = superadmin || !!permiso?.puede
  const { data: todos = [], isLoading, isFetching, isError, error } = useGetMisIndicadoresQuery(gestionId, { skip: !puede || !gestionId })
  const { descargar } = useArchivoAutorizado()
  const [reemplazar, { isLoading: reemplazando }] = useReemplazarArchivoIndicadorMutation()
  const archivoRef = useRef<HTMLInputElement>(null)
  const [paraReemplazar, setParaReemplazar] = useState<FormatoHistorico | null>(null)
  const [editar, setEditar] = useState<FormatoHistorico | null>(null)
  const [evidencias, setEvidencias] = useState<FormatoHistorico | null>(null)
  const [busqueda, setBusqueda] = useState("")
  const [areaFiltro, setAreaFiltro] = useState("")
  // Subir: primero se elige el procedimiento, luego el PDF, periodo y anexos
  const [eligiendo, setEligiendo] = useState(false)
  const [procId, setProcId] = useState("")
  const [areaSubir, setAreaSubir] = useState("")
  const [subirEn, setSubirEn] = useState<{ id: number; codigo: string } | null>(null)
  const misProcedimientos = permiso?.procedimientos ?? []

  const estadoDe = (h: FormatoHistorico): EstadoVisado => h.estadoVisado ?? "PENDIENTE"
  const conteo: Record<Pestana, number> = { PENDIENTE: 0, VISADO: 0, OBSERVADO: 0, TODOS: todos.length }
  todos.forEach((h) => { conteo[estadoDe(h)]++ })
  // Se abre en «Observados» si hay algo por corregir
  const [pestana, setPestana] = useState<Pestana | null>(null)
  const activa: Pestana = pestana ?? (conteo.OBSERVADO ? "OBSERVADO" : "PENDIENTE")

  const areaDe = (h: FormatoHistorico) => h.procedimiento?.area?.nombre ?? "Sin área"
  const enPestana = todos.filter((h) => activa === "TODOS" || estadoDe(h) === activa)
  // Áreas con indicadores en la pestaña actual, con su cantidad
  const areas = [...enPestana.reduce((m, h) => m.set(areaDe(h), (m.get(areaDe(h)) ?? 0) + 1), new Map<string, number>())]
    .sort((a, b) => a[0].localeCompare(b[0]))
  const visibles = enPestana
    .filter((h) => !areaFiltro || areaDe(h) === areaFiltro)
    .filter((h) => {
      const q = sinTildes(busqueda.trim())
      return !q || sinTildes(`${h.titulo} ${h.procedimiento?.codigo ?? ""} ${h.procedimiento?.nombre ?? ""}`).includes(q)
    })

  const elegirArchivo = (h: FormatoHistorico) => {
    setParaReemplazar(h)
    archivoRef.current?.click()
  }
  const subirCorreccion = async (file: File | undefined) => {
    const h = paraReemplazar
    setParaReemplazar(null)
    if (!file || !h) return
    if (!/\.pdf$/i.test(file.name)) return void toast.error("Elige un archivo PDF.")
    try {
      await reemplazar({ id: h.id, file }).unwrap()
      toast.success("PDF reemplazado. El indicador vuelve a estar pendiente de visado.")
    } catch (e) {
      toast.error(mensajeError(e))
    }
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
                <BreadcrumbItem className="hidden md:block">Inicio</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem><BreadcrumbPage>Mis indicadores</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-5 p-4 md:p-8">
          <PageHeader icon={<ChartColumnIcon />} title="Mis indicadores"
            description="Sube tus indicadores y haz su seguimiento: pendientes de visado, observados por el Coordinador del SGC y visados. Solo los visados se publican en el procedimiento."
            actions={misProcedimientos.length > 0 ? (
              <Button type="button" className="gap-1.5" onClick={() => {
                const areasUnicas = [...new Set(misProcedimientos.map((p) => p.area?.nombre ?? "Sin área"))]
                setAreaSubir(areasUnicas.length === 1 ? areasUnicas[0] : "")
                setProcId(misProcedimientos.length === 1 ? String(misProcedimientos[0].id) : "")
                setEligiendo(true)
              }}>
                <PlusIcon className="h-4 w-4" /> Subir indicador
              </Button>
            ) : undefined} />
          <input ref={archivoRef} type="file" accept=".pdf" className="hidden" onChange={(e) => { void subirCorreccion(e.target.files?.[0]); e.target.value = "" }} />

          {!gestionId ? (
            <EmptyState icon={<ChartColumnIcon />} title="Elige una unidad de gestión" description="Selecciona la unidad de gestión para ver tus indicadores." />
          ) : cargandoPermiso ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</p>
          ) : !puede ? (
            <EmptyState icon={<ChartColumnIcon />} title="Sin indicadores a cargo" description="Este módulo es para los jefes de área y quienes suben indicadores." />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap gap-1 rounded-[12px] border bg-white p-1">
                  {PESTANAS.map((p) => (
                    <button key={p.id} type="button" onClick={() => setPestana(p.id)}
                      className={cn("flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold transition-colors",
                        activa === p.id ? "bg-brand-red text-white" : "text-muted-foreground hover:bg-muted hover:text-brand-ink")}>
                      {p.titulo}
                      <span className={cn("rounded-full px-1.5 text-[10px]", activa === p.id ? "bg-white/25" : conteo[p.id] && p.id !== "TODOS" ? p.tono : "bg-muted")}>{conteo[p.id]}</span>
                    </button>
                  ))}
                </div>
                <div className="relative min-w-[220px] flex-1">
                  <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por indicador o procedimiento…" className="h-9 pl-9 text-sm" />
                </div>
                <SelectNativo value={areaFiltro} onChange={(e) => setAreaFiltro(e.target.value)} aria-label="Filtrar por área" className="w-56">
                  <option value="">Todas las áreas ({enPestana.length})</option>
                  {areas.map(([a, n]) => <option key={a} value={a}>{a} ({n})</option>)}
                  {areaFiltro && !areas.some(([a]) => a === areaFiltro) && <option value={areaFiltro}>{areaFiltro} (0)</option>}
                </SelectNativo>
                {(isFetching || reemplazando) && <LoaderCircleIcon className="h-4 w-4 animate-spin text-muted-foreground" />}
              </div>

              {isError ? (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  No se pudieron cargar tus indicadores: {mensajeError(error)}. Si acabas de actualizar el sistema, reinicia el backend.
                </p>
              ) : isLoading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando indicadores…</p>
              ) : !visibles.length ? (
                <EmptyState icon={<ChartColumnIcon />}
                  title={activa === "OBSERVADO" ? "Nada por corregir" : activa === "PENDIENTE" ? "Sin indicadores pendientes" : "Sin indicadores"}
                  description={todos.length ? "No hay indicadores en esta lista." : "Sube indicadores desde la pestaña «Indicadores» de cada procedimiento."} />
              ) : (
                <ul className="space-y-3">
                  {visibles.map((h) => {
                    const estado = estadoDe(h)
                    return (
                      <li key={h.id} className={cn("rounded-[14px] border bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,.04)]",
                        estado === "PENDIENTE" && "border-l-4 border-l-amber-400", estado === "VISADO" && "border-l-4 border-l-green-600", estado === "OBSERVADO" && "border-l-4 border-l-red-500")}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              {h.procedimiento?.area?.nombre && <span className="mr-1.5 rounded-md bg-brand-red px-1.5 py-0.5 text-[10px] font-bold text-white">{h.procedimiento.area.nombre}</span>}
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
                            {estado === "OBSERVADO" && h.observacionVisado && (
                              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                                <p><strong>Observación del Coordinador del SGC:</strong> {h.observacionVisado}</p>
                                <p className="mt-1 text-[11px] text-red-700/80">Corrígelo con «Editar» (periodo y anexos) o «Reemplazar PDF»: volverá a quedar pendiente de visado.</p>
                              </div>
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
                            {estado !== "VISADO" && h.procedimiento && (
                              <>
                                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => setEditar(h)}>
                                  <PencilIcon className="h-3.5 w-3.5" /> Editar
                                </Button>
                                <Button type="button" size="sm" className="gap-1" disabled={reemplazando} onClick={() => elegirArchivo(h)}>
                                  <FileUpIcon className="h-3.5 w-3.5" /> Reemplazar PDF
                                </Button>
                              </>
                            )}
                            {h.procedimiento && (
                              <Link to={`/inicio/procesos/detalle/${h.procedimiento.id}`} title="Ir al procedimiento"
                                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-brand-ink">
                                <ExternalLinkIcon className="h-4 w-4" />
                              </Link>
                            )}
                            <EliminarIndicadorBoton h={h} />
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </SidebarInset>

      {eligiendo && (
        <Dialog open onOpenChange={(o) => !o && setEligiendo(false)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Subir indicador</DialogTitle>
              <DialogDescription>Elige el área y luego busca el procedimiento al que pertenece el indicador.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <label className="block space-y-1.5 text-sm">
                <span className="font-medium">1. Área</span>
                <SelectNativo value={areaSubir} onChange={(e) => { setAreaSubir(e.target.value); setProcId("") }} aria-label="Área" placeholder="Elige el área">
                  <option value="">Elige el área</option>
                  {[...misProcedimientos.reduce((m, p) => {
                    const a = p.area?.nombre ?? "Sin área"
                    return m.set(a, (m.get(a) ?? 0) + 1)
                  }, new Map<string, number>())].sort((a, b) => a[0].localeCompare(b[0])).map(([a, n]) => (
                    <option key={a} value={a}>{a} ({n})</option>
                  ))}
                </SelectNativo>
              </label>
              <div className="space-y-1.5 text-sm">
                <span className="font-medium">2. Procedimiento</span>
                <SelectBuscable
                  value={procId}
                  onChange={setProcId}
                  disabled={!areaSubir}
                  placeholder={areaSubir ? "Busca o elige el procedimiento" : "Primero elige el área"}
                  placeholderBusqueda="Escribe el código o el nombre…"
                  textoVacio="Ningún procedimiento coincide."
                  buscadorDesde={0}
                  opciones={misProcedimientos
                    .filter((p) => (p.area?.nombre ?? "Sin área") === areaSubir)
                    .map((p) => ({ value: String(p.id), label: p.nombre, descripcion: p.codigo }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEligiendo(false)}>Cancelar</Button>
              <Button type="button" disabled={!procId} onClick={() => {
                const p = misProcedimientos.find((x) => String(x.id) === procId)
                if (!p) return
                setEligiendo(false)
                setSubirEn({ id: p.id, codigo: p.codigo })
              }}>Continuar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {subirEn && <IndicadorDialog procedimiento={subirEn} editar={null} onClose={() => setSubirEn(null)} />}
      {editar?.procedimiento && <IndicadorDialog procedimiento={editar.procedimiento} editar={editar} onClose={() => setEditar(null)} />}
      {evidencias?.procedimiento && (
        <EvidenciasIndicadorDialog indicador={evidencias} procedimiento={evidencias.procedimiento} onClose={() => setEvidencias(null)} />
      )}
    </SidebarProvider>
  )
}
