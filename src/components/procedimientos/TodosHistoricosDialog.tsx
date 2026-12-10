import { useEffect, useMemo, useRef, useState } from "react"
import { BookCopyIcon, DownloadIcon, LoaderCircleIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cargarPdfjs, dibujarPagina, type PdfDoc } from "@/components/procedimientos/FlipbookPdf"
import { useArchivoProtegidoMutation } from "@/modules/archivos/archivosApi"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import type { FormatoHistorico } from "@/modules/formato/api/formatoApi"
import { canvasAPagina, descargarBlob, pdfDeImagenes, type PaginaImagen } from "@/modules/pdf/pdfDeImagenes"

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const numeroAnexo = (t?: string | null) => Number(/(\d+)/.exec(t ?? "")?.[1] ?? 999)

interface Grupo { anexo: string; codigo: string; nombre: string; items: FormatoHistorico[] }

/** Escala de render para la descarga (2 ≈ 144 ppp: nítido y de tamaño razonable). */
const ESCALA_DESCARGA = 2

function cargarImagen(src: string): Promise<HTMLImageElement | null> {
  return new Promise((r) => {
    const img = new Image()
    img.onload = () => r(img)
    img.onerror = () => r(null)
    img.src = src
  })
}

/** Hoja separadora del anexo (A4 vertical) dibujada en canvas. */
async function hojaSeparadora(g: Grupo, codigoProc: string, logo: HTMLImageElement | null): Promise<PaginaImagen> {
  const W = 595, H = 842, k = ESCALA_DESCARGA
  const c = document.createElement("canvas")
  c.width = W * k
  c.height = H * k
  const ctx = c.getContext("2d")
  if (!ctx) throw new Error("Canvas no disponible")
  ctx.scale(k, k)
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = "#a71100"
  ctx.fillRect(0, 0, W, 14)
  ctx.fillStyle = "#a1a1aa"
  ctx.fillRect(0, H - 7, W, 7)
  if (logo) {
    const h = 34
    ctx.drawImage(logo, 36, 40, (logo.width / logo.height) * h, h)
  }
  ctx.textAlign = "center"
  ctx.textBaseline = "alphabetic"
  const cx = W / 2
  let y = H / 2 - 70
  Object.assign(ctx, { letterSpacing: "2.5px" })
  ctx.fillStyle = "#71717a"
  ctx.font = "bold 10px Arial, sans-serif"
  ctx.fillText(`${codigoProc} · FORMATOS HISTÓRICOS`.toUpperCase(), cx, y)
  Object.assign(ctx, { letterSpacing: "0px" })
  y += 62
  ctx.fillStyle = "#a71100"
  ctx.font = "bold 52px Georgia, 'Times New Roman', serif"
  ctx.fillText(g.anexo.toUpperCase(), cx, y)
  y += 40
  if (g.nombre) {
    ctx.fillStyle = "#27272a"
    ctx.font = "600 17px Arial, sans-serif"
    ctx.fillText(g.nombre, cx, y, W - 80)
    y += 22
  }
  if (g.codigo) {
    ctx.fillStyle = "#71717a"
    ctx.font = "12px Consolas, 'Courier New', monospace"
    ctx.fillText(g.codigo, cx, y)
    y += 18
  }
  y += 18
  ctx.fillStyle = "#52525b"
  ctx.font = "13px Arial, sans-serif"
  const n = g.items.length
  ctx.fillText(`${n} documento${n === 1 ? "" : "s"} · del ${fecha(g.items[0].fechaDocumento)} al ${fecha(g.items[n - 1].fechaDocumento)}`, cx, y)
  return canvasAPagina(c, W, H)
}

/** Páginas de un PDF histórico; se cargan solo cuando el bloque se acerca a la pantalla. */
function PaginasHistorico({ h }: { h: FormatoHistorico }) {
  const [obtener] = useArchivoProtegidoMutation()
  const caja = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [paginas, setPaginas] = useState<string[]>([])
  const [error, setError] = useState(false)

  useEffect(() => {
    const el = caja.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { rootMargin: "900px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible) return
    let vivo = true
    let doc: PdfDoc | null = null
    let blobUrl: string | null = null
    const creadas: string[] = []
    obtener({ url: `/formatos-historicos/${h.id}/pdf`, gestionId: gestionActivaId(), pdf: true }).unwrap()
      .then(async (u) => {
        blobUrl = u
        const pdfjs = await cargarPdfjs()
        doc = await pdfjs.getDocument({ url: u }).promise
        for (let n = 1; n <= doc.numPages && vivo; n++) {
          const img = await dibujarPagina(doc, n, 1400)
          creadas.push(img)
          if (vivo) setPaginas((p) => [...p, img])
        }
      })
      .catch(() => { if (vivo) setError(true) })
    return () => {
      vivo = false
      creadas.forEach((x) => URL.revokeObjectURL(x))
      if (blobUrl) URL.revokeObjectURL(blobUrl)
      void doc?.destroy()
    }
  }, [visible, h.id, obtener])

  return (
    <div ref={caja} className="space-y-3">
      <p className="text-xs font-semibold text-zinc-300">{h.titulo} · {fecha(h.fechaDocumento)}</p>
      {error ? <p className="rounded-md bg-red-950/50 px-3 py-2 text-xs text-red-200">No se pudo abrir este PDF.</p>
        : !paginas.length ? (
          <div className="grid aspect-[210/297] w-full place-items-center rounded-sm bg-zinc-800 text-xs text-zinc-400">
            <span className="flex items-center gap-2"><LoaderCircleIcon className="size-4 animate-spin" />Cargando…</span>
          </div>
        ) : paginas.map((src, i) => (
          <img key={src} src={src} alt={`${h.titulo}, página ${i + 1}`} draggable={false} className="pointer-events-none w-full rounded-sm bg-white shadow-lg" />
        ))}
    </div>
  )
}

/** Todos los PDF históricos juntos, agrupados por anexo, con una hoja separadora por anexo. */
export function TodosHistoricosDialog({ historicos, procedimiento, open, onOpenChange }: {
  historicos: FormatoHistorico[]
  procedimiento: { codigo: string }
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const [obtener] = useArchivoProtegidoMutation()
  const [progreso, setProgreso] = useState<{ hecho: number; total: number } | null>(null)
  const grupos = useMemo(() => {
    const m = new Map<string, Grupo>()
    for (const h of historicos) {
      const a = h.anexos[0]
      const clave = a ? `${a.anexo ?? ""}|${a.codigo}` : "sin"
      if (!m.has(clave)) m.set(clave, { anexo: a?.anexo ?? "Anexo general", codigo: a?.codigo ?? "", nombre: a?.nombre ?? (a ? "" : "Otros documentos del procedimiento"), items: [] })
      m.get(clave)!.items.push(h)
    }
    const lista = [...m.values()]
    lista.forEach((g) => g.items.sort((x, y) => x.fechaDocumento.localeCompare(y.fechaDocumento) || x.id - y.id))
    return lista.sort((x, y) => numeroAnexo(x.anexo) - numeroAnexo(y.anexo) || x.codigo.localeCompare(y.codigo))
  }, [historicos])

  /** Genera un solo PDF con las hojas separadoras y todos los históricos, en el mismo orden de la vista. */
  const descargar = async () => {
    if (progreso) return
    const total = historicos.length
    setProgreso({ hecho: 0, total })
    const paginas: PaginaImagen[] = []
    const fallidos: string[] = []
    let hecho = 0
    try {
      const pdfjs = await cargarPdfjs()
      const logo = await cargarImagen("/formatos/logo-pj.png")
      for (const g of grupos) {
        paginas.push(await hojaSeparadora(g, procedimiento.codigo, logo))
        for (const h of g.items) {
          let blobUrl: string | null = null
          let doc: PdfDoc | null = null
          try {
            blobUrl = await obtener({ url: `/formatos-historicos/${h.id}/pdf`, gestionId: gestionActivaId(), pdf: true }).unwrap()
            doc = await pdfjs.getDocument({ url: blobUrl }).promise
            for (let n = 1; n <= doc.numPages; n++) {
              const page = await doc.getPage(n)
              const base = page.getViewport({ scale: 1 })
              const vp = page.getViewport({ scale: ESCALA_DESCARGA })
              const c = document.createElement("canvas")
              c.width = Math.ceil(vp.width)
              c.height = Math.ceil(vp.height)
              const ctx = c.getContext("2d")
              if (!ctx) throw new Error("Canvas no disponible")
              ctx.fillStyle = "#fff"
              ctx.fillRect(0, 0, c.width, c.height)
              await page.render({ canvasContext: ctx, canvas: c, viewport: vp }).promise
              page.cleanup?.()
              paginas.push(await canvasAPagina(c, base.width, base.height))
            }
          } catch {
            fallidos.push(h.titulo)
          } finally {
            if (blobUrl) URL.revokeObjectURL(blobUrl)
            void doc?.destroy()
          }
          setProgreso({ hecho: ++hecho, total })
        }
      }
      descargarBlob(pdfDeImagenes(paginas), `Historicos ${procedimiento.codigo}.pdf`)
      if (fallidos.length) toast.warning(`Se descargó el PDF, pero ${fallidos.length} documento(s) no se pudieron incluir: ${fallidos.join(", ")}`)
      else toast.success(`PDF generado: ${paginas.length} página${paginas.length === 1 ? "" : "s"}`)
    } catch {
      toast.error("No se pudo generar el PDF")
    } finally {
      setProgreso(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="flex h-[94vh] max-w-[min(1100px,96vw)] flex-col gap-0 overflow-hidden bg-zinc-900 p-0 sm:max-w-[min(1100px,96vw)]"
        onContextMenu={(e) => e.preventDefault()}>
        <div className="flex shrink-0 items-center gap-3 border-b border-zinc-700 px-5 py-3 text-white">
          <BookCopyIcon className="size-5 text-red-400" />
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-base text-white">Todos los PDF históricos · {procedimiento.codigo}</DialogTitle>
            <p className="text-xs text-zinc-400">{historicos.length} documento{historicos.length === 1 ? "" : "s"} en {grupos.length} anexo{grupos.length === 1 ? "" : "s"}, ordenados por fecha</p>
          </div>
          {/* Índice rápido por anexo */}
          <div className="hidden flex-wrap gap-1.5 md:flex">
            {grupos.map((g, i) => (
              <a key={i} href={`#hist-anexo-${i}`} className="rounded-full border border-zinc-600 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200 hover:border-red-400 hover:text-white">
                {g.anexo} ({g.items.length})
              </a>
            ))}
          </div>
          <button type="button" onClick={() => void descargar()} disabled={!!progreso || !historicos.length}
            className="flex shrink-0 items-center gap-1.5 rounded-md bg-[#a71100] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8c0e00] disabled:opacity-70">
            {progreso ? <LoaderCircleIcon className="size-4 animate-spin" /> : <DownloadIcon className="size-4" />}
            {progreso ? `Generando ${progreso.hecho}/${progreso.total}…` : "Descargar PDF"}
          </button>
          <button type="button" aria-label="Cerrar" className="grid size-8 place-items-center rounded-md text-zinc-300 hover:bg-zinc-700" onClick={() => onOpenChange(false)}>
            <XIcon className="size-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 select-none">
          <div className="mx-auto max-w-3xl space-y-8">
            {grupos.map((g, i) => (
              <section key={i} id={`hist-anexo-${i}`} className="space-y-6 scroll-mt-4">
                {/* Hoja separadora del anexo */}
                <div className="relative grid aspect-[297/150] w-full place-items-center overflow-hidden rounded-sm bg-white text-center shadow-lg">
                  <div className="absolute inset-x-0 top-0 h-3 bg-[#a71100]" />
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-zinc-400" />
                  <img src="/formatos/logo-pj.png" alt="" className="absolute left-6 top-7 h-10 opacity-90" />
                  <div className="px-8">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">{procedimiento.codigo} · Formatos históricos</p>
                    <p className="mt-2 font-serif text-5xl font-bold text-[#a71100]">{g.anexo.toUpperCase()}</p>
                    {g.nombre && <p className="mt-2 text-lg font-semibold text-zinc-800">{g.nombre}</p>}
                    {g.codigo && <p className="font-mono text-sm text-zinc-500">{g.codigo}</p>}
                    <p className="mt-4 text-sm text-zinc-600">
                      {g.items.length} documento{g.items.length === 1 ? "" : "s"} · del {fecha(g.items[0].fechaDocumento)} al {fecha(g.items[g.items.length - 1].fechaDocumento)}
                    </p>
                  </div>
                </div>
                {g.items.map((h) => <PaginasHistorico key={h.id} h={h} />)}
              </section>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
