import { useEffect, useRef, useState } from "react"
import { LoaderCircleIcon, MaximizeIcon, MinimizeIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"
import { cargarPdfjs, dibujarPagina, type PdfDoc } from "@/components/procedimientos/FlipbookPdf"

/**
 * Vista PDF de solo lectura: las páginas se dibujan como imágenes (no se carga
 * el visor del navegador), así no aparecen sus botones de descargar o imprimir.
 */
export function PaginasPdf({ url }: { url: string }) {
  const [paginas, setPaginas] = useState<string[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(100)
  const raiz = useRef<HTMLDivElement>(null)
  const [completa, setCompleta] = useState(false)

  // Pantalla completa: sigue el estado real (también si se sale con Esc)
  useEffect(() => {
    const f = () => setCompleta(document.fullscreenElement === raiz.current)
    document.addEventListener("fullscreenchange", f)
    return () => document.removeEventListener("fullscreenchange", f)
  }, [])
  const alternarPantalla = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void raiz.current?.requestFullscreen?.()
  }

  useEffect(() => {
    let vivo = true
    let doc: PdfDoc | null = null
    const creadas: string[] = []
    // El componente se monta de nuevo por cada documento (key={url})
    cargarPdfjs()
      .then((pdfjs) => pdfjs.getDocument({ url }).promise)
      .then(async (d) => {
        doc = d
        if (!vivo) return
        setTotal(d.numPages)
        for (let n = 1; n <= d.numPages && vivo; n++) {
          const img = await dibujarPagina(d, n, 1600)
          creadas.push(img)
          if (vivo) setPaginas((p) => [...p, img])
        }
      })
      .catch(() => { if (vivo) setError(true) })
    return () => {
      vivo = false
      creadas.forEach((u) => URL.revokeObjectURL(u))
      void doc?.destroy()
    }
  }, [url])

  if (error) return <p className="p-6 text-center text-sm text-zinc-300">No se pudo abrir el documento.</p>

  return (
    <div ref={raiz} className="flex h-full min-h-0 flex-col bg-zinc-900">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-700 px-3 py-2 text-xs text-zinc-300">
        <span>{total ? `${total} página${total === 1 ? "" : "s"}` : "Cargando…"}</span>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Alejar" className="grid size-7 place-items-center rounded-md hover:bg-zinc-700 disabled:opacity-40"
            disabled={zoom <= 60} onClick={() => setZoom((z) => z - 20)}><ZoomOutIcon className="size-4" /></button>
          <span className="w-10 text-center">{zoom}%</span>
          <button type="button" aria-label="Acercar" className="grid size-7 place-items-center rounded-md hover:bg-zinc-700 disabled:opacity-40"
            disabled={zoom >= 200} onClick={() => setZoom((z) => z + 20)}><ZoomInIcon className="size-4" /></button>
          <span className="mx-1 h-4 w-px bg-zinc-700" />
          <button type="button" aria-label={completa ? "Salir de pantalla completa" : "Pantalla completa"} title={completa ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 hover:bg-zinc-700" onClick={alternarPantalla}>
            {completa ? <MinimizeIcon className="size-4" /> : <MaximizeIcon className="size-4" />}
            <span className="hidden sm:inline">{completa ? "Salir" : "Pantalla completa"}</span>
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <div className="mx-auto space-y-4" style={{ width: `${Math.min(zoom, 200) * 0.8}%`, minWidth: 320 }}>
          {paginas.map((src, i) => (
            <img key={src} src={src} alt={`Página ${i + 1}`} draggable={false}
              className="pointer-events-none w-full rounded-sm bg-white shadow-lg" />
          ))}
          {paginas.length < total && (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-zinc-300">
              <LoaderCircleIcon className="size-4 animate-spin" /> Cargando página {paginas.length + 1} de {total}…
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
