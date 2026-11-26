import { useMemo, useRef, useState } from "react"
import toast from "react-hot-toast"
import { ArchiveIcon, DownloadIcon, EyeIcon, FileUpIcon, LoaderCircleIcon, PlusIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  useGetFormatosProcedimientoQuery,
  useGetHistoricosQuery,
  useRetirarHistoricoMutation,
  useSubirHistoricoMutation,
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
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/**
 * Formatos llenados y firmados a mano antes del sistema, escaneados en PDF.
 * Un PDF puede traer varios anexos. Solo lectura: evidencia para auditoría.
 * Se listan los de todas las versiones del procedimiento.
 */
export function FormatosHistoricosPanel({
  procedimiento,
  puedeSubir,
}: {
  procedimiento: { id: number; codigo: string; version?: string }
  puedeSubir: boolean
}) {
  const { data: historicos = [], isLoading } = useGetHistoricosQuery(procedimiento.id)
  const [retirar, { isLoading: retirando }] = useRetirarHistoricoMutation()
  const { descargar } = useArchivoAutorizado()
  const [abierto, setAbierto] = useState(false)
  const [porRetirar, setPorRetirar] = useState<FormatoHistorico | null>(null)
  const [filtro, setFiltro] = useState("")
  const [anexoFiltro, setAnexoFiltro] = useState("")

  const anexosDisponibles = useMemo(() => {
    const m = new Map<string, string>()
    historicos.forEach((h) => h.anexos.forEach((a) => m.set(a.codigo, a.anexo ? `${a.anexo} · ${a.codigo}` : a.codigo)))
    return [...m.entries()].sort((x, y) => x[1].localeCompare(y[1]))
  }, [historicos])

  const visibles = historicos.filter((h) => {
    if (anexoFiltro && !h.anexos.some((a) => a.codigo === anexoFiltro)) return false
    if (!filtro.trim()) return true
    const q = sinTildes(filtro.trim())
    return sinTildes(`${h.titulo} ${h.observacion ?? ""} ${h.nombreArchivo}`).includes(q)
  })

  const confirmarRetiro = async () => {
    if (!porRetirar) return
    try {
      await retirar(porRetirar.id).unwrap()
      toast.success("PDF histórico retirado de la lista.")
    } catch (e) {
      toast.error(mensajeError(e))
    } finally {
      setPorRetirar(null)
    }
  }

  return (
    <SectionCard
      flush
      title={<span className="flex items-center gap-2"><ArchiveIcon className="h-4 w-4 text-brand-red" />Formatos históricos (escaneados)</span>}
      description="Anexos llenados y firmados a mano antes del sistema. Cada PDF puede contener varios anexos. Solo lectura, para consulta y auditoría."
      action={puedeSubir ? (
        <Button size="sm" className="gap-1.5" onClick={() => setAbierto(true)}>
          <PlusIcon className="h-4 w-4" /> Subir PDF histórico
        </Button>
      ) : undefined}
    >
      {historicos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar por título u observación…" className="h-9 pl-9 text-sm" />
          </div>
          <select
            value={anexoFiltro}
            onChange={(e) => setAnexoFiltro(e.target.value)}
            className="h-9 rounded-[10px] border border-input bg-white px-2.5 text-sm"
            aria-label="Filtrar por anexo"
          >
            <option value="">Todos los anexos</option>
            {anexosDisponibles.map(([codigo, etiqueta]) => <option key={codigo} value={codigo}>{etiqueta}</option>)}
          </select>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 px-5 py-6 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</div>
      ) : !historicos.length ? (
        <div className="p-5">
          <EmptyState
            icon={<ArchiveIcon />}
            title="Sin formatos históricos"
            description={puedeSubir ? "Sube los PDF escaneados de los anexos que se llenaban a mano." : "Aún no se han subido PDF escaneados."}
          />
        </div>
      ) : !visibles.length ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Ningún PDF coincide con el filtro.</p>
      ) : (
        <ul className="divide-y divide-border">
          {visibles.map((h) => (
            <li key={h.id} className="flex flex-wrap items-start gap-3 px-5 py-3.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-brand-surface text-brand-red">
                <ArchiveIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-brand-ink">{h.titulo}</p>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">Histórico</span>
                  {h.procedimiento?.version && (
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">v{h.procedimiento.version}</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {h.fechaHasta ? `Del ${fecha(h.fechaDocumento)} al ${fecha(h.fechaHasta)}` : fecha(h.fechaDocumento)}
                  {" · "}{tamano(h.tamano)}
                  {h.subidoPor && <> · Subido por {h.subidoPor.nombres} {h.subidoPor.apellidoPaterno} el {fecha(h.createdAt)}</>}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {h.anexos.map((a) => (
                    <span key={`${a.codigo}-${a.revision}`} title={a.nombre} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-red-dark">
                      {a.anexo ? <strong>{a.anexo}</strong> : null}
                      <span className="font-mono">{a.codigo}</span>
                    </span>
                  ))}
                </div>
                {h.observacion && <p className="text-xs text-brand-slate">{h.observacion}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button variant="outline" size="sm" className="gap-1" onClick={() => descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo, true)}>
                  <EyeIcon className="h-3.5 w-3.5" /> Ver PDF
                </Button>
                <Button variant="ghost" size="icon" aria-label="Descargar" onClick={() => descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo)}>
                  <DownloadIcon className="h-4 w-4" />
                </Button>
                {puedeSubir && (
                  <Button variant="ghost" size="icon" aria-label="Retirar" onClick={() => setPorRetirar(h)}>
                    <Trash2Icon className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {abierto && <SubirHistoricoDialog procedimiento={procedimiento} onClose={() => setAbierto(false)} />}

      <ConfirmDialog
        open={porRetirar !== null}
        onOpenChange={(o) => !o && setPorRetirar(null)}
        title="¿Retirar este PDF histórico?"
        description="Dejará de mostrarse en la lista. El archivo se conserva en el servidor por trazabilidad."
        confirmText="Retirar"
        onConfirm={confirmarRetiro}
        isDangerous
        isLoading={retirando}
      />
    </SectionCard>
  )
}

function SubirHistoricoDialog({
  procedimiento,
  onClose,
}: {
  procedimiento: { id: number; codigo: string; version?: string }
  onClose: () => void
}) {
  const { data: formatos = [], isLoading: cargandoFormatos } = useGetFormatosProcedimientoQuery({ procedimientoId: procedimiento.id })
  const [subir, { isLoading: subiendo }] = useSubirHistoricoMutation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [titulo, setTitulo] = useState("")
  const [fechaDoc, setFechaDoc] = useState("")
  const [fechaHasta, setFechaHasta] = useState("")
  const [observacion, setObservacion] = useState("")
  const [marcados, setMarcados] = useState<number[]>([])

  const elegir = (f: File | undefined | null) => {
    if (!f) return
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Solo se aceptan archivos PDF.")
      return
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      toast.error(`El PDF supera los ${MAX_MB} MB.`)
      return
    }
    setArchivo(f)
    if (!titulo.trim()) setTitulo(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim())
  }

  const alternar = (id: number) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))

  const guardar = async () => {
    if (!archivo) return toast.error("Adjunta el PDF escaneado.")
    if (!titulo.trim()) return toast.error("Indica un título.")
    if (!fechaDoc) return toast.error("Indica la fecha del documento.")
    if (fechaHasta && fechaHasta < fechaDoc) return toast.error("La fecha final no puede ser anterior a la inicial.")
    if (!marcados.length) return toast.error("Marca qué anexos contiene el PDF.")
    const data = new FormData()
    data.append("file", archivo)
    data.append("titulo", titulo.trim())
    data.append("fechaDocumento", fechaDoc)
    if (fechaHasta) data.append("fechaHasta", fechaHasta)
    if (observacion.trim()) data.append("observacion", observacion.trim())
    data.append("formatoIds", JSON.stringify(marcados))
    try {
      await subir({ procedimientoId: procedimiento.id, data }).unwrap()
      toast.success("PDF histórico subido.")
      onClose()
    } catch (e) {
      toast.error(mensajeError(e))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !subiendo && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Subir PDF histórico</DialogTitle>
          <DialogDescription>
            {procedimiento.codigo}{procedimiento.version ? ` · versión ${procedimiento.version}` : ""}. Escaneo de anexos llenados y firmados a mano.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files?.[0]) }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed px-4 py-6 text-center transition-colors",
              arrastrando ? "border-brand-red bg-red-50/60" : "border-border bg-brand-surface hover:border-brand-red/50",
            )}
          >
            <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = "" }} />
            {archivo ? (
              <div className="flex items-center gap-2 text-sm">
                <FileUpIcon className="h-5 w-5 text-brand-red" />
                <span className="font-semibold text-brand-ink">{archivo.name}</span>
                <span className="text-muted-foreground">({tamano(archivo.size)})</span>
                <button type="button" aria-label="Quitar archivo" className="rounded p-0.5 hover:bg-muted" onClick={(e) => { e.stopPropagation(); setArchivo(null) }}>
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <FileUpIcon className="h-7 w-7 text-brand-red" />
                <p className="text-sm font-semibold text-brand-ink">Arrastra el PDF aquí o haz clic para elegirlo</p>
                <p className="text-xs text-muted-foreground">Un solo PDF, hasta {MAX_MB} MB. Puede contener varios anexos.</p>
              </>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="hist-titulo">Título *</label>
            <Input id="hist-titulo" value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej. Atenciones de soporte – marzo 2025" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="hist-fecha">Fecha del documento *</label>
              <Input id="hist-fecha" type="date" value={fechaDoc} onChange={(e) => setFechaDoc(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="hist-hasta">Hasta (si agrupa un periodo)</label>
              <Input id="hist-hasta" type="date" value={fechaHasta} min={fechaDoc || undefined} onChange={(e) => setFechaHasta(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium">¿Qué anexos contiene el PDF? *</p>
            {cargandoFormatos ? (
              <p className="text-xs text-muted-foreground">Cargando anexos…</p>
            ) : !formatos.length ? (
              <p className="rounded-[10px] border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
                Esta versión no tiene formatos registrados. Agrégalos primero en "Formatos digitales".
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {formatos.map((f) => {
                  const activo = marcados.includes(f.id)
                  return (
                    <label
                      key={f.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-[10px] border px-3 py-2.5 text-sm transition-colors",
                        activo ? "border-brand-red bg-red-50/60" : "border-border hover:bg-muted/40",
                      )}
                    >
                      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#B91C1C]" checked={activo} onChange={() => alternar(f.id)} />
                      <span className="min-w-0">
                        <span className="block font-semibold text-brand-ink">{f.anexo ? `${f.anexo} · ` : ""}<span className="font-mono text-xs">{f.codigo}</span></span>
                        <span className="block text-xs text-muted-foreground">{f.nombre} · Rev. {f.revision}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="hist-obs">Observación</label>
            <Textarea id="hist-obs" rows={2} value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Ej. Incluye 12 atenciones; faltan las del 15/03 (extraviadas)." />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={subiendo}>Cancelar</Button>
          <Button onClick={guardar} disabled={subiendo} className="gap-1.5">
            {subiendo ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <FileUpIcon className="h-4 w-4" />}
            Subir PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
