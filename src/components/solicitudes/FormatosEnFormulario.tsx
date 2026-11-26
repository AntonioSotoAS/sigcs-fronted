import { useState } from "react"
import { FileTextIcon, LayersIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FormatoDinamico, DocumentoImprimible } from "@/formatos/FormatoDinamico"
import type { ContextoFormato, ErroresFormato } from "@/formatos/tipos"
import type { FormatoAsociado } from "@/modules/formato/api/formatoApi"

/** Lista de formatos a llenar dentro de un formulario (ej. nueva solicitud). */
export function FormatosEnFormulario({ formatos, valores, errores, contexto, onChange, titulo = "Formatos del procedimiento" }: {
  formatos: FormatoAsociado[]
  valores: Record<number, unknown>
  errores: Record<number, ErroresFormato | undefined>
  contexto: ContextoFormato
  onChange: (asociacionId: number, valor: unknown) => void
  titulo?: string
}) {
  const [vistaPrevia, setVistaPrevia] = useState<FormatoAsociado | null>(null)
  if (formatos.length === 0) return null

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <LayersIcon className="h-4 w-4 text-brand-red" />
        <h2 className="text-[1.02rem] font-bold text-brand-ink">{titulo}</h2>
      </div>
      {formatos.map((f) => (
        <section key={f.id} className="grid gap-4 rounded-[14px] border border-border bg-[#F7F8FB] p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold text-brand-ink">{f.anexo ? `${f.anexo} · ` : ""}{f.nombre}{f.obligatorio ? <span className="text-brand-red"> *</span> : <span className="ml-1.5 text-xs font-normal text-brand-slate">(opcional: llénalo solo si aplica)</span>}</p>
              <p className="font-mono text-xs text-brand-slate">{f.codigo} rev. {f.revision}</p>
            </div>
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setVistaPrevia(f)}>
              <FileTextIcon className="h-3.5 w-3.5" />Ver documento
            </Button>
          </div>
          {errores[f.id] && <p className="rounded-[10px] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">Revisa los campos marcados en este formato.</p>}
          <FormatoDinamico codigo={f.codigo} revision={f.revision} modo="formulario" valor={valores[f.id]} errores={errores[f.id]}
            contexto={contexto} onChange={(v) => onChange(f.id, v)} />
        </section>
      ))}

      <Dialog open={vistaPrevia !== null} onOpenChange={(o) => { if (!o) setVistaPrevia(null) }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[900px]">
          <DialogHeader><DialogTitle>{vistaPrevia?.anexo} · {vistaPrevia?.nombre}</DialogTitle></DialogHeader>
          {vistaPrevia && (
            <DocumentoImprimible codigo={vistaPrevia.codigo} revision={vistaPrevia.revision} valor={valores[vistaPrevia.id]} contexto={contexto} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
