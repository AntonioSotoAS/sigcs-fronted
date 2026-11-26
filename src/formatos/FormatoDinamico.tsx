import { LoaderCircleIcon, FileWarningIcon, PrinterIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFormatoDef } from "./registro"
import type { ContextoFormato, ErroresFormato } from "./tipos"

interface Props {
  codigo: string
  revision: string
  /** "formulario" = llenado en pantalla · "documento" = réplica A4 */
  modo: "formulario" | "documento"
  valor?: unknown
  onChange?: (valor: unknown) => void
  soloLectura?: boolean
  errores?: ErroresFormato
  contexto: ContextoFormato
}

/** Muestra cualquier formato digital a partir de su código y revisión. */
export function FormatoDinamico({ codigo, revision, modo, valor, onChange, soloLectura, errores, contexto }: Props) {
  const { def, cargando } = useFormatoDef(codigo, revision)

  if (cargando) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-brand-slate">
        <LoaderCircleIcon className="h-5 w-5 animate-spin text-brand-red" />
        Cargando formato {codigo}…
      </div>
    )
  }

  if (!def) {
    return (
      <div className="flex items-start gap-3 rounded-[12px] border border-[#FDE68A] bg-[#FEF3C7] p-4 text-sm text-[#92400E]">
        <FileWarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          El formato <strong className="font-mono">{codigo}</strong> rev. <strong>{revision}</strong> aún no está digitalizado.
          Crea el archivo <code className="font-mono text-xs">src/formatos/{codigo.slice(0, codigo.lastIndexOf("-"))}/{codigo.slice(codigo.lastIndexOf("-") + 1)}/rev{revision}.tsx</code>.
        </span>
      </div>
    )
  }

  const datos = valor ?? def.valoresIniciales(contexto)

  if (modo === "documento") {
    const Doc = def.Documento
    return <Doc valor={datos} contexto={contexto} />
  }

  const Form = def.Formulario
  return <Form valor={datos} onChange={onChange ?? (() => {})} soloLectura={soloLectura} errores={errores} contexto={contexto} />
}

/** Documento listo para imprimir o guardar como PDF (usa el diálogo de impresión). */
export function DocumentoImprimible({ codigo, revision, valor, contexto, mostrarBoton = true }: {
  codigo: string
  revision: string
  valor?: unknown
  contexto: ContextoFormato
  mostrarBoton?: boolean
}) {
  const imprimir = () => {
    document.body.classList.add("imprimiendo-formato")
    const limpiar = () => {
      document.body.classList.remove("imprimiendo-formato")
      window.removeEventListener("afterprint", limpiar)
    }
    window.addEventListener("afterprint", limpiar)
    window.print()
  }

  return (
    <div className="grid gap-3">
      {mostrarBoton && (
        <div className="flex justify-end print:hidden">
          <Button type="button" variant="outline" className="gap-1.5" onClick={imprimir}>
            <PrinterIcon className="h-4 w-4" />
            Imprimir o guardar PDF
          </Button>
        </div>
      )}
      <div className="zona-impresion overflow-x-auto rounded-[12px] bg-[#E9EBF0] p-4 print:bg-white print:p-0">
        <FormatoDinamico codigo={codigo} revision={revision} modo="documento" valor={valor} contexto={contexto} />
      </div>
    </div>
  )
}
