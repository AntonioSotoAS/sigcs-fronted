import { useRef, useState } from "react"
import toast from "react-hot-toast"
import { ChartColumnIcon, DownloadIcon, EyeIcon, FolderSearchIcon, FileUpIcon, LoaderCircleIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { EvidenciasIndicadorDialog } from "@/components/procedimientos/EvidenciasIndicadorDialog"
import { EstadoVisadoBadge } from "@/components/procedimientos/EstadoVisadoBadge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  useActualizarHistoricoMutation,
  useGetFormatosProcedimientoQuery,
  useGetIndicadoresQuery,
  useGetPermisosHistoricoQuery,
  useRetirarHistoricoMutation,
  useSubirIndicadorMutation,
  type FormatoHistorico,
} from "@/modules/formato/api/formatoApi"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { mensajeError } from "@/lib/notify"
import { cn } from "@/lib/utils"

const MAX_MB = 50

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const tamano = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const periodo = (h: FormatoHistorico) =>
  h.fechaHasta && h.fechaHasta !== h.fechaDocumento ? `Del ${fecha(h.fechaDocumento)} al ${fecha(h.fechaHasta)}` : fecha(h.fechaDocumento)

/**
 * PDF de indicadores del procedimiento (reportes de medición).
 * Cada uno cubre un periodo (fecha de inicio y de fin) y puede referirse a
 * uno o varios anexos del procedimiento. Se listan los de todas sus versiones.
 */
export function PdfIndicadores({ procedimiento, puedeSubir: puedeSubirProp = false, soloLectura = false }: {
  procedimiento: { id: number; codigo: string }
  puedeSubir?: boolean
  soloLectura?: boolean
}) {
  const { data: indicadores = [], isLoading } = useGetIndicadoresQuery(procedimiento.id)
  const { data: permisos } = useGetPermisosHistoricoQuery(procedimiento.id, { skip: soloLectura })
  const [retirar, { isLoading: retirando }] = useRetirarHistoricoMutation()
  const { descargar } = useArchivoAutorizado()
  const [porRetirar, setPorRetirar] = useState<FormatoHistorico | null>(null)
  const [dialogo, setDialogo] = useState<{ editar: FormatoHistorico | null } | null>(null)
  const [evidencias, setEvidencias] = useState<FormatoHistorico | null>(null)

  const puedeSubir = !soloLectura && (puedeSubirProp || !!permisos?.puedeSubir)
  const puedeRetirar = !soloLectura && !!permisos?.puedeRetirar

  const confirmarRetiro = async () => {
    if (!porRetirar) return
    try {
      await retirar(porRetirar.id).unwrap()
      toast.success("PDF de indicadores retirado.")
      setPorRetirar(null)
    } catch (e) {
      toast.error(mensajeError(e))
    }
  }

  return (
    <section className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <ChartColumnIcon className="h-4 w-4 text-brand-red-dark" />
          PDF de indicadores ({indicadores.length})
        </h3>
        {puedeSubir && (
          <Button type="button" size="sm" className="gap-1" onClick={() => setDialogo({ editar: null })}>
            <PlusIcon className="h-4 w-4" /> Subir indicadores
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : !indicadores.length ? (
        <p className="text-sm text-muted-foreground">Todavía no hay PDF de indicadores.</p>
      ) : (
        <ul className="space-y-2">
          {indicadores.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium">{h.titulo}</p>
                  <EstadoVisadoBadge h={h} detalle />
                </div>
                {h.estadoVisado === "OBSERVADO" && h.observacionVisado && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-800">
                    <strong>Observación del Coordinador del SGC:</strong> {h.observacionVisado}
                    <span className="block text-[11px] text-red-700/80">Corrige el periodo o los anexos con el lápiz, o retíralo y vuelve a subirlo: volverá a quedar pendiente de visado.</span>
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  <span className={cn("font-semibold", h.fechaHasta ? "text-brand-ink" : "text-amber-700")}>
                    {h.fechaHasta ? periodo(h) : `${fecha(h.fechaDocumento)} · sin periodo`}
                  </span>
                  {" · "}{tamano(h.tamano)}
                  {h.subidoPor && <> · {h.subidoPor.nombres} {h.subidoPor.apellidoPaterno}</>}
                  {h.procedimiento?.version && <> · v{h.procedimiento.version}</>}
                </p>
                {h.anexos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {h.anexos.map((a) => (
                      <span key={`${a.codigo}-${a.revision}`} title={a.nombre} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-red-dark">
                        {a.anexo ? <strong>{a.anexo}</strong> : null}
                        <span className="font-mono">{a.codigo}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button type="button" size="sm" className="gap-1" disabled={!h.fechaHasta}
                  title={h.fechaHasta ? "Indicador + históricos y registros de sus anexos en ese periodo" : "Primero ponle el periodo (lápiz)"}
                  onClick={() => setEvidencias(h)}>
                  <FolderSearchIcon className="h-3.5 w-3.5" /> Ver evidencias
                </Button>
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo, true)}>
                  <EyeIcon className="h-3.5 w-3.5" /> Ver
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Descargar" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo)}>
                  <DownloadIcon className="h-4 w-4" />
                </Button>
                {puedeSubir && (
                  <Button type="button" variant="ghost" size="icon" aria-label="Editar periodo y anexos" title="Editar periodo y anexos" onClick={() => setDialogo({ editar: h })}>
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                )}
                {puedeRetirar && (
                  <Button type="button" variant="ghost" size="icon" aria-label="Retirar" onClick={() => setPorRetirar(h)}>
                    <Trash2Icon className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {evidencias && <EvidenciasIndicadorDialog indicador={evidencias} procedimiento={procedimiento} onClose={() => setEvidencias(null)} />}
      {dialogo && <IndicadorDialog procedimiento={procedimiento} editar={dialogo.editar} onClose={() => setDialogo(null)} />}

      <ConfirmDialog
        open={porRetirar !== null}
        onOpenChange={(o) => !o && setPorRetirar(null)}
        title="¿Retirar este PDF de indicadores?"
        description="Dejará de mostrarse en la lista. El archivo se conserva en el servidor por trazabilidad."
        confirmText="Retirar"
        onConfirm={confirmarRetiro}
        isDangerous
        isLoading={retirando}
      />
    </section>
  )
}

/** Subir indicadores (uno o varios PDF con el mismo periodo y anexos) o editar uno ya subido. */
function IndicadorDialog({ procedimiento, editar, onClose }: {
  procedimiento: { id: number; codigo: string }
  editar: FormatoHistorico | null
  onClose: () => void
}) {
  const { data: formatos = [], isLoading: cargandoAnexos } = useGetFormatosProcedimientoQuery({ procedimientoId: procedimiento.id })
  const [subir] = useSubirIndicadorMutation()
  const [actualizar] = useActualizarHistoricoMutation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [archivos, setArchivos] = useState<File[]>([])
  const [desde, setDesde] = useState(editar?.fechaDocumento?.slice(0, 10) ?? "")
  const [hasta, setHasta] = useState(editar?.fechaHasta?.slice(0, 10) ?? "")
  const [anexos, setAnexos] = useState<number[]>(
    () => (editar?.anexos ?? []).map((a) => a.procedimientoFormatoId).filter((x): x is number => typeof x === "number"),
  )
  const [guardando, setGuardando] = useState<{ hecho: number; total: number } | null>(null)

  const ordenados = [...formatos].sort((a, b) => a.orden - b.orden || a.id - b.id)
  const alternar = (id: number) => setAnexos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  const errorFechas = !desde || !hasta ? "Indica la fecha de inicio y la de fin." : hasta < desde ? "La fecha de fin no puede ser anterior a la de inicio." : null
  const errorArchivos = editar ? null
    : !archivos.length ? "Elige al menos un PDF."
    : archivos.find((a) => !/\.pdf$/i.test(a.name)) ? "Solo se admiten archivos PDF."
    : archivos.find((a) => a.size > MAX_MB * 1048576) ? `Algún PDF supera los ${MAX_MB} MB.`
    : null
  const error = errorArchivos ?? errorFechas

  const agregar = (lista: FileList | null) => {
    if (!lista?.length) return
    setArchivos((prev) => [...prev, ...Array.from(lista).filter((f) => !prev.some((p) => p.name === f.name && p.size === f.size))])
  }

  const guardar = async () => {
    if (error || guardando) return
    const formatoIds = JSON.stringify(anexos)
    if (editar) {
      setGuardando({ hecho: 0, total: 1 })
      try {
        await actualizar({ id: editar.id, data: { fechaDocumento: desde, fechaHasta: hasta, formatoIds } }).unwrap()
        toast.success("Indicador actualizado.")
        onClose()
      } catch (e) {
        toast.error(mensajeError(e))
      } finally {
        setGuardando(null)
      }
      return
    }
    let ok = 0
    const fallidos: File[] = []
    setGuardando({ hecho: 0, total: archivos.length })
    for (const [i, archivo] of archivos.entries()) {
      const data = new FormData()
      data.append("file", archivo)
      data.append("fechaDocumento", desde)
      data.append("fechaHasta", hasta)
      data.append("formatoIds", formatoIds)
      try {
        await subir({ procedimientoId: procedimiento.id, data }).unwrap()
        ok++
      } catch (e) {
        fallidos.push(archivo)
        toast.error(`${archivo.name}: ${mensajeError(e)}`)
      }
      setGuardando({ hecho: i + 1, total: archivos.length })
    }
    setGuardando(null)
    if (ok) toast.success(ok === 1 ? "PDF de indicadores subido." : `${ok} PDF de indicadores subidos.`)
    if (fallidos.length) setArchivos(fallidos)
    else onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !guardando && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editar ? "Editar indicador" : "Subir PDF de indicadores"}</DialogTitle>
          <DialogDescription>
            {editar
              ? editar.titulo
              : `${procedimiento.codigo} · Indica el periodo que mide el indicador y, si corresponde, los anexos a los que se refiere.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {!editar && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Archivos PDF</p>
              <input ref={inputRef} type="file" accept=".pdf" multiple className="hidden"
                onChange={(e) => { agregar(e.target.files); e.target.value = "" }} />
              <button type="button" onClick={() => inputRef.current?.click()} disabled={!!guardando}
                className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-5 text-sm text-muted-foreground hover:border-brand-red hover:text-brand-ink">
                <FileUpIcon className="h-5 w-5" /> Elegir PDF (puedes seleccionar varios)
              </button>
              {archivos.length > 0 && (
                <ul className="space-y-1">
                  {archivos.map((a, i) => (
                    <li key={`${a.name}-${i}`} className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs">
                      <span className="truncate">{a.name}</span>
                      <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                        {tamano(a.size)}
                        <button type="button" aria-label="Quitar" disabled={!!guardando} onClick={() => setArchivos((l) => l.filter((_, j) => j !== i))}>
                          <XIcon className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-semibold">Periodo del indicador</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-muted-foreground">
                Fecha de inicio
                <DatePicker value={desde} max={hasta || undefined} onChange={setDesde} disabled={!!guardando} placeholder="Elegir fecha" aria-label="Fecha de inicio" />
              </label>
              <label className="space-y-1 text-xs text-muted-foreground">
                Fecha de fin
                <DatePicker value={hasta} min={desde || undefined} onChange={setHasta} disabled={!!guardando} placeholder="Elegir fecha" aria-label="Fecha de fin" />
              </label>
            </div>
            {!editar && archivos.length > 1 && <p className="text-xs text-muted-foreground">El periodo y los anexos se aplican a los {archivos.length} PDF.</p>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">Anexos relacionados <span className="font-normal text-muted-foreground">(opcional)</span></p>
              {anexos.length > 0 && (
                <button type="button" className="text-xs text-muted-foreground hover:text-brand-ink" onClick={() => setAnexos([])}>Quitar todos</button>
              )}
            </div>
            {cargandoAnexos ? (
              <p className="text-xs text-muted-foreground">Cargando anexos…</p>
            ) : !ordenados.length ? (
              <p className="text-xs text-muted-foreground">Este procedimiento no tiene anexos registrados.</p>
            ) : (
              <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border p-2">
                {ordenados.map((f) => (
                  <label key={f.id} className={cn("flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60", anexos.includes(f.id) && "bg-red-50")}>
                    <input type="checkbox" className="mt-0.5 size-4 accent-[#a71100]" checked={anexos.includes(f.id)} onChange={() => alternar(f.id)} disabled={!!guardando} />
                    <span className="min-w-0">
                      {f.anexo && <strong className="mr-1">{f.anexo}</strong>}
                      <span className="font-mono text-xs text-muted-foreground">{f.codigo}</span>
                      <span className="block truncate text-xs text-muted-foreground">{f.nombre}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {anexos.length ? `${anexos.length} anexo${anexos.length === 1 ? "" : "s"} seleccionado${anexos.length === 1 ? "" : "s"}.` : "Sin anexos: el indicador queda como general del procedimiento."}
            </p>
          </div>
        </div>

        <DialogFooter className="items-center gap-2">
          {error && <p className="mr-auto text-xs text-amber-700">{error}</p>}
          <Button type="button" variant="outline" onClick={onClose} disabled={!!guardando}>Cancelar</Button>
          <Button type="button" onClick={() => void guardar()} disabled={!!error || !!guardando} className="gap-1.5">
            {guardando && <LoaderCircleIcon className="h-4 w-4 animate-spin" />}
            {guardando
              ? editar ? "Guardando…" : `Subiendo ${guardando.hecho}/${guardando.total}…`
              : editar ? "Guardar cambios" : `Subir${archivos.length > 1 ? ` ${archivos.length} PDF` : ""}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
