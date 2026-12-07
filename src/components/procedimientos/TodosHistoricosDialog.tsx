import { useEffect, useMemo, useRef, useState } from "react"
import { BookCopyIcon, LoaderCircleIcon, XIcon } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cargarPdfjs, dibujarPagina, type PdfDoc } from "@/components/procedimientos/FlipbookPdf"
import { useArchivoProtegidoMutation } from "@/modules/archivos/archivosApi"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import type { FormatoHistorico } from "@/modules/formato/api/formatoApi"

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const numeroAnexo = (t?: string | null) => Number(/(\d+)/.exec(t ?? "")?.[1] ?? 999)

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
  const grupos = useMemo(() => {
    const m = new Map<string, { anexo: string; codigo: string; nombre: string; items: FormatoHistorico[] }>()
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
