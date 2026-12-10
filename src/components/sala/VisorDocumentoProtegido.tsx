import { useEffect, useState } from "react"
import { BookOpenIcon, DownloadIcon, FileTextIcon, ShieldCheckIcon } from "lucide-react"
import { PaginasPdf } from "@/components/sala/PaginasPdf"
import { buttonVariants } from "@/components/ui/button"
import { FlipbookPdf } from "@/components/procedimientos/FlipbookPdf"
import { cn } from "@/lib/utils"

/**
 * Visor de la documentación de la Sala: modo libro (flipbook) o PDF (páginas como imágenes).
 * Para los demás perfiles no hay descarga ni impresión: bloquea clic derecho, arrastre, Ctrl+S y Ctrl+P.
 * `permitirDescarga` (superadmin / coordinador del SGC) muestra el botón Descargar.
 */
export function VisorDocumentoProtegido({ url, titulo, permitirDescarga = false }: { url: string; titulo: string; permitirDescarga?: boolean }) {
  const [modo, setModo] = useState<"libro" | "pdf">("pdf")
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
        <div className="inline-flex rounded-[10px] border bg-white p-0.5" role="tablist" aria-label="Modo de vista">
          {([["pdf", "PDF", FileTextIcon], ["libro", "Libro", BookOpenIcon]] as const).map(([v, t, Icono]) => (
            <button key={v} type="button" role="tab" aria-selected={modo === v} onClick={() => setModo(v)}
              className={cn("flex items-center gap-1.5 rounded-[8px] px-3 py-1 text-xs font-semibold transition-colors",
                modo === v ? "bg-brand-red text-white" : "text-muted-foreground hover:text-brand-ink")}>
              <Icono className="size-3.5" />{t}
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

      <div
        onContextMenu={(e) => { if (!permitirDescarga) e.preventDefault() }}
        onDragStart={(e) => { if (!permitirDescarga) e.preventDefault() }}
        onCopy={(e) => { if (!permitirDescarga) e.preventDefault() }}
        className="relative min-h-[70vh] flex-1 overflow-hidden rounded-[12px] border bg-zinc-900 select-none">
        {modo === "libro"
          ? <FlipbookPdf key={url} pdfUrl={url} titulo={titulo} className="h-full min-h-[70vh]" />
          : <div className="absolute inset-0"><PaginasPdf key={url} url={url} /></div>}
      </div>
    </div>
  )
}
