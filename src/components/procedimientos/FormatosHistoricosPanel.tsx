import { useMemo, useRef, useState } from "react"
import toast from "react-hot-toast"
import { TodosHistoricosDialog } from "@/components/procedimientos/TodosHistoricosDialog"
import { ReplaceIcon, BookCopyIcon, ArchiveIcon, DownloadIcon, EyeIcon, FileUpIcon, LoaderCircleIcon, PlusIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/ui/date-picker"
import { Textarea } from "@/components/ui/textarea"
import { CheckCircle2Icon, CircleAlertIcon } from "lucide-react"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  useGetFormatosProcedimientoQuery,
  useGetHistoricosQuery,
  useGetPermisosHistoricoQuery,
  useRetirarHistoricoMutation,
  useActualizarHistoricoMutation,
  useSubirHistoricoMutation,
  type FormatoHistorico,
} from "@/modules/formato/api/formatoApi"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { mensajeError } from "@/lib/notify"
import { cn } from "@/lib/utils"
import { SelectNativo } from "@/components/ui/select-nativo"

const MAX_MB = 50

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const tamano = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** Valor del selector para documentos generales (sin anexo específico). */
const GENERAL = 0
/** Valor del selector para el «Anexo Legajos» (legajos del personal, RRHH). */
const LEGAJOS = -1

/** Fecha del documento: se lee del final del nombre del archivo (… - DD-MM-AAAA.pdf). */
const fechaDeNombre = (t: string) => {
  const valida = (a: number, m: number, d: number) => {
    const f = new Date(Date.UTC(a, m - 1, d))
    return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d
      ? `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
      : null
  }
  // Se lee de atrás hacia adelante: la fecha va al final del nombre
  const dma = [...t.matchAll(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/g)].map((m) => ({ i: m.index ?? 0, f: valida(Number(m[3]), Number(m[2]), Number(m[1])) }))
  const amd = [...t.matchAll(/(\d{4})[-_.](\d{1,2})[-_.](\d{1,2})/g)].map((m) => ({ i: m.index ?? 0, f: valida(Number(m[1]), Number(m[2]), Number(m[3])) }))
  const ultima = [...dma, ...amd].filter((x) => x.f).sort((a, b) => b.i - a.i)[0]
  return ultima?.f ?? null
}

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
  // Subir y eliminar: quien administra procedimientos o el jefe del área dueña.
  const { data: permisos } = useGetPermisosHistoricoQuery(procedimiento.id)
  const puedeRetirar = puedeSubir || !!permisos?.puedeRetirar
  const puedeCargar = puedeSubir || !!permisos?.puedeSubir
  const [retirar, { isLoading: retirando }] = useRetirarHistoricoMutation()
  const { descargar } = useArchivoAutorizado()
  const [abierto, setAbierto] = useState(false)
  const [verTodos, setVerTodos] = useState(false)
  const [porRetirar, setPorRetirar] = useState<FormatoHistorico | null>(null)
  // Selección múltiple: cambiar anexo o eliminar varios a la vez
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())
  const [cambiandoAnexo, setCambiandoAnexo] = useState(false)
  const [eliminarSeleccion, setEliminarSeleccion] = useState(false)
  const [procesando, setProcesando] = useState<{ hecho: number; total: number } | null>(null)
  const [actualizar] = useActualizarHistoricoMutation()
  const puedeGestionar = puedeCargar || puedeRetirar
  const [filtro, setFiltro] = useState("")
  const [anexoFiltro, setAnexoFiltro] = useState("")
  // Filtro por la fecha del documento (la del nombre del archivo), no por la de subida
  const [desde, setDesde] = useState("")
  const [hasta, setHasta] = useState("")

  const anexosDisponibles = useMemo(() => {
    const m = new Map<string, string>()
    historicos.forEach((h) => h.anexos.forEach((a) => m.set(a.codigo, a.codigo === "LEGAJOS" ? "Anexo Legajos" : a.anexo ? `${a.anexo} · ${a.codigo}` : a.codigo)))
    return [...m.entries()].sort((x, y) => x[1].localeCompare(y[1]))
  }, [historicos])

  const visibles = historicos.filter((h) => {
    if (anexoFiltro === "__general" && h.anexos.length) return false
    if (anexoFiltro && anexoFiltro !== "__general" && !h.anexos.some((a) => a.codigo === anexoFiltro)) return false
    const ini = h.fechaDocumento.slice(0, 10)
    const fin = (h.fechaHasta ?? h.fechaDocumento).slice(0, 10)
    if (desde && fin < desde) return false
    if (hasta && ini > hasta) return false
    if (!filtro.trim()) return true
    const q = sinTildes(filtro.trim())
    return sinTildes(`${h.titulo} ${h.observacion ?? ""} ${h.nombreArchivo}`).includes(q)
  })

  const alternar = (id: number) => setSeleccion((s) => {
    const n = new Set(s)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })
  const seleccionados = historicos.filter((h) => seleccion.has(h.id))
  const todosVisiblesMarcados = visibles.length > 0 && visibles.every((h) => seleccion.has(h.id))
  const marcarVisibles = () => setSeleccion((s) => {
    const n = new Set(s)
    if (todosVisiblesMarcados) visibles.forEach((h) => n.delete(h.id))
    else visibles.forEach((h) => n.add(h.id))
    return n
  })

  /** Aplica una acción a cada PDF seleccionado, uno por uno, con avance. */
  const enLote = async (accion: (h: FormatoHistorico) => Promise<unknown>, exito: (n: number) => string) => {
    const lista = seleccionados
    let ok = 0
    setProcesando({ hecho: 0, total: lista.length })
    for (const [i, h] of lista.entries()) {
      try {
        await accion(h)
        ok++
      } catch (e) {
        toast.error(`${h.titulo}: ${mensajeError(e)}`)
      }
      setProcesando({ hecho: i + 1, total: lista.length })
    }
    setProcesando(null)
    if (ok) toast.success(exito(ok))
    setSeleccion(new Set())
  }
  const cambiarAnexoSeleccion = async (anexoId: number) => {
    setCambiandoAnexo(false)
    await enLote(
      (h) => actualizar({
        id: h.id,
        data: anexoId === LEGAJOS ? { especial: "LEGAJOS" } : { formatoIds: JSON.stringify(anexoId === GENERAL ? [] : [anexoId]) },
      }).unwrap(),
      (n) => (n === 1 ? "Anexo cambiado." : `Anexo cambiado en ${n} PDF.`),
    )
  }
  const eliminarSeleccionados = async () => {
    setEliminarSeleccion(false)
    await enLote((h) => retirar(h.id).unwrap(), (n) => (n === 1 ? "PDF eliminado." : `${n} PDF eliminados. Quedó registrado quién los eliminó y cuándo.`))
  }

  const confirmarRetiro = async () => {
    if (!porRetirar) return
    try {
      await retirar(porRetirar.id).unwrap()
      toast.success("PDF histórico eliminado. Quedó registrado quién lo eliminó y cuándo.")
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
      action={(historicos.length > 0 || puedeCargar) ? (
        <div className="flex flex-wrap gap-2">
          {historicos.length > 0 && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setVerTodos(true)}>
              <BookCopyIcon className="h-4 w-4" /> Ver todos los PDF
            </Button>
          )}
          {puedeCargar && (
            <Button size="sm" className="gap-1.5" onClick={() => setAbierto(true)}>
              <PlusIcon className="h-4 w-4" /> Subir PDF históricos
            </Button>
          )}
        </div>
      ) : undefined}
    >
      {historicos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar por título u observación…" className="h-9 pl-9 text-sm" />
          </div>
          <SelectNativo
            value={anexoFiltro}
            onChange={(e) => setAnexoFiltro(e.target.value)}
            className="h-9 rounded-[10px] border border-input bg-white px-2.5 text-sm"
            aria-label="Filtrar por anexo"
          >
            <option value="">Todos los anexos</option>
            {anexosDisponibles.map(([codigo, etiqueta]) => <option key={codigo} value={codigo}>{etiqueta}</option>)}
            {historicos.some((h) => !h.anexos.length) && <option value="__general">Anexo general</option>}
          </SelectNativo>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Fecha del</span>
            <DatePicker value={desde} max={hasta || undefined} onChange={setDesde} placeholder="Desde" className="w-[150px]" aria-label="Fecha desde" />
            <span>al</span>
            <DatePicker value={hasta} min={desde || undefined} onChange={setHasta} placeholder="Hasta" className="w-[150px]" aria-label="Fecha hasta" />
            {(desde || hasta) && (
              <button type="button" aria-label="Quitar filtro de fecha" className="grid size-7 place-items-center rounded-md hover:bg-muted" onClick={() => { setDesde(""); setHasta("") }}>
                <XIcon className="h-4 w-4" />
              </button>
            )}
          </div>
          {(filtro || anexoFiltro || desde || hasta) && (
            <span className="text-xs text-muted-foreground">{visibles.length} de {historicos.length}</span>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 px-5 py-6 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</div>
      ) : !historicos.length ? (
        <div className="p-5">
          <EmptyState
            icon={<ArchiveIcon />}
            title="Sin formatos históricos"
            description={puedeCargar ? "Sube los PDF escaneados de los anexos que se llenaban a mano." : "Aún no se han subido PDF escaneados."}
          />
        </div>
      ) : !visibles.length ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Ningún PDF coincide con el filtro.</p>
      ) : (
        <>
        {puedeGestionar && (
          <div className={cn("sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b px-5 py-2 text-sm",
            seleccion.size ? "bg-red-50" : "bg-white")}>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
              <input type="checkbox" className="size-4 accent-[#a71100]" checked={todosVisiblesMarcados} onChange={marcarVisibles} disabled={!!procesando} />
              {seleccion.size ? <span className="font-semibold text-brand-ink">{seleccion.size} seleccionado{seleccion.size === 1 ? "" : "s"}</span> : "Seleccionar todos"}
            </label>
            {procesando ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" />Procesando {procesando.hecho}/{procesando.total}…</span>
            ) : seleccion.size > 0 && (
              <div className="ml-auto flex flex-wrap gap-1.5">
                {puedeCargar && (
                  <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => setCambiandoAnexo(true)}>
                    <ReplaceIcon className="h-3.5 w-3.5" /> Cambiar anexo
                  </Button>
                )}
                {puedeRetirar && (
                  <Button type="button" size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive" onClick={() => setEliminarSeleccion(true)}>
                    <Trash2Icon className="h-3.5 w-3.5" /> Eliminar
                  </Button>
                )}
                <Button type="button" size="sm" variant="ghost" onClick={() => setSeleccion(new Set())}>Quitar selección</Button>
              </div>
            )}
          </div>
        )}
        <ul className="divide-y divide-border">
          {visibles.map((h) => (
            <li key={h.id} className={cn("flex flex-wrap items-start gap-3 px-5 py-3.5", seleccion.has(h.id) && "bg-red-50/50")}>
              {puedeGestionar && (
                <input type="checkbox" aria-label={`Seleccionar ${h.titulo}`} className="mt-3 size-4 shrink-0 cursor-pointer accent-[#a71100]"
                  checked={seleccion.has(h.id)} onChange={() => alternar(h.id)} disabled={!!procesando} />
              )}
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
                  <span className="font-semibold text-brand-ink">
                    Fecha: {h.fechaHasta && h.fechaHasta !== h.fechaDocumento ? `del ${fecha(h.fechaDocumento)} al ${fecha(h.fechaHasta)}` : fecha(h.fechaDocumento)}
                  </span>
                  {" · "}{tamano(h.tamano)}
                  {h.subidoPor && <> · Subido por {h.subidoPor.nombres} {h.subidoPor.apellidoPaterno}</>}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {!h.anexos.length && (
                    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">Anexo general</span>
                  )}
                  {h.anexos.map((a) => (
                    <span key={`${a.codigo}-${a.revision}`} title={a.nombre} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-red-dark">
                      {a.anexo ? <strong>{a.anexo}</strong> : null}
                      {a.codigo !== "LEGAJOS" && <span className="font-mono">{a.codigo}</span>}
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
                {puedeRetirar && (
                  <Button variant="ghost" size="icon" aria-label="Eliminar" title="Eliminar" onClick={() => setPorRetirar(h)}>
                    <Trash2Icon className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        </>
      )}

      {cambiandoAnexo && (
        <CambiarAnexoDialog procedimientoId={procedimiento.id} cantidad={seleccion.size}
          onClose={() => setCambiandoAnexo(false)} onConfirm={(id) => void cambiarAnexoSeleccion(id)} />
      )}
      <ConfirmDialog
        open={eliminarSeleccion}
        onOpenChange={(o) => !o && setEliminarSeleccion(false)}
        title={`¿Eliminar ${seleccion.size} PDF histórico${seleccion.size === 1 ? "" : "s"}?`}
        description="Dejarán de mostrarse para todos. Por trazabilidad, los archivos se conservan y queda registrado quién los eliminó (usuario y DNI) y la fecha."
        confirmText="Eliminar"
        onConfirm={() => void eliminarSeleccionados()}
        isDangerous
      />

      {verTodos && (
        <TodosHistoricosDialog open historicos={visibles} procedimiento={procedimiento} onOpenChange={setVerTodos} />
      )}
      {abierto && <SubirHistoricoDialog procedimiento={procedimiento} onClose={() => setAbierto(false)} />}

      <ConfirmDialog
        open={porRetirar !== null}
        onOpenChange={(o) => !o && setPorRetirar(null)}
        title="¿Eliminar este PDF histórico?"
        description="Dejará de mostrarse para todos. Por trazabilidad, el archivo se conserva y queda registrado quién lo eliminó (usuario y DNI) y la fecha."
        confirmText="Eliminar"
        onConfirm={confirmarRetiro}
        isDangerous
        isLoading={retirando}
      />
    </SectionCard>
  )
}

/** Elegir el anexo nuevo para los PDF seleccionados. */
function CambiarAnexoDialog({ procedimientoId, cantidad, onClose, onConfirm }: {
  procedimientoId: number
  cantidad: number
  onClose: () => void
  onConfirm: (anexoId: number) => void
}) {
  const { data: formatos = [], isLoading } = useGetFormatosProcedimientoQuery({ procedimientoId })
  const [anexo, setAnexo] = useState("")
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cambiar anexo</DialogTitle>
          <DialogDescription>{cantidad === 1 ? "El PDF seleccionado" : `Los ${cantidad} PDF seleccionados`} pasarán al anexo que elijas.</DialogDescription>
        </DialogHeader>
        <SelectNativo value={anexo} onChange={(e) => setAnexo(e.target.value)} aria-label="Anexo nuevo" placeholder={isLoading ? "Cargando anexos…" : "Elige el anexo"} disabled={isLoading}>
          <option value="">{isLoading ? "Cargando anexos…" : "Elige el anexo"}</option>
          {formatos.map((f) => <option key={f.id} value={f.id}>{f.anexo ? `${f.anexo} · ` : ""}{f.codigo} — {f.nombre}</option>)}
          <option value={GENERAL}>Anexo general · otros documentos del procedimiento</option>
          <option value={LEGAJOS}>Anexo Legajos · legajos del personal</option>
        </SelectNativo>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" disabled={anexo === ""} onClick={() => onConfirm(Number(anexo))}>Cambiar anexo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type Item = { archivo: File; anexoId: number | null; fecha: string | null; fechaDelNombre: boolean; estado: "listo" | "subiendo" | "ok" | "error"; errorServidor: string | null }

function SubirHistoricoDialog({
  procedimiento,
  onClose,
}: {
  procedimiento: { id: number; codigo: string; version?: string }
  onClose: () => void
}) {
  const { data: formatos = [], isLoading: cargandoFormatos } = useGetFormatosProcedimientoQuery({ procedimientoId: procedimiento.id })
  const [subir] = useSubirHistoricoMutation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const [arrastrando, setArrastrando] = useState(false)
  const [observacion, setObservacion] = useState("")
  const [subiendo, setSubiendo] = useState(false)
  // Anexo de la carga: se aplica a todos los PDF (cada uno se puede cambiar)
  const [anexoCarga, setAnexoCarga] = useState<number | null>(null)
  // Fecha de la carga: la toman los PDF cuyo nombre no trae fecha
  const [fechaCarga, setFechaCarga] = useState("")

  const etiquetaAnexo = (id: number | null) => {
    if (id === GENERAL) return "Anexo general · otros documentos del procedimiento"
    if (id === LEGAJOS) return "Anexo Legajos · legajos del personal"
    const f = formatos.find((x) => x.id === id)
    return f ? `${f.anexo ? `${f.anexo} · ` : ""}${f.codigo} — ${f.nombre}` : ""
  }
  const errorDe = (it: Item) => {
    if (it.errorServidor) return it.errorServidor
    if (!it.archivo.name.toLowerCase().endsWith(".pdf")) return "No es un PDF"
    if (it.archivo.size > MAX_MB * 1024 * 1024) return `Supera ${MAX_MB} MB`
    if (it.anexoId === null) return "Elige el anexo"
    if (!it.fecha) return "Indica la fecha"
    return null
  }

  const agregar = (lista: FileList | null | undefined) => {
    if (!lista?.length) return
    const nuevos: Item[] = [...lista].map((archivo) => ({
      archivo,
      anexoId: anexoCarga,
      ...(() => {
        const delNombre = fechaDeNombre(archivo.name.replace(/\.pdf$/i, ""))
        return { fecha: delNombre ?? (fechaCarga || null), fechaDelNombre: !!delNombre }
      })(),
      estado: "listo",
      errorServidor: null,
    }))
    setItems((prev) => [...prev.filter((p) => !nuevos.some((n) => n.archivo.name === p.archivo.name)), ...nuevos])
  }
  const cambiar = (nombre: string, c: Partial<Item>) =>
    setItems((prev) => prev.map((p) => (p.archivo.name === nombre ? { ...p, ...c, errorServidor: null, estado: p.estado === "ok" ? "ok" : "listo" } : p)))
  const quitar = (nombre: string) => setItems((prev) => prev.filter((p) => p.archivo.name !== nombre))
  const elegirFechaCarga = (f: string) => {
    // Los PDF sin fecha en el nombre (y aún sin cambiar a mano) toman la de la carga
    setItems((prev) => prev.map((p) => (p.estado !== "ok" && !p.fechaDelNombre && (!p.fecha || p.fecha === fechaCarga) ? { ...p, fecha: f || null } : p)))
    setFechaCarga(f)
  }
  const elegirAnexoCarga = (id: number | null) => {
    setAnexoCarga(id)
    // Los PDF que aún no tienen anexo toman el de la carga
    setItems((prev) => prev.map((p) => (p.estado !== "ok" && (p.anexoId === null || p.anexoId === anexoCarga) ? { ...p, anexoId: id } : p)))
  }

  const pendientes = items.filter((i) => i.estado !== "ok")
  const validos = pendientes.filter((i) => !errorDe(i))

  const guardar = async () => {
    if (!validos.length) return toast.error("Elige el anexo y revisa las fechas.")
    setSubiendo(true)
    let ok = 0
    for (const it of validos) {
      setItems((prev) => prev.map((p) => (p.archivo === it.archivo ? { ...p, estado: "subiendo" } : p)))
      const data = new FormData()
      data.append("file", it.archivo)
      if (it.anexoId === GENERAL) data.append("general", "true")
      if (it.anexoId === LEGAJOS) data.append("especial", "LEGAJOS")
      data.append("formatoIds", JSON.stringify(it.anexoId === GENERAL || it.anexoId === LEGAJOS ? [] : [it.anexoId]))
      data.append("fechaDocumento", it.fecha ?? "")
      if (observacion.trim()) data.append("observacion", observacion.trim())
      try {
        await subir({ procedimientoId: procedimiento.id, data }).unwrap()
        ok++
        setItems((prev) => prev.map((p) => (p.archivo === it.archivo ? { ...p, estado: "ok" } : p)))
      } catch (e) {
        setItems((prev) => prev.map((p) => (p.archivo === it.archivo ? { ...p, estado: "error", errorServidor: mensajeError(e) } : p)))
      }
    }
    setSubiendo(false)
    if (ok) toast.success(ok === 1 ? "1 PDF histórico subido." : `${ok} PDF históricos subidos.`)
    if (ok === validos.length && validos.length === pendientes.length) onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !subiendo && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Subir PDF históricos</DialogTitle>
          <DialogDescription>
            {procedimiento.codigo}{procedimiento.version ? ` · versión ${procedimiento.version}` : ""}. Puedes subir uno o varios a la vez.
            Elige el anexo; la fecha se toma del nombre de cada archivo o de la fecha de la carga.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_190px]">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="hist-anexo">¿A qué anexo pertenecen? *</label>
            <SelectNativo
              id="hist-anexo"
              value={anexoCarga ?? ""}
              onChange={(e) => elegirAnexoCarga(e.target.value ? Number(e.target.value) : null)}
              disabled={cargandoFormatos || subiendo}
              className="h-10 w-full rounded-[10px] border border-input bg-white px-3 text-sm"
            >
              <option value="">{cargandoFormatos ? "Cargando anexos…" : "Elige el anexo"}</option>
              {formatos.map((f) => <option key={f.id} value={f.id}>{etiquetaAnexo(f.id)}</option>)}
              <option value={GENERAL}>{etiquetaAnexo(GENERAL)}</option>
              <option value={LEGAJOS}>{etiquetaAnexo(LEGAJOS)}</option>
            </SelectNativo>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="hist-fecha-carga">Fecha para todos</label>
            <DatePicker value={fechaCarga} disabled={subiendo} className="[&_button]:h-10" aria-label="Fecha para todos"
              onChange={(v) => elegirFechaCarga(v)} />
          </div>
          </div>
          <div className="space-y-1.5">
            {!cargandoFormatos && !formatos.length && (
              <p className="rounded-[10px] border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                Este procedimiento aún no tiene anexos asociados. Pide a quien administra procedimientos que los agregue en «Formatos digitales».
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Solo aparecen los anexos de este procedimiento. Se aplica a todos los PDF de la carga; puedes cambiarlo en cada uno. La fecha se toma del final del nombre
              (<span className="font-mono">… - DD-MM-AAAA.pdf</span>); si el nombre no la trae, se usa la «Fecha para todos». En cada PDF puedes corregirla.
            </p>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); agregar(e.dataTransfer.files) }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed px-4 py-6 text-center transition-colors",
              arrastrando ? "border-brand-red bg-red-50/60" : "border-border bg-brand-surface hover:border-brand-red/50",
            )}
          >
            <input ref={inputRef} type="file" multiple accept="application/pdf,.pdf" className="hidden" onChange={(e) => { agregar(e.target.files); e.target.value = "" }} />
            <FileUpIcon className="h-7 w-7 text-brand-red" />
            <p className="text-sm font-semibold text-brand-ink">Arrastra los PDF aquí o haz clic para elegirlos</p>
            <p className="text-xs text-muted-foreground">Uno o varios a la vez, hasta {MAX_MB} MB cada uno.</p>
          </div>

          {items.length > 0 && (
            <ul className="divide-y divide-border rounded-[12px] border border-border">
              {items.map((it) => {
                const error = errorDe(it)
                const bloqueado = subiendo || it.estado === "ok" || it.estado === "subiendo"
                return (
                  <li key={it.archivo.name} className="space-y-2 px-3 py-2.5">
                    <div className="flex items-start gap-3">
                      {it.estado === "subiendo" ? <LoaderCircleIcon className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-brand-red" />
                        : it.estado === "ok" ? <CheckCircle2Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        : error ? <CircleAlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                        : <FileUpIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-brand-ink">{it.archivo.name}</p>
                        <p className={cn("text-xs", it.estado === "ok" ? "font-semibold text-emerald-700" : error ? "text-destructive" : "text-muted-foreground")}>
                          {it.estado === "ok" ? "Subido" : error ?? tamano(it.archivo.size)}
                        </p>
                      </div>
                      {!bloqueado && (
                        <button type="button" aria-label="Quitar" className="rounded p-0.5 hover:bg-muted" onClick={() => quitar(it.archivo.name)}>
                          <XIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {it.estado !== "ok" && (
                      <div className="grid gap-2 pl-7 sm:grid-cols-[1fr_170px]">
                        <SelectNativo
                          aria-label="Anexo"
                          value={it.anexoId ?? ""}
                          disabled={bloqueado}
                          onChange={(e) => cambiar(it.archivo.name, { anexoId: e.target.value ? Number(e.target.value) : null })}
                          className="h-9 rounded-[10px] border border-input bg-white px-2.5 text-xs"
                        >
                          <option value="">Elige el anexo</option>
                          {formatos.map((f) => <option key={f.id} value={f.id}>{etiquetaAnexo(f.id)}</option>)}
                          <option value={GENERAL}>Anexo general</option>
                          <option value={LEGAJOS}>Anexo Legajos</option>
                        </SelectNativo>
                        <DatePicker
                          aria-label="Fecha del documento"
                          value={it.fecha ?? ""}
                          disabled={bloqueado}
                          placeholder="Fecha"
                          onChange={(v) => cambiar(it.archivo.name, { fecha: v || null, fechaDelNombre: true })}
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="hist-obs">Observación (opcional)</label>
            <Textarea id="hist-obs" rows={2} value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Se aplica a todos los PDF de esta carga." />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={subiendo}>{items.some((i) => i.estado === "ok") ? "Cerrar" : "Cancelar"}</Button>
          <Button onClick={guardar} disabled={subiendo || !validos.length} className="gap-1.5">
            {subiendo ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <FileUpIcon className="h-4 w-4" />}
            {validos.length > 1 ? `Subir ${validos.length} PDF` : "Subir PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
