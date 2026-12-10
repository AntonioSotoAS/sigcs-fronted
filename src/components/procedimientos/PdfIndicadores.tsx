import { useState } from "react"
import toast from "react-hot-toast"
import { ChartColumnIcon, DownloadIcon, EyeIcon, LoaderCircleIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  useGetIndicadoresQuery,
  useGetPermisosHistoricoQuery,
  useRetirarHistoricoMutation,
  useSubirIndicadorMutation,
  type FormatoHistorico,
} from "@/modules/formato/api/formatoApi"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { mensajeError } from "@/lib/notify"

const MAX_MB = 50

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const tamano = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/**
 * PDF de indicadores del procedimiento (reportes de medición).
 * Se listan los de todas sus versiones; los suben quienes administran
 * procedimientos o el jefe del área dueña.
 */
export function PdfIndicadores({ procedimiento, puedeSubir: puedeSubirProp = false, soloLectura = false }: {
  procedimiento: { id: number; codigo: string }
  puedeSubir?: boolean
  soloLectura?: boolean
}) {
  const { data: indicadores = [], isLoading } = useGetIndicadoresQuery(procedimiento.id)
  const { data: permisos } = useGetPermisosHistoricoQuery(procedimiento.id, { skip: soloLectura })
  const [subir] = useSubirIndicadorMutation()
  const [retirar, { isLoading: retirando }] = useRetirarHistoricoMutation()
  const { descargar } = useArchivoAutorizado()
  const [subiendo, setSubiendo] = useState<{ hecho: number; total: number } | null>(null)
  const [revision, setRevision] = useState(0)
  const [porRetirar, setPorRetirar] = useState<FormatoHistorico | null>(null)

  const puedeSubir = !soloLectura && (puedeSubirProp || !!permisos?.puedeSubir)
  const puedeRetirar = !soloLectura && !!permisos?.puedeRetirar

  const cargar = async (archivos: File[]) => {
    if (!archivos.length || subiendo) return
    const validos = archivos.filter((a) => {
      if (!/\.pdf$/i.test(a.name)) { toast.error(`«${a.name}» no es un PDF.`); return false }
      if (a.size > MAX_MB * 1048576) { toast.error(`«${a.name}» supera los ${MAX_MB} MB.`); return false }
      return true
    })
    let ok = 0
    setSubiendo({ hecho: 0, total: validos.length })
    for (const [i, archivo] of validos.entries()) {
      const data = new FormData()
      data.append("file", archivo)
      try {
        await subir({ procedimientoId: procedimiento.id, data }).unwrap()
        ok++
      } catch (e) {
        toast.error(`${archivo.name}: ${mensajeError(e)}`)
      }
      setSubiendo({ hecho: i + 1, total: validos.length })
    }
    setSubiendo(null)
    setRevision((r) => r + 1)
    if (ok) toast.success(ok === 1 ? "PDF de indicadores subido." : `${ok} PDF de indicadores subidos.`)
  }

  const confirmarRetiro = async () => {
    if (!porRetirar) return
    try {
      await retirar(porRetirar.id).unwrap()
      toast.success("PDF de indicadores retirado.")
      setPorRetirar(null)
    } catch (e) {
      toast.error(mensajeError(e))
    }
  }

  return (
    <section className="space-y-3 border-t pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <ChartColumnIcon className="h-4 w-4 text-brand-red-dark" />
        PDF de indicadores ({indicadores.length})
      </h3>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : !indicadores.length ? (
        <p className="text-sm text-muted-foreground">Todavía no hay PDF de indicadores.</p>
      ) : (
        <ul className="space-y-2">
          {indicadores.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{h.titulo}</p>
                <p className="text-xs text-muted-foreground">
                  {fecha(h.fechaDocumento)} · {tamano(h.tamano)}
                  {h.subidoPor && <> · {h.subidoPor.nombres} {h.subidoPor.apellidoPaterno}</>}
                  {h.procedimiento?.version && <> · v{h.procedimiento.version}</>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo, true)}>
                  <EyeIcon className="h-3.5 w-3.5" /> Ver
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Descargar" onClick={() => void descargar(`/formatos-historicos/${h.id}/pdf`, h.nombreArchivo)}>
                  <DownloadIcon className="h-4 w-4" />
                </Button>
                {puedeRetirar && (
                  <Button type="button" variant="ghost" size="icon" aria-label="Retirar" onClick={() => setPorRetirar(h)}>
                    <Trash2Icon className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {puedeSubir && (
        <>
          <Input key={revision} type="file" multiple accept=".pdf" aria-label="Seleccionar PDF de indicadores" disabled={!!subiendo}
            onChange={(e) => void cargar(Array.from(e.target.files ?? []))} />
          {subiendo ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" /> Subiendo {subiendo.hecho}/{subiendo.total}…
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Se suben al elegirlos; puedes seleccionar varios. Máximo {MAX_MB} MB por PDF. La fecha se toma del final del nombre
              (… - DD-MM-AAAA.pdf); si no la trae, se usa la de hoy.
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        open={porRetirar !== null}
        onOpenChange={(o) => !o && setPorRetirar(null)}
        title="¿Retirar este PDF de indicadores?"
        description="Dejará de mostrarse en la lista. El archivo se conserva en el servidor por trazabilidad."
        confirmText="Retirar"
        onConfirm={confirmarRetiro}
        isDangerous
        isLoading={retirando}
      />
    </section>
  )
}
