import { useEffect } from "react"
import { BookOpenIcon, DownloadIcon, ShieldCheckIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { FlipbookPdf } from "@/components/procedimientos/FlipbookPdf"
import { cn } from "@/lib/utils"

/**
 * Visor de la documentación de la Sala: solo en modo libro (flipbook).
 * Para los demás perfiles no hay descarga ni impresión: bloquea clic derecho, arrastre, Ctrl+S y Ctrl+P.
 * `permitirDescarga` (superadmin / coordinador del SGC) muestra el botón Descargar.
 */
export function VisorDocumentoProtegido({ url, titulo, permitirDescarga = false }: { url: string; titulo: string; permitirDescarga?: boolean }) {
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
        <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-red"><BookOpenIcon className="size-3.5" />Vista de libro</span>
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
        className="min-h-[70vh] flex-1 overflow-hidden rounded-[12px] border bg-zinc-900 select-none">
        <FlipbookPdf key={url} pdfUrl={url} titulo={titulo} className="h-full min-h-[70vh]" />
      </div>
    </div>
  )
}
