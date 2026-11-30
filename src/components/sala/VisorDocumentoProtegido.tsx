import { useEffect, useRef, useState } from "react"
import { BookOpenIcon, DownloadIcon, FileTextIcon, LoaderCircleIcon, MinusIcon, PlusIcon, ShieldCheckIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { FlipbookPdf, cargarPdfjs, dibujarPagina, type PdfDoc } from "@/components/procedimientos/FlipbookPdf"
import { cn } from "@/lib/utils"

type Modo = "libro" | "pdf"
const ALTO_RENDER = 1600

/** Páginas del PDF dibujadas como imágenes (sin el visor del navegador, que permite descargar). */
function PaginasPdf({ url, titulo }: { url: string; titulo: string }) {
  const [paginas, setPaginas] = useState<string[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [zoom, setZoom] = useState(100)

  useEffect(() => {
    let vivo = true
    let doc: PdfDoc | null = null
    const urls: string[] = []
    void (async () => {
      try {
        const pdfjs = await cargarPdfjs()
        doc = await pdfjs.getDocument({ url }).promise
        if (!vivo) return
        setTotal(doc.numPages)
        for (let n = 1; n <= doc.numPages && vivo; n++) {
          const img = await dibujarPagina(doc, n, ALTO_RENDER)
          if (!vivo) { URL.revokeObjectURL(img); break }
          urls.push(img)
          setPaginas((p) => [...p, img])
        }
      } catch {
        if (vivo) setError("No se pudo mostrar el documento.")
      }
    })()
    return () => {
      vivo = false
      void doc?.destroy()
      urls.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [url])

  if (error) return <div className="grid h-full place-items-center p-6 text-sm text-destructive">{error}</div>

  return (
    <div className="relative h-full">
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-full border bg-white/95 px-1.5 py-1 text-xs shadow-sm">
        <button type="button" aria-label="Alejar" className="rounded-full p-1 hover:bg-muted" onClick={() => setZoom((z) => Math.max(50, z - 10))}><MinusIcon className="size-3.5" /></button>
        <span className="w-10 text-center tabular-nums">{zoom}%</span>
        <button type="button" aria-label="Acercar" className="rounded-full p-1 hover:bg-muted" onClick={() => setZoom((z) => Math.min(200, z + 10))}><PlusIcon className="size-3.5" /></button>
      </div>
      <div className="h-full overflow-auto p-4">
        <div className="mx-auto space-y-4" style={{ width: `${zoom * 0.8}%`, minWidth: 320 }}>
          {paginas.map((src, i) => (
            <img key={i} src={src} alt={`${titulo} — página ${i + 1}`} draggable={false}
              className="pointer-events-none w-full rounded-[4px] bg-white shadow-[0_4px_16px_-6px_rgba(16,24,40,.25)] select-none" />
          ))}
          {(total === 0 || paginas.length < total) && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <LoaderCircleIcon className="size-4 animate-spin" />
              {total ? `Cargando página ${paginas.length + 1} de ${total}…` : "Cargando documento…"}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Visor de documentos de la Sala: modo Libro (flipbook) o PDF (páginas).
 * Sin descarga ni impresión para los demás perfiles: bloquea clic derecho, arrastre, Ctrl+S y Ctrl+P.
 * `permitirDescarga` (superadmin / coordinador del SGC) muestra el botón Descargar.
 */
export function VisorDocumentoProtegido({ url, titulo, permitirDescarga = false }: { url: string; titulo: string; permitirDescarga?: boolean }) {
  const [modo, setModo] = useState<Modo>(() => {
    try { return (localStorage.getItem("sala-visor-modo") as Modo) || "libro" } catch { return "libro" }
  })
  const raiz = useRef<HTMLDivElement>(null)

  const cambiar = (m: Modo) => {
    setModo(m)
    try { localStorage.setItem("sala-visor-modo", m) } catch { /* sin almacenamiento */ }
  }

  // Bloquea guardar / imprimir mientras se ve un documento (salvo quien puede descargar)
  useEffect(() => {
    if (permitirDescarga) return
    const teclas = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && (k === "s" || k === "p")) { e.preventDefault(); e.stopPropagation() }
    }
    window.addEventListener("keydown", teclas, true)
    document.body.classList.add("sala-sin-impresion")
    return () => {
      window.removeEventListener("keydown", teclas, true)
      document.body.classList.remove("sala-sin-impresion")
    }
  }, [permitirDescarga])

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-[10px] border bg-muted/40 p-0.5">
          {([["libro", "Libro", BookOpenIcon], ["pdf", "PDF", FileTextIcon]] as const).map(([m, etiqueta, Icono]) => (
            <button key={m} type="button" onClick={() => cambiar(m)}
              className={cn("flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors",
                modo === m ? "bg-white text-brand-red shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <Icono className="size-3.5" />{etiqueta}
            </button>
          ))}
        </div>
        {permitirDescarga ? (
          <a href={url} download={`${titulo}.pdf`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}>
            <DownloadIcon className="size-3.5" />Descargar PDF
          </a>
        ) : (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><ShieldCheckIcon className="size-3.5" />Solo lectura: descarga e impresión deshabilitadas</span>
        )}
      </div>

      <div ref={raiz}
        onContextMenu={(e) => { if (!permitirDescarga) e.preventDefault() }}
        onDragStart={(e) => { if (!permitirDescarga) e.preventDefault() }}
        onCopy={(e) => { if (!permitirDescarga) e.preventDefault() }}
        className={cn("min-h-[70vh] flex-1 overflow-hidden rounded-[12px] border select-none", modo === "pdf" ? "bg-zinc-100" : "bg-zinc-900")}>
        {modo === "libro"
          ? <FlipbookPdf key={url} pdfUrl={url} titulo={titulo} className="h-full min-h-[70vh]" />
          : <PaginasPdf key={url} url={url} titulo={titulo} />}
      </div>
    </div>
  )
}
