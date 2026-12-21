import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import { ChevronLeftIcon, ChevronRightIcon, LoaderCircleIcon, MoveIcon, StampIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cargarPdfjs, dibujarPagina, type PdfDoc } from "@/components/procedimientos/FlipbookPdf"
import { useArchivoProtegidoMutation } from "@/modules/archivos/archivosApi"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import { useVisarIndicadorMutation, type FormatoHistorico } from "@/modules/formato/api/formatoApi"
import { useAppSelector } from "@/store/hooks"
import { mensajeError } from "@/lib/notify"
import { fechaHora } from "@/lib/fecha-hora"

/** Mismo tamaño (en puntos PDF) que usa el backend al sellar. */
/** Diseño del sello (viewBox del SVG) */
const BASE_ANCHO = 220
const BASE_ALTO = 88
/** Tamaño real en la hoja: 55 % del diseño (igual que el backend) */
const SELLO_ANCHO = BASE_ANCHO * 0.55
const SELLO_ALTO = BASE_ALTO * 0.55

/** El sello tal como queda en el PDF (SVG con las mismas medidas, escala con la página). */
function SelloSvg({ visador, fecha }: { visador: string; fecha: string }) {
  const verde = "#15803d"
  return (
    <svg viewBox={`0 0 ${BASE_ANCHO} ${BASE_ALTO}`} className="h-full w-full overflow-visible" aria-hidden>
      <rect x="1.1" y="1.1" width={BASE_ANCHO - 2.2} height={BASE_ALTO - 2.2} fill="#f0fdf4" fillOpacity="0.55" stroke={verde} strokeOpacity="0.9" strokeWidth="2.2" />
      <rect x="4" y="4" width={BASE_ANCHO - 8} height={BASE_ALTO - 8} fill="none" stroke={verde} strokeOpacity="0.75" strokeWidth="0.7" />
      <circle cx="24" cy="26" r="12" fill={verde} fillOpacity="0.92" />
      <path d="M18.5 26 L22.5 30.5 L30 21" fill="none" stroke="#fff" strokeWidth="2.2" />
      <text x="44" y="32" fontFamily="Helvetica, Arial, sans-serif" fontWeight="700" fontSize="19" fill={verde}>VISADO</text>
      <text x="44" y="43" fontFamily="Helvetica, Arial, sans-serif" fontWeight="700" fontSize="6" fill={verde}>SISTEMA DE GESTIÓN DE LA CALIDAD</text>
      <line x1="10" y1="50" x2={BASE_ANCHO - 10} y2="50" stroke={verde} strokeOpacity="0.7" strokeWidth="0.6" />
      {([["Visador:", visador, 61], ["Cargo:", "Coordinador del SGC", 71], ["Fecha:", fecha, 81]] as const).map(([e, v, y]) => (
        <text key={e} x="10" y={y} fontFamily="Helvetica, Arial, sans-serif" fontWeight="700" fontSize="7" fill={verde}>
          {e}<tspan dx="3" fontSize="7.5" fill="#0d4d24">{v}</tspan>
        </text>
      ))}
    </svg>
  )
}

/**
 * Visar un indicador eligiendo dónde va el sello: se muestra el PDF,
 * se arrastra el sello a cualquier lugar y se puede cambiar de página.
 */
export function VisarIndicadorDialog({ h, onClose }: { h: FormatoHistorico; onClose: () => void }) {
  const usuario = useAppSelector((s) => s.auth.user)
  const nombre = [usuario?.nombres, usuario?.apellidoPaterno, usuario?.apellidoMaterno].filter(Boolean).join(" ") || "—"
  const ahora = fechaHora(new Date().toISOString())
  const [visar, { isLoading: visando }] = useVisarIndicadorMutation()
  const [obtener] = useArchivoProtegidoMutation()

  const docRef = useRef<PdfDoc | null>(null)
  const [total, setTotal] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [img, setImg] = useState<string | null>(null)
  const [tamPag, setTamPag] = useState<{ w: number; h: number } | null>(null)
  const [error, setError] = useState(false)
  // Esquina superior izquierda del sello, como fracción de la página (null = posición por defecto)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const lienzo = useRef<HTMLDivElement>(null)

  // Cargar el PDF original
  useEffect(() => {
    let vivo = true
    let blob: string | null = null
    obtener({ url: `/formatos-historicos/${h.id}/pdf`, gestionId: gestionActivaId(), pdf: true }).unwrap()
      .then(async (u) => {
        blob = u
        const pdfjs = await cargarPdfjs()
        const doc = await pdfjs.getDocument({ url: u }).promise
        if (!vivo) { void doc.destroy(); return }
        docRef.current = doc
        setTotal(doc.numPages)
      })
      .catch(() => { if (vivo) setError(true) })
    return () => {
      vivo = false
      if (blob) URL.revokeObjectURL(blob)
      void docRef.current?.destroy()
      docRef.current = null
    }
  }, [h.id, obtener])

  // Dibujar la página elegida
  useEffect(() => {
    const doc = docRef.current
    if (!doc || !total) return
    let vivo = true
    let url: string | null = null
    doc.getPage(pagina)
      .then(async (p) => {
        const v = p.getViewport({ scale: 1 })
        url = await dibujarPagina(doc, pagina, 1300)
        if (!vivo) { URL.revokeObjectURL(url); return }
        setTamPag({ w: v.width, h: v.height })
        setImg(url)
      })
      .catch(() => { if (vivo) setError(true) })
    return () => {
      vivo = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [pagina, total])

  const fw = tamPag ? SELLO_ANCHO / tamPag.w : 0.37
  const fh = tamPag ? SELLO_ALTO / tamPag.h : 0.1
  const limitar = (x: number, y: number) => ({ x: Math.min(Math.max(0, x), 1 - fw), y: Math.min(Math.max(0, y), 1 - fh) })
  // Por defecto: abajo a la derecha (igual que el backend)
  const actual = pos ?? (tamPag ? limitar((tamPag.w - SELLO_ANCHO - 44) / tamPag.w, (tamPag.h - 118 - SELLO_ALTO) / tamPag.h) : { x: 0.55, y: 0.75 })

  const arrastrar = (e: React.PointerEvent<HTMLDivElement>) => {
    const caja = lienzo.current?.getBoundingClientRect()
    if (!caja || visando) return
    e.preventDefault()
    const x0 = e.clientX, y0 = e.clientY, inicio = actual
    const mover = (ev: PointerEvent) =>
      setPos(limitar(inicio.x + (ev.clientX - x0) / caja.width, inicio.y + (ev.clientY - y0) / caja.height))
    const soltar = () => {
      window.removeEventListener("pointermove", mover)
      window.removeEventListener("pointerup", soltar)
    }
    window.addEventListener("pointermove", mover)
    window.addEventListener("pointerup", soltar)
  }
  // Clic en la página: el sello se centra donde hiciste clic
  const colocar = (e: React.MouseEvent<HTMLDivElement>) => {
    const caja = lienzo.current?.getBoundingClientRect()
    if (!caja || visando || (e.target as HTMLElement).closest("[data-sello]")) return
    setPos(limitar((e.clientX - caja.left) / caja.width - fw / 2, (e.clientY - caja.top) / caja.height - fh / 2))
  }

  const confirmar = async () => {
    try {
      await visar({ id: h.id, pagina, x: actual.x, y: actual.y }).unwrap()
      toast.success("Indicador visado. El PDF ya tiene el sello.")
      onClose()
    } catch (e) {
      toast.error(mensajeError(e))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !visando && onClose()}>
      <DialogContent className="flex max-h-[96vh] flex-col gap-3 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Visar indicador</DialogTitle>
          <DialogDescription className="truncate">{h.titulo}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><MoveIcon className="h-3.5 w-3.5" />Arrastra el sello o haz clic donde quieras ponerlo.</span>
          {total > 1 && (
            <span className="flex items-center gap-1">
              <Button type="button" variant="outline" size="icon" className="size-7" disabled={pagina <= 1 || visando} onClick={() => setPagina((p) => p - 1)} aria-label="Página anterior">
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <span className="w-24 text-center font-medium text-brand-ink">Página {pagina} de {total}</span>
              <Button type="button" variant="outline" size="icon" className="size-7" disabled={pagina >= total || visando} onClick={() => setPagina((p) => p + 1)} aria-label="Página siguiente">
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </span>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg bg-zinc-800 p-3">
          {error ? (
            <p className="py-10 text-center text-sm text-zinc-300">No se pudo abrir el PDF.</p>
          ) : !img ? (
            <p className="flex items-center justify-center gap-2 py-16 text-sm text-zinc-300"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando PDF…</p>
          ) : (
            <div ref={lienzo} onClick={colocar} className="relative mx-auto w-full max-w-[640px] cursor-crosshair select-none bg-white shadow-lg">
              <img src={img} alt={`Página ${pagina}`} draggable={false} className="pointer-events-none block w-full" />
              <div
                data-sello
                onPointerDown={arrastrar}
                className="absolute cursor-grab touch-none active:cursor-grabbing"
                style={{
                  left: `${actual.x * 100}%`,
                  top: `${actual.y * 100}%`,
                  width: `${fw * 100}%`,
                  height: `${fh * 100}%`,
                  transform: "rotate(-6deg)",
                  transformOrigin: "bottom left",
                }}
                title="Arrastra para mover el sello"
              >
                <SelloSvg visador={nombre} fecha={ahora} />
                <div className="pointer-events-none absolute -inset-1 rounded-sm outline-2 outline-dashed outline-green-600/50" />
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">Además, cada página llevará al pie una línea verde de visado. Esta acción no se puede deshacer.</p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={visando}>Cancelar</Button>
          {pos && <Button type="button" variant="ghost" onClick={() => setPos(null)} disabled={visando}>Posición por defecto</Button>}
          <Button type="button" className="gap-1.5 bg-green-700 text-white hover:bg-green-800" onClick={() => void confirmar()} disabled={visando || !img}>
            {visando ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <StampIcon className="h-4 w-4" />}
            {visando ? "Sellando…" : `Visar y sellar en la página ${pagina}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
