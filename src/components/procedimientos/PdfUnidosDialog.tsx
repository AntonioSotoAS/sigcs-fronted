import { useEffect, useRef, useState } from "react"
import { BookCopyIcon, DownloadIcon, LoaderCircleIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cargarPdfjs, dibujarPagina, type PdfDoc } from "@/components/procedimientos/FlipbookPdf"
import { useArchivoProtegidoMutation } from "@/modules/archivos/archivosApi"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import { canvasAPagina, descargarBlob, pdfDeImagenes, type PaginaImagen } from "@/modules/pdf/pdfDeImagenes"

/** Un PDF protegido del sistema. */
export interface DocUnido { key: string; titulo: string; url: string }

/** Hoja separadora que va antes de un bloque de documentos. */
export interface Separador {
  /** Línea pequeña superior (p. ej. "P-SIS-01 · Formatos históricos"). */
  etiqueta: string
  /** Texto grande ("ANEXO 2", "INDICADOR"). */
  grande: string
  nombre?: string
  codigo?: string
  detalle?: string
  /** Texto del acceso rápido en la cabecera. */
  chip: string
}

export interface BloqueUnido { id: string; separador: Separador; docs: DocUnido[]; vacio?: string }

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

/** Hoja separadora (A4 vertical) dibujada en canvas para el PDF descargado. */
async function hojaSeparadora(s: Separador, logo: HTMLImageElement | null): Promise<PaginaImagen> {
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
  const cx = W / 2
  let y = H / 2 - 70
  Object.assign(ctx, { letterSpacing: "2.5px" })
  ctx.fillStyle = "#71717a"
  ctx.font = "bold 10px Arial, sans-serif"
  ctx.fillText(s.etiqueta.toUpperCase(), cx, y, W - 60)
  Object.assign(ctx, { letterSpacing: "0px" })
  y += 62
  ctx.fillStyle = "#a71100"
  ctx.font = "bold 52px Georgia, 'Times New Roman', serif"
  ctx.fillText(s.grande.toUpperCase(), cx, y, W - 60)
  y += 40
  if (s.nombre) {
    ctx.fillStyle = "#27272a"
    ctx.font = "600 17px Arial, sans-serif"
    ctx.fillText(s.nombre, cx, y, W - 80)
    y += 22
  }
  if (s.codigo) {
    ctx.fillStyle = "#71717a"
    ctx.font = "12px Consolas, 'Courier New', monospace"
    ctx.fillText(s.codigo, cx, y)
    y += 18
  }
  if (s.detalle) {
    y += 18
    ctx.fillStyle = "#52525b"
    ctx.font = "13px Arial, sans-serif"
    ctx.fillText(s.detalle, cx, y, W - 80)
  }
  return canvasAPagina(c, W, H)
}

/** Páginas de un PDF; se cargan solo cuando el bloque se acerca a la pantalla. */
function PaginasDoc({ doc }: { doc: DocUnido }) {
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
    let pdf: PdfDoc | null = null
    let blobUrl: string | null = null
    const creadas: string[] = []
    obtener({ url: doc.url, gestionId: gestionActivaId(), pdf: true }).unwrap()
      .then(async (u) => {
        blobUrl = u
        const pdfjs = await cargarPdfjs()
        pdf = await pdfjs.getDocument({ url: u }).promise
        for (let n = 1; n <= pdf.numPages && vivo; n++) {
          const img = await dibujarPagina(pdf, n, 1400)
          creadas.push(img)
          if (vivo) setPaginas((p) => [...p, img])
        }
      })
      .catch(() => { if (vivo) setError(true) })
    return () => {
      vivo = false
      creadas.forEach((x) => URL.revokeObjectURL(x))
      if (blobUrl) URL.revokeObjectURL(blobUrl)
      void pdf?.destroy()
    }
  }, [visible, doc.url, obtener])

  return (
    <div ref={caja} className="space-y-3">
      <p className="text-xs font-semibold text-zinc-300">{doc.titulo}</p>
      {error ? <p className="rounded-md bg-red-950/50 px-3 py-2 text-xs text-red-200">No se pudo abrir este PDF.</p>
        : !paginas.length ? (
          <div className="grid aspect-[210/297] w-full place-items-center rounded-sm bg-zinc-800 text-xs text-zinc-400">
            <span className="flex items-center gap-2"><LoaderCircleIcon className="size-4 animate-spin" />Cargando…</span>
          </div>
        ) : paginas.map((src, i) => (
          <img key={src} src={src} alt={`${doc.titulo}, página ${i + 1}`} draggable={false} className="pointer-events-none w-full rounded-sm bg-white shadow-lg" />
        ))}
    </div>
  )
}

/**
 * Varios PDF unidos en una sola vista, con una hoja separadora por bloque,
 * y descarga de todo como un único PDF.
 */
export function PdfUnidosDialog({ titulo, subtitulo, nombreArchivo, bloques, open, onOpenChange }: {
  titulo: string
  subtitulo: string
  nombreArchivo: string
  bloques: BloqueUnido[]
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const [obtener] = useArchivoProtegidoMutation()
  const [progreso, setProgreso] = useState<{ hecho: number; total: number } | null>(null)
  const totalDocs = bloques.reduce((n, b) => n + b.docs.length, 0)

  const descargar = async () => {
    if (progreso) return
    setProgreso({ hecho: 0, total: totalDocs })
    const paginas: PaginaImagen[] = []
    const fallidos: string[] = []
    let hecho = 0
    try {
      const pdfjs = await cargarPdfjs()
      const logo = await cargarImagen("/formatos/logo-pj.png")
      for (const b of bloques) {
        paginas.push(await hojaSeparadora(b.separador, logo))
        for (const d of b.docs) {
          let blobUrl: string | null = null
          let pdf: PdfDoc | null = null
          try {
            blobUrl = await obtener({ url: d.url, gestionId: gestionActivaId(), pdf: true }).unwrap()
            pdf = await pdfjs.getDocument({ url: blobUrl }).promise
            for (let n = 1; n <= pdf.numPages; n++) {
              const page = await pdf.getPage(n)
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
            fallidos.push(d.titulo)
          } finally {
            if (blobUrl) URL.revokeObjectURL(blobUrl)
            void pdf?.destroy()
          }
          setProgreso({ hecho: ++hecho, total: totalDocs })
        }
      }
      descargarBlob(pdfDeImagenes(paginas), nombreArchivo)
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
            <DialogTitle className="truncate text-base text-white">{titulo}</DialogTitle>
            <p className="text-xs text-zinc-400">{subtitulo}</p>
          </div>
          <div className="hidden max-w-[40%] flex-wrap justify-end gap-1.5 md:flex">
            {bloques.map((b) => (
              <a key={b.id} href={`#unido-${b.id}`} className="rounded-full border border-zinc-600 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200 hover:border-red-400 hover:text-white">
                {b.separador.chip}
              </a>
            ))}
          </div>
          <button type="button" onClick={() => void descargar()} disabled={!!progreso || !totalDocs}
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
            {bloques.map((b) => (
              <section key={b.id} id={`unido-${b.id}`} className="scroll-mt-4 space-y-6">
                <div className="relative grid aspect-[297/150] w-full place-items-center overflow-hidden rounded-sm bg-white text-center shadow-lg">
                  <div className="absolute inset-x-0 top-0 h-3 bg-[#a71100]" />
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-zinc-400" />
                  <img src="/formatos/logo-pj.png" alt="" className="absolute left-6 top-7 h-10 opacity-90" />
                  <div className="px-8">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">{b.separador.etiqueta}</p>
                    <p className="mt-2 font-serif text-5xl font-bold text-[#a71100]">{b.separador.grande.toUpperCase()}</p>
                    {b.separador.nombre && <p className="mt-2 text-lg font-semibold text-zinc-800">{b.separador.nombre}</p>}
                    {b.separador.codigo && <p className="font-mono text-sm text-zinc-500">{b.separador.codigo}</p>}
                    {b.separador.detalle && <p className="mt-4 text-sm text-zinc-600">{b.separador.detalle}</p>}
                  </div>
                </div>
                {!b.docs.length && b.vacio && <p className="rounded-md bg-zinc-800 px-3 py-2 text-center text-xs text-zinc-400">{b.vacio}</p>}
                {b.docs.map((d) => <PaginasDoc key={d.key} doc={d} />)}
              </section>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
