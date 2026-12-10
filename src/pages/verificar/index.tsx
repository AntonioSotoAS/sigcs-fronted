import { useEffect, useRef, useState } from "react"
import { useParams } from "react-router-dom"
import { BadgeCheckIcon, FileUpIcon, LoaderCircleIcon, SearchIcon, ShieldAlertIcon, ShieldCheckIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getApiBaseUrl } from "@/store/api/baseApi"
import { fechaHora } from "@/lib/fecha-hora"
import { cn } from "@/lib/utils"

interface Resultado {
  valido: boolean
  motivo?: string
  codigo?: string
  coincidePdf?: boolean | null
  indicador?: string
  procedimiento?: string | null
  periodo?: { desde: string; hasta: string | null }
  visador?: string | null
  cargo?: string
  visadoAt?: string | null
  unidadGestion?: string | null
}

const fecha = (iso?: string | null) => {
  if (!iso) return ""
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}

/**
 * Página pública: cualquiera puede comprobar que un visado de indicador
 * fue emitido por el SIGCS, con el código del sello o subiendo el PDF.
 */
export function VerificarVisadoPage() {
  const params = useParams<{ codigo?: string }>()
  const [codigo, setCodigo] = useState(params.codigo ?? "")
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const archivoRef = useRef<HTMLInputElement>(null)

  const consultar = async (fn: () => Promise<Response>) => {
    setCargando(true)
    setError(null)
    setResultado(null)
    try {
      const r = await fn()
      const data = await r.json()
      if (!r.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message ?? "No se pudo verificar")
      setResultado(data as Resultado)
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo verificar")
    } finally {
      setCargando(false)
    }
  }
  const porCodigo = (c = codigo) => {
    const limpio = c.trim().toUpperCase()
    if (!limpio) return
    void consultar(() => fetch(`${getApiBaseUrl()}/indicadores/verificar/${encodeURIComponent(limpio)}`))
  }
  const porPdf = (f: File | undefined) => {
    if (!f) return
    const data = new FormData()
    data.append("file", f)
    void consultar(() => fetch(`${getApiBaseUrl()}/indicadores/verificar`, { method: "POST", body: data }))
  }

  // Si se llega con el código en la dirección (/verificar/IND-…), se consulta solo
  useEffect(() => {
    if (!params.codigo) return
    const t = window.setTimeout(() => porCodigo(params.codigo), 0)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.codigo])

  return (
    <div className="min-h-svh bg-[#f6f7f9] px-4 py-10">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-11" />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-brand-ink">Verificar visado</h1>
            <p className="text-sm text-muted-foreground">SIGCS · Sistema de Gestión de la Calidad · Corte Superior de Justicia del Santa</p>
          </div>
        </div>

        <div className="space-y-5 rounded-[16px] border bg-white p-5 shadow-sm">
          <div className="space-y-2">
            <p className="text-sm font-semibold">Con el código del sello</p>
            <p className="text-xs text-muted-foreground">Aparece en el sello verde y al pie de cada página, por ejemplo <span className="font-mono">IND-335-4A257A3F</span>.</p>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); porCodigo() }}>
              <Input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="IND-000-XXXXXXXX" className="h-10 font-mono uppercase" />
              <Button type="submit" className="h-10 gap-1.5" disabled={cargando || !codigo.trim()}><SearchIcon className="h-4 w-4" />Verificar</Button>
            </form>
          </div>

          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />o<span className="h-px flex-1 bg-border" /></div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Con el PDF (comprobación completa)</p>
            <p className="text-xs text-muted-foreground">Sube el PDF visado: el sistema confirma que es exactamente el archivo que emitió, sin ninguna modificación.</p>
            <input ref={archivoRef} type="file" accept=".pdf" className="hidden" onChange={(e) => { porPdf(e.target.files?.[0]); e.target.value = "" }} />
            <button type="button" disabled={cargando} onClick={() => archivoRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-5 text-sm text-muted-foreground hover:border-brand-red hover:text-brand-ink">
              <FileUpIcon className="h-5 w-5" /> Elegir el PDF visado
            </button>
          </div>
        </div>

        {cargando && <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Verificando…</p>}
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

        {resultado && (
          <div className={cn("rounded-[16px] border-2 p-5 shadow-sm", resultado.valido ? "border-green-600 bg-green-50" : "border-red-400 bg-red-50")}>
            {resultado.valido ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-green-800">
                  <ShieldCheckIcon className="size-9 shrink-0" />
                  <div>
                    <p className="text-lg font-extrabold">Visado auténtico</p>
                    <p className="text-sm">
                      {resultado.coincidePdf
                        ? "El PDF es exactamente el emitido por el SIGCS: no fue modificado."
                        : "El código corresponde a un indicador visado en el SIGCS. Para confirmar que el PDF no fue alterado, súbelo arriba."}
                    </p>
                  </div>
                </div>
                <dl className="grid gap-x-4 gap-y-1.5 rounded-lg bg-white/70 p-3 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="font-semibold text-green-900">Código</dt><dd className="font-mono">{resultado.codigo}</dd>
                  <dt className="font-semibold text-green-900">Indicador</dt><dd>{resultado.indicador}</dd>
                  {resultado.procedimiento && <><dt className="font-semibold text-green-900">Procedimiento</dt><dd>{resultado.procedimiento}</dd></>}
                  {resultado.periodo && <><dt className="font-semibold text-green-900">Periodo</dt><dd>{resultado.periodo.hasta ? `Del ${fecha(resultado.periodo.desde)} al ${fecha(resultado.periodo.hasta)}` : fecha(resultado.periodo.desde)}</dd></>}
                  <dt className="font-semibold text-green-900">Visado por</dt><dd className="flex items-center gap-1"><BadgeCheckIcon className="h-4 w-4 text-green-700" />{resultado.visador} · {resultado.cargo}</dd>
                  <dt className="font-semibold text-green-900">Fecha</dt><dd>{fechaHora(resultado.visadoAt)}</dd>
                  {resultado.unidadGestion && <><dt className="font-semibold text-green-900">Unidad</dt><dd>{resultado.unidadGestion}</dd></>}
                </dl>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-red-800">
                <ShieldAlertIcon className="size-9 shrink-0" />
                <div>
                  <p className="text-lg font-extrabold">No se pudo confirmar</p>
                  <p className="text-sm">{resultado.motivo}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
