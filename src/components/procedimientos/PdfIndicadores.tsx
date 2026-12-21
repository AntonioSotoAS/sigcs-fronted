import { useRef, useState } from "react"
import toast from "react-hot-toast"
import { ArrowRightIcon, ChartColumnIcon, ClockIcon, DownloadIcon, EyeIcon, FolderSearchIcon, FileUpIcon, LoaderCircleIcon,  XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { EvidenciasIndicadorDialog } from "@/components/procedimientos/EvidenciasIndicadorDialog"
import { EstadoVisadoBadge } from "@/components/procedimientos/EstadoVisadoBadge"
import { EliminarIndicadorBoton } from "@/components/procedimientos/EliminarIndicadorBoton"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  useActualizarHistoricoMutation,
  useGetFormatosProcedimientoQuery,
  useGetIndicadoresQuery,
  useGetMisIndicadoresQuery,
  useGetPermisoMisIndicadoresQuery,
  useSubirIndicadorMutation,
  type FormatoHistorico,
} from "@/modules/formato/api/formatoApi"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { mensajeError } from "@/lib/notify"
import { cn } from "@/lib/utils"
import { Link } from "react-router-dom"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"

const MAX_MB = 50

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const tamano = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const periodo = (h: FormatoHistorico) =>
  h.fechaHasta && h.fechaHasta !== h.fechaDocumento ? `Del ${fecha(h.fechaDocumento)} al ${fecha(h.fechaHasta)}` : fecha(h.fechaDocumento)

/**
 * Indicadores del procedimiento: SOLO CONSULTA y solo los visados por el
 * Coordinador del SGC. Subir, corregir y retirar se hace en «Mis indicadores».
 */
export function PdfIndicadores({ procedimiento }: { procedimiento: { id: number; codigo: string } }) {
  const { data: indicadores = [], isLoading } = useGetIndicadoresQuery(procedimiento.id)
  const { descargar } = useArchivoAutorizado()
  const [evidencias, setEvidencias] = useState<FormatoHistorico | null>(null)
  // Quien sube (jefe / asistente) ve un aviso de lo que tiene en revisión
  const gestionId = gestionActivaId() ?? 0
  const { data: permisoMios } = useGetPermisoMisIndicadoresQuery(gestionId, { skip: !gestionId })
  const puedeSubir = !!permisoMios?.procedimientos?.some((p) => p.codigo === procedimiento.codigo)
  const { data: mios = [] } = useGetMisIndicadoresQuery(gestionId, { skip: !puedeSubir || !gestionId })
  const enRevision = mios.filter((h) => h.procedimiento?.codigo === procedimiento.codigo && h.estadoVisado !== "VISADO")
  const pendientes = enRevision.filter((h) => (h.estadoVisado ?? "PENDIENTE") === "PENDIENTE").length
  const observados = enRevision.filter((h) => h.estadoVisado === "OBSERVADO").length

  return (
    <section className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <ChartColumnIcon className="h-4 w-4 text-brand-red-dark" />
          Indicadores visados ({indicadores.length})
        </h3>
        {puedeSubir && (
          <Link to="/inicio/mis-indicadores" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-red hover:underline">
            Subir o gestionar en Mis indicadores <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {puedeSubir && enRevision.length > 0 && (
        <Link to="/inicio/mis-indicadores" className={cn("flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs",
          observados ? "border-red-200 bg-red-50 text-red-800 hover:bg-red-100" : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100")}>
          <ClockIcon className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            {pendientes > 0 && <><strong>{pendientes}</strong> pendiente{pendientes === 1 ? "" : "s"} de visado</>}
            {pendientes > 0 && observados > 0 && " · "}
            {observados > 0 && <><strong>{observados}</strong> observado{observados === 1 ? "" : "s"} por corregir</>}
            . Aquí solo se publican los indicadores visados por el Coordinador del SGC.
          </span>
          <span className="flex items-center gap-1 font-semibold">Ver en Mis indicadores <ArrowRightIcon className="h-3.5 w-3.5" /></span>
        </Link>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : !indicadores.length ? (
        <p className="text-sm text-muted-foreground">Todavía no hay indicadores visados.</p>
      ) : (
        <ul className="space-y-2">
          {indicadores.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium">{h.titulo}</p>
                  <EstadoVisadoBadge h={h} detalle />
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-brand-ink">{h.fechaHasta ? periodo(h) : fecha(h.fechaDocumento)}</span>
                  {" · "}{tamano(h.tamano)}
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
                {h.fechaHasta && (
                  <Button type="button" size="sm" className="gap-1" title="Indicador + históricos y registros de sus anexos en ese periodo" onClick={() => setEvidencias(h)}>
                    <FolderSearchIcon className="h-3.5 w-3.5" /> Ver evidencias
                  </Button>
                )}
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo, true)}>
                  <EyeIcon className="h-3.5 w-3.5" /> Ver
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Descargar" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo)}>
                  <DownloadIcon className="h-4 w-4" />
                </Button>
                <EliminarIndicadorBoton h={h} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {evidencias && <EvidenciasIndicadorDialog indicador={evidencias} procedimiento={procedimiento} onClose={() => setEvidencias(null)} />}
    </section>
  )
}

/** Subir indicadores (uno o varios PDF con el mismo periodo y anexos) o editar uno ya subido. */
export function IndicadorDialog({ procedimiento, editar, onClose }: {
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
    if (ok) toast.success(`${ok === 1 ? "Indicador subido" : `${ok} indicadores subidos`}. Queda${ok === 1 ? "" : "n"} pendiente${ok === 1 ? "" : "s"} de visado del Coordinador del SGC: lo${ok === 1 ? "" : "s"} ves en «Mis indicadores».`, { duration: 6000 })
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
