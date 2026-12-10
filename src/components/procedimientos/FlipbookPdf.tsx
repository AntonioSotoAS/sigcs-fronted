import { useCallback, useEffect, useRef, useState } from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  DownloadIcon,
  LayoutGridIcon,
  LoaderCircleIcon,
  MaximizeIcon,
  MinimizeIcon,
  Volume2Icon,
  VolumeXIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Visor tipo libro (flipbook) para PDF: las páginas se voltean en 3D con sonido de hoja.
 * El PDF original no cambia: se dibuja en el navegador con pdf.js y se descarga igual.
 * Requiere la dependencia pdfjs-dist (npm install pdfjs-dist).
 */

// ---- pdf.js (tipos mínimos que usamos) -------------------------------------
interface PdfViewport { width: number; height: number }
interface PdfPage {
  getViewport(o: { scale: number }): PdfViewport
  render(o: { canvasContext: CanvasRenderingContext2D; canvas: HTMLCanvasElement; viewport: PdfViewport }): { promise: Promise<void> }
  cleanup?: () => void
}
export interface PdfDoc { numPages: number; getPage(n: number): Promise<PdfPage>; destroy(): Promise<void> }
interface PdfJs {
  GlobalWorkerOptions: { workerSrc: string }
  getDocument(src: { url: string }): { promise: Promise<PdfDoc> }
}

let pdfjsPromesa: Promise<PdfJs> | null = null
export function cargarPdfjs(): Promise<PdfJs> {
  pdfjsPromesa ??= (async () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore -- dependencia: npm install pdfjs-dist
    const mod = await import("pdfjs-dist")
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore -- worker de pdf.js servido por Vite
    const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    const pdfjs = mod as unknown as PdfJs
    pdfjs.GlobalWorkerOptions.workerSrc = (worker as { default: string }).default
    return pdfjs
  })()
  pdfjsPromesa.catch(() => { pdfjsPromesa = null })
  return pdfjsPromesa
}

/** Dibuja una página en JPEG (object URL) con la altura indicada en px. */
export async function dibujarPagina(doc: PdfDoc, n: number, alto: number): Promise<string> {
  const page = await doc.getPage(n)
  const base = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale: alto / base.height })
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas no disponible")
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, canvas, viewport }).promise
  page.cleanup?.()
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92))
  if (!blob) throw new Error("No se pudo generar la página")
  return URL.createObjectURL(blob)
}

// ---- Sonido de hoja (sintetizado, sin archivos de audio) -------------------
let audioCtx: AudioContext | null = null
function sonarHoja() {
  try {
    audioCtx ??= new AudioContext()
    const ctx = audioCtx
    if (ctx.state === "suspended") void ctx.resume()
    const dur = 0.5
    const largo = Math.floor(ctx.sampleRate * dur)
    const buffer = ctx.createBuffer(1, largo, ctx.sampleRate)
    const datos = buffer.getChannelData(0)
    for (let i = 0; i < largo; i++) {
      const t = i / largo
      // Sube rápido, cae suave, con pequeños "golpes" del papel
      const envolvente = Math.min(1, t / 0.12) * Math.pow(1 - t, 1.6)
      const aleteo = 0.65 + 0.35 * Math.sin(t * 46 + Math.sin(t * 13) * 3)
      datos[i] = (Math.random() * 2 - 1) * envolvente * aleteo
    }
    const fuente = ctx.createBufferSource()
    fuente.buffer = buffer
    const banda = ctx.createBiquadFilter()
    banda.type = "bandpass"
    banda.Q.value = 0.7
    const ahora = ctx.currentTime
    banda.frequency.setValueAtTime(900, ahora)
    banda.frequency.exponentialRampToValueAtTime(3800, ahora + dur * 0.55)
    banda.frequency.exponentialRampToValueAtTime(1600, ahora + dur)
    const graves = ctx.createBiquadFilter()
    graves.type = "highpass"
    graves.frequency.value = 350
    const volumen = ctx.createGain()
    volumen.gain.value = 0.45
    fuente.connect(banda).connect(graves).connect(volumen).connect(ctx.destination)
    fuente.start()
  } catch {
    /* sin audio disponible */
  }
}

// ---- Distribución de páginas -----------------------------------------------
type Pagina = number | null
const DURACION = 750
const ALTO_PAGINA = 1700 // px de render: nítido incluso con zoom
const ALTO_MINIATURA = 240

interface Movimiento {
  dir: "sig" | "ant"
  desde: [Pagina, Pagina]
  hasta: [Pagina, Pagina]
  destino: number
}
interface Animacion extends Movimiento {
  /** Ángulos de inicio y fin (grados) y duración */
  ini: number
  fin: number
  ms: number
  /** true = la hoja regresa a su sitio (arrastre soltado antes de tiempo) */
  cancelar: boolean
}
interface Arrastre extends Movimiento { p: number }

/** Ángulo de la hoja sin voltear [0] y volteada [1]. */
const angulos = (dir: "sig" | "ant", doble: boolean): [number, number] =>
  dir === "sig" ? [0, -180] : doble ? [0, 180] : [-180, 0]

export function FlipbookPdf({ pdfUrl, titulo, onDescargar, className }: {
  pdfUrl: string
  titulo?: string
  onDescargar?: () => void
  className?: string
}) {
  const raiz = useRef<HTMLDivElement>(null)
  const escenario = useRef<HTMLDivElement>(null)
  const docRef = useRef<PdfDoc | null>(null)
  const urlsRef = useRef<string[]>([])
  const pendientes = useRef(new Set<string>())
  const cola = useRef<Promise<void>>(Promise.resolve())

  const [total, setTotal] = useState(0)
  const [proporcion, setProporcion] = useState(0.707)
  const [error, setError] = useState<string | null>(null)
  const [imagenes, setImagenes] = useState<Record<number, string>>({})
  const [miniaturas, setMiniaturas] = useState<Record<number, string>>({})
  const [pagina, setPagina] = useState(1)
  const [anim, setAnim] = useState<Animacion | null>(null)
  const [arrastre, setArrastre] = useState<Arrastre | null>(null)
  const gesto = useRef<{ x0: number; t0: number; dir: "sig" | "ant"; mov: Movimiento; activo: boolean; p: number } | null>(null)
  const suprimirClick = useRef(false)
  const [zoom, setZoom] = useState(1)
  const [sonido, setSonido] = useState(true)
  const [verMiniaturas, setVerMiniaturas] = useState(false)
  const [pantallaCompleta, setPantallaCompleta] = useState(false)
  const [tamano, setTamano] = useState({ w: 0, h: 0 })

  // Cargar el documento
  useEffect(() => {
    let vivo = true
    const urls = urlsRef.current
    const enCurso = pendientes.current
    cargarPdfjs()
      .then((pdfjs) => pdfjs.getDocument({ url: pdfUrl }).promise)
      .then(async (doc) => {
        if (!vivo) { void doc.destroy(); return }
        docRef.current = doc
        const p1 = await doc.getPage(1)
        const v = p1.getViewport({ scale: 1 })
        if (!vivo) return
        setProporcion(v.width / v.height)
        setTotal(doc.numPages)
        setPagina(1)
      })
      .catch(() => { if (vivo) setError("No se pudo preparar el libro. Verifica que esté instalada la librería pdfjs-dist.") })
    return () => {
      vivo = false
      void docRef.current?.destroy()
      docRef.current = null
      urls.forEach((u) => URL.revokeObjectURL(u))
      urls.length = 0
      enCurso.clear()
      setImagenes({})
      setMiniaturas({})
      setTotal(0)
    }
  }, [pdfUrl])

  // Medir el espacio disponible
  useEffect(() => {
    const el = escenario.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setTamano({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Pantalla completa
  useEffect(() => {
    const f = () => setPantallaCompleta(document.fullscreenElement === raiz.current)
    document.addEventListener("fullscreenchange", f)
    return () => document.removeEventListener("fullscreenchange", f)
  }, [])

  const doble = tamano.w >= 720
  const encolar = useCallback((n: number, mini: boolean) => {
    const clave = `${mini ? "m" : "p"}${n}`
    if (pendientes.current.has(clave)) return
    pendientes.current.add(clave)
    cola.current = cola.current.then(async () => {
      const doc = docRef.current
      if (!doc || n < 1 || n > doc.numPages) return
      try {
        const url = await dibujarPagina(doc, n, mini ? ALTO_MINIATURA : ALTO_PAGINA)
        if (docRef.current !== doc) { URL.revokeObjectURL(url); return }
        urlsRef.current.push(url)
        if (mini) setMiniaturas((m) => ({ ...m, [n]: url }))
        else setImagenes((m) => ({ ...m, [n]: url }))
      } catch {
        pendientes.current.delete(clave)
      }
    })
  }, [])

  // ---- Navegación
  const pliego = useCallback((p: number) => (doble ? (p <= 1 ? 0 : Math.floor(p / 2)) : p - 1), [doble])
  const paginasDe = useCallback((p: number): [Pagina, Pagina] => {
    if (!doble) return [null, p]
    const s = pliego(p)
    if (s === 0) return [null, 1]
    return [2 * s, 2 * s + 1 <= total ? 2 * s + 1 : null]
  }, [doble, pliego, total])
  const inicioPliego = useCallback((s: number) => (doble ? (s <= 0 ? 1 : 2 * s) : s + 1), [doble])
  const totalPliegos = doble ? (total <= 1 ? 1 : 1 + Math.ceil((total - 1) / 2)) : total

  const visibles = paginasDe(pagina)
  const actual = pliego(pagina)

  // Dibujar lo visible y lo cercano
  useEffect(() => {
    if (!total) return
    const s = pliego(pagina)
    const quiero: number[] = []
    for (const d of [0, 1, -1, 2]) {
      const sp = s + d
      if (sp < 0 || sp >= totalPliegos) continue
      paginasDe(inicioPliego(sp)).forEach((x) => x && quiero.push(x))
    }
    quiero.forEach((n) => encolar(n, false))
  }, [pagina, total, totalPliegos, pliego, paginasDe, inicioPliego, encolar])

  useEffect(() => {
    if (!verMiniaturas || !total) return
    for (let n = 1; n <= total; n++) encolar(n, true)
  }, [verMiniaturas, total, encolar])

  const irA = useCallback((destino: number) => {
    if (!total || anim) return
    const p = Math.min(Math.max(1, destino), total)
    const sDesde = pliego(pagina)
    const sHasta = pliego(p)
    if (sDesde === sHasta) { setPagina(p); return }
    if (sonido) sonarHoja()
    const dir = sHasta > sDesde ? "sig" : "ant"
    const [ini, fin] = angulos(dir, doble)
    setAnim({ dir, desde: paginasDe(pagina), hasta: paginasDe(p), destino: p, ini, fin, ms: DURACION, cancelar: false })
  }, [total, anim, pliego, pagina, sonido, paginasDe, doble])

  const siguiente = useCallback(() => irA(inicioPliego(actual + 1)), [irA, inicioPliego, actual])
  const anterior = useCallback(() => irA(inicioPliego(actual - 1)), [irA, inicioPliego, actual])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return
      if (e.key === "ArrowRight") siguiente()
      else if (e.key === "ArrowLeft") anterior()
    }
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [siguiente, anterior])

  const terminarAnim = (e: React.AnimationEvent) => {
    if (e.target !== e.currentTarget || !anim) return
    if (!anim.cancelar) setPagina(anim.destino)
    setAnim(null)
  }

  // ---- Tamaños
  const margen = 56
  const altoDisp = Math.max(200, tamano.h - 32)
  const anchoDisp = Math.max(200, tamano.w - margen * 2)
  const altoBase = Math.min(altoDisp, (anchoDisp / (doble ? 2 : 1)) / proporcion)
  const altoPag = Math.floor(altoBase * zoom)
  const anchoPag = Math.floor(altoPag * proporcion)
  const anchoLibro = anchoPag * (doble ? 2 : 1)

  const etiqueta = total ? `${visibles.filter((x): x is number => !!x).join("-")}/${total}` : ""

  const pantalla = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void raiz.current?.requestFullscreen?.()
  }

  // ---- Piezas visuales
  const cara = (n: Pagina, lado: "izq" | "der", estilo?: React.CSSProperties) => (
    <div key={`${lado}-${n}`} className="absolute inset-0 overflow-hidden bg-white" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", ...estilo }}>
      {n ? (
        imagenes[n]
          ? <img src={imagenes[n]} alt={`Página ${n}`} draggable={false} className="h-full w-full select-none object-contain" />
          : <div className="grid h-full w-full place-items-center text-zinc-300"><LoaderCircleIcon className="h-6 w-6 animate-spin" /></div>
      ) : null}
      {n && (
        <div className="pointer-events-none absolute inset-y-0 w-10" style={{
          [lado === "izq" ? "right" : "left"]: 0,
          background: `linear-gradient(to ${lado === "izq" ? "left" : "right"}, rgba(0,0,0,.18), rgba(0,0,0,0))`,
        } as React.CSSProperties} />
      )}
    </div>
  )

  const estatica = (n: Pagina, lado: "izq" | "der", onClick?: () => void) => {
    if (!n) return null
    return (
      <button key={`est-${lado}-${n}`} type="button" onClick={() => { if (!suprimirClick.current) onClick?.() }} aria-label={lado === "der" ? "Página siguiente" : "Página anterior"}
        className="group absolute top-0 cursor-pointer shadow-[0_10px_30px_rgba(0,0,0,.45)] focus:outline-none"
        style={{ width: anchoPag, height: altoPag, left: lado === "izq" || !doble ? 0 : anchoPag }}>
        {cara(n, doble ? lado : "der")}
        {/* esquina que invita a pasar la hoja */}
        <span className="pointer-events-none absolute bottom-0 h-0 w-0 transition-all duration-200 group-hover:h-10 group-hover:w-10"
          style={{
            [lado === "der" ? "right" : "left"]: 0,
            background: `linear-gradient(${lado === "der" ? "315deg" : "45deg"}, transparent 50%, rgba(0,0,0,.12) 50%, #f4f4f4 62%, #fff 100%)`,
          } as React.CSSProperties} />
      </button>
    )
  }

  // ---- Arrastrar la hoja con el mouse o el dedo
  const alPresionar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (anim || !total || e.button !== 0) return
    const r = e.currentTarget.getBoundingClientRect()
    const dir: "sig" | "ant" = e.clientX - r.left >= r.width / 2 ? "sig" : "ant"
    const sp = dir === "sig" ? actual + 1 : actual - 1
    if (sp < 0 || sp >= totalPliegos) return
    const destino = inicioPliego(sp)
    gesto.current = { x0: e.clientX, t0: performance.now(), dir, activo: false, p: 0, mov: { dir, desde: paginasDe(pagina), hasta: paginasDe(destino), destino } }
    const recorrido = Math.max(120, anchoPag * (doble ? 1.5 : 1.1))
    const mover = (ev: PointerEvent) => {
      const g = gesto.current
      if (!g) return
      const dx = ev.clientX - g.x0
      const avance = g.dir === "sig" ? -dx : dx
      if (!g.activo) {
        if (avance < 8) return
        g.activo = true
      }
      g.p = Math.min(1, Math.max(0, avance / recorrido))
      setArrastre({ ...g.mov, p: g.p })
    }
    const soltar = () => {
      window.removeEventListener("pointermove", mover)
      window.removeEventListener("pointerup", soltar)
      window.removeEventListener("pointercancel", soltar)
      const g = gesto.current
      gesto.current = null
      if (!g?.activo) return
      suprimirClick.current = true
      window.setTimeout(() => { suprimirClick.current = false }, 80)
      const rapido = g.p > 0.08 && performance.now() - g.t0 < 260
      const completar = g.p > 0.33 || rapido
      const [a0, a1] = angulos(g.dir, doble)
      const actualAng = a0 + (a1 - a0) * g.p
      const resto = completar ? 1 - g.p : g.p
      if (completar && sonido) sonarHoja()
      setArrastre(null)
      setAnim({ ...g.mov, ini: actualAng, fin: completar ? a1 : a0, ms: Math.max(160, DURACION * resto), cancelar: !completar })
    }
    window.addEventListener("pointermove", mover)
    window.addEventListener("pointerup", soltar)
    window.addEventListener("pointercancel", soltar)
  }

  let izq: Pagina, der: Pagina
  let hoja: React.ReactNode = null
  const mov: Movimiento | null = anim ?? arrastre
  if (mov) {
    const [a0, a1] = angulos(mov.dir, doble)
    const movimiento: React.CSSProperties = anim
      ? ({ "--fb-ini": `${anim.ini}deg`, "--fb-fin": `${anim.fin}deg`, animation: `fb-mueve ${anim.ms}ms cubic-bezier(.42,.02,.3,1) forwards` } as React.CSSProperties)
      : { transform: `rotateY(${a0 + (a1 - a0) * (arrastre?.p ?? 0)}deg)` }
    const progreso = anim ? null : (arrastre?.p ?? 0)
    const sombra = (direccion: "right" | "left"): React.CSSProperties => ({
      background: `linear-gradient(to ${direccion}, rgba(0,0,0,.35), transparent 70%)`,
      ...(progreso === null
        ? { animation: `fb-sombra ${anim!.ms}ms ease-in-out forwards`, animationName: anim!.ini === 0 || anim!.ini === -180 ? "fb-sombra" : "fb-sombra-sale" }
        : { opacity: Math.sin(Math.PI * progreso) * 0.9 }),
    })
    const base: React.CSSProperties = { top: 0, height: altoPag, width: anchoPag, transformStyle: "preserve-3d", ...movimiento }
    if (doble && mov.dir === "sig") {
      izq = mov.desde[0]; der = mov.hasta[1]
      hoja = (
        <div className="absolute" onAnimationEnd={terminarAnim} style={{ ...base, left: anchoPag, transformOrigin: "left center" }}>
          {cara(mov.desde[1], "der")}
          {cara(mov.hasta[0], "izq", { transform: "rotateY(180deg)" })}
          <div className="pointer-events-none absolute inset-0" style={sombra("right")} />
        </div>
      )
    } else if (doble) {
      izq = mov.hasta[0]; der = mov.desde[1]
      hoja = (
        <div className="absolute" onAnimationEnd={terminarAnim} style={{ ...base, left: 0, transformOrigin: "right center" }}>
          {cara(mov.desde[0], "izq")}
          {cara(mov.hasta[1], "der", { transform: "rotateY(180deg)" })}
          <div className="pointer-events-none absolute inset-0" style={sombra("left")} />
        </div>
      )
    } else {
      // Una sola página por vista (pantallas angostas)
      const sig = mov.dir === "sig"
      izq = null; der = sig ? mov.hasta[1] : mov.desde[1]
      hoja = (
        <div className="absolute" onAnimationEnd={terminarAnim} style={{ ...base, left: 0, transformOrigin: "left center" }}>
          {cara(sig ? mov.desde[1] : mov.hasta[1], "der")}
        </div>
      )
    }
  } else {
    [izq, der] = visibles
  }

  const portada = doble && !mov && visibles[0] === null
  const contraportada = doble && !mov && visibles[1] === null

  return (
    <div ref={raiz} className={cn("relative flex flex-col overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_center,#4a4a4a_0%,#2b2b2b_70%,#232323_100%)] text-white", pantallaCompleta ? "h-screen rounded-none" : "h-[680px]", className)}>
      <style>{`
        @keyframes fb-mueve { from { transform: rotateY(var(--fb-ini)) } to { transform: rotateY(var(--fb-fin)) } }
        @keyframes fb-sombra-sale { from { opacity: .5 } to { opacity: 0 } }
        @keyframes fb-sombra { 0% { opacity: 0 } 50% { opacity: .9 } 100% { opacity: 0 } }
      `}</style>

      {titulo && (
        <div className="flex items-center justify-between gap-3 px-5 pt-3 text-sm">
          <p className="truncate font-semibold text-white/85">{titulo}</p>
        </div>
      )}

      {/* Libro */}
      <div ref={escenario} className={cn("relative flex-1", zoom > 1 ? "overflow-auto" : "overflow-hidden")}>
        {error ? (
          <div className="grid h-full place-items-center p-6 text-center text-sm text-white/80">{error}</div>
        ) : !total ? (
          <div className="grid h-full place-items-center">
            <div className="flex items-center gap-2 text-sm text-white/70"><LoaderCircleIcon className="h-5 w-5 animate-spin" />Preparando el libro…</div>
          </div>
        ) : (
          <div className="flex min-h-full min-w-full items-center justify-center p-4" style={{ width: zoom > 1 ? anchoLibro + margen * 2 : undefined }}>
            <div className="relative touch-pan-y select-none transition-transform duration-500" onPointerDown={alPresionar}
              style={{
                width: anchoLibro,
                height: altoPag,
                perspective: 2600,
                // Portada y contraportada se centran como un libro cerrado
                transform: portada ? `translateX(-${anchoPag / 2}px)` : contraportada ? `translateX(${anchoPag / 2}px)` : undefined,
              }}>
              {estatica(izq, "izq", anterior)}
              {estatica(der, "der", doble ? siguiente : undefined)}
              {doble && izq && der && (
                <div className="pointer-events-none absolute top-0 h-full w-16 -translate-x-1/2"
                  style={{ left: anchoPag, background: "linear-gradient(to right, transparent, rgba(0,0,0,.22) 46%, rgba(0,0,0,.32) 50%, rgba(0,0,0,.22) 54%, transparent)" }} />
              )}
              {hoja}
            </div>
          </div>
        )}

        {total > 0 && (
          <>
            <button type="button" aria-label="Página anterior" disabled={actual <= 0 || !!anim} onClick={anterior}
              className="absolute left-2 top-1/2 grid h-14 w-10 -translate-y-1/2 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-20">
              <ChevronLeftIcon className="h-9 w-9" />
            </button>
            <button type="button" aria-label="Página siguiente" disabled={actual >= totalPliegos - 1 || !!anim} onClick={siguiente}
              className="absolute right-2 top-1/2 grid h-14 w-10 -translate-y-1/2 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-20">
              <ChevronRightIcon className="h-9 w-9" />
            </button>
          </>
        )}

        {/* Miniaturas */}
        {verMiniaturas && total > 0 && (
          <div className="absolute inset-0 z-20 overflow-y-auto bg-black/80 p-5 backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold">Páginas</p>
              <button type="button" aria-label="Cerrar miniaturas" className="rounded-md p-1 hover:bg-white/10" onClick={() => setVerMiniaturas(false)}><XIcon className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-4">
              {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
                const activa = visibles.includes(n)
                return (
                  <button key={n} type="button" onClick={() => { setVerMiniaturas(false); irA(n) }}
                    className={cn("group grid gap-1.5 text-xs", activa ? "text-white" : "text-white/70 hover:text-white")}>
                    <span className={cn("block overflow-hidden rounded bg-white ring-2 transition", activa ? "ring-brand-red" : "ring-transparent group-hover:ring-white/60")} style={{ aspectRatio: proporcion }}>
                      {miniaturas[n] ? <img src={miniaturas[n]} alt={`Página ${n}`} className="h-full w-full object-contain" /> : <span className="grid h-full place-items-center text-zinc-300"><LoaderCircleIcon className="h-4 w-4 animate-spin" /></span>}
                    </span>
                    {n}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Barra inferior */}
      <div className="flex items-center gap-3 border-t border-white/10 bg-black/25 px-4 py-2.5 text-sm">
        <button type="button" aria-label="Acercar" title="Acercar" disabled={zoom >= 2.5} onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))} className="rounded-md p-1.5 hover:bg-white/10 disabled:opacity-30"><ZoomInIcon className="h-[18px] w-[18px]" /></button>
        <button type="button" aria-label="Alejar" title="Alejar" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))} className="rounded-md p-1.5 hover:bg-white/10 disabled:opacity-30"><ZoomOutIcon className="h-[18px] w-[18px]" /></button>
        <button type="button" aria-label="Miniaturas" title="Miniaturas" disabled={!total} onClick={() => setVerMiniaturas((v) => !v)} className={cn("rounded-md p-1.5 hover:bg-white/10 disabled:opacity-30", verMiniaturas && "bg-white/15")}><LayoutGridIcon className="h-[18px] w-[18px]" /></button>
        <span className="min-w-[64px] tabular-nums text-white/85">{etiqueta}</span>

        <button type="button" aria-label="Primera página" disabled={actual <= 0 || !!anim} onClick={() => irA(1)} className="rounded-md p-1 hover:bg-white/10 disabled:opacity-30"><ChevronsLeftIcon className="h-4 w-4" /></button>
        <input type="range" min={1} max={Math.max(1, total)} value={pagina} disabled={!total || !!anim} aria-label="Ir a la página"
          onChange={(e) => irA(Number(e.target.value))}
          className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/25 accent-white" />
        <button type="button" aria-label="Última página" disabled={actual >= totalPliegos - 1 || !!anim} onClick={() => irA(total)} className="rounded-md p-1 hover:bg-white/10 disabled:opacity-30"><ChevronsRightIcon className="h-4 w-4" /></button>

        <button type="button" aria-label={sonido ? "Silenciar" : "Activar sonido"} title={sonido ? "Silenciar" : "Activar sonido"} onClick={() => setSonido((s) => !s)} className="rounded-md p-1.5 hover:bg-white/10">
          {sonido ? <Volume2Icon className="h-[18px] w-[18px]" /> : <VolumeXIcon className="h-[18px] w-[18px]" />}
        </button>
        {onDescargar && (
          <button type="button" aria-label="Descargar PDF" title="Descargar PDF" onClick={onDescargar} className="rounded-md p-1.5 hover:bg-white/10"><DownloadIcon className="h-[18px] w-[18px]" /></button>
        )}
        <button type="button" aria-label={pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"} title="Pantalla completa" onClick={pantalla} className="rounded-md p-1.5 hover:bg-white/10">
          {pantallaCompleta ? <MinimizeIcon className="h-[18px] w-[18px]" /> : <MaximizeIcon className="h-[18px] w-[18px]" />}
        </button>
      </div>
    </div>
  )
}
