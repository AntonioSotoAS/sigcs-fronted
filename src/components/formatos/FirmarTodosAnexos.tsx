import { useRef, useState } from "react"
import toast from "react-hot-toast"
import { CheckCircle2Icon, FileSignatureIcon, LoaderCircleIcon, PlugZapIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DocumentoImprimible } from "@/formatos/FormatoDinamico"
import { encontrarHoja, generarHojaHtml } from "@/formatos/snapshot"
import type { ContextoFormato, FirmaRequerida } from "@/formatos/tipos"
import {
  useCancelarSesionFirmaMutation,
  useIniciarFirmaMutation,
  useLazyEstadoSesionFirmaQuery,
  type RegistroFormato,
} from "@/modules/formato/api/formatoApi"
import { cancelarEnPuente, estadoEnPuente, pedirFirmaAlPuente, saludPuente } from "@/modules/firma/puente"
import { getApiBaseUrl } from "@/store/api/baseApi"
import { mensajeError } from "@/lib/notify"

export interface AnexoPorFirmar {
  registro: RegistroFormato
  titulo: string
  requeridas: FirmaRequerida[]
  siguiente: FirmaRequerida
}

const esperar = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

/**
 * Firma en un solo paso todos los anexos que le tocan al usuario: los envía uno tras otro
 * a Firma PJ (por el puente local) y espera que cada uno vuelva firmado antes del siguiente.
 */
export function FirmarTodosAnexos({ anexos, contexto, onCambio }: {
  anexos: AnexoPorFirmar[]
  contexto: ContextoFormato
  onCambio: () => void
}) {
  const [iniciarFirma] = useIniciarFirmaMutation()
  const [consultarSesion] = useLazyEstadoSesionFirmaQuery()
  const [cancelarSesion] = useCancelarSesionFirmaMutation()

  const [corriendo, setCorriendo] = useState(false)
  const [actual, setActual] = useState<AnexoPorFirmar | null>(null)
  const [avance, setAvance] = useState({ hecho: 0, total: 0 })
  const [mensaje, setMensaje] = useState("")
  const [error, setError] = useState<string | null>(null)
  const contenedor = useRef<HTMLDivElement>(null)
  const sesionActual = useRef<string | null>(null)
  const cancelado = useRef(false)

  if (anexos.length === 0 && !corriendo) return null

  /** Espera a que la hoja del anexo esté dibujada en el contenedor oculto. */
  const obtenerHoja = async () => {
    for (let i = 0; i < 50; i++) {
      const hoja = encontrarHoja(contenedor.current)
      if (hoja) { await esperar(150); return hoja }
      await esperar(100)
    }
    return null
  }

  const firmarUno = async (a: AnexoPorFirmar) => {
    const salud = await saludPuente()
    if (!salud) throw new Error("El puente de firma no está abierto en esta PC. Ejecuta INICIAR_PUENTE.bat (carpeta sigcs-firma-bridge) y vuelve a intentar.")
    if (!salud.firmador) throw new Error("El puente no encuentra Firma PJ. Revisa la ruta «firmador» en su config.json.")

    const datos = new FormData()
    datos.append("rol", a.siguiente.rol)
    datos.append("firmasRequeridas", JSON.stringify(a.requeridas))
    if (!a.registro.tienePdf) {
      if (!salud.navegadorPdf) throw new Error("El puente no encontró Microsoft Edge para generar el PDF.")
      setMensaje(`Preparando «${a.titulo}»…`)
      const hoja = await obtenerHoja()
      if (!hoja) throw new Error(`No se pudo preparar la hoja de «${a.titulo}».`)
      datos.append("snapshot", new Blob([await generarHojaHtml(hoja)], { type: "text/html" }), "hoja.html")
    }

    const sesion = await iniciarFirma({ registroId: a.registro.id, data: datos }).unwrap()
    sesionActual.current = sesion.sesionId
    const base = getApiBaseUrl()
    const token = encodeURIComponent(sesion.token)
    await pedirFirmaAlPuente({
      sesionId: sesion.sesionId,
      documentoUrl: `${base}${sesion.documentoPath}?token=${token}`,
      subidaUrl: `${base}${sesion.subidaPath}?token=${token}`,
      tipoDocumento: sesion.tipoDocumento,
      nombreArchivo: sesion.nombreArchivo,
    })
    setMensaje(`Firmando «${a.titulo}» en Firma PJ…`)

    // Espera hasta que el backend confirme el PDF firmado
    for (;;) {
      await esperar(1500)
      if (cancelado.current) throw new Error("Firma cancelada.")
      const [enPuente, enBackend] = await Promise.all([
        estadoEnPuente(sesion.sesionId),
        consultarSesion(sesion.sesionId).unwrap().catch(() => null),
      ])
      if (enPuente?.mensaje) setMensaje(`«${a.titulo}»: ${enPuente.mensaje}`)
      if (enBackend?.estado === "COMPLETADA") break
      if (enBackend && ["ERROR", "EXPIRADA", "CANCELADA"].includes(enBackend.estado))
        throw new Error(enBackend.error || (enBackend.estado === "EXPIRADA" ? "La sesión de firma expiró." : "No se completó la firma."))
      if (enPuente && ["ERROR", "CANCELADA"].includes(enPuente.estado)) {
        void cancelarSesion(sesion.sesionId)
        throw new Error(enPuente.mensaje || "No se completó la firma.")
      }
    }
    sesionActual.current = null
  }

  const firmarTodos = async () => {
    const lista = [...anexos]
    cancelado.current = false
    setError(null)
    setCorriendo(true)
    setAvance({ hecho: 0, total: lista.length })
    try {
      for (const [i, a] of lista.entries()) {
        setActual(a)
        await firmarUno(a)
        setAvance({ hecho: i + 1, total: lista.length })
        onCambio()
      }
      toast.success(lista.length === 1 ? "Anexo firmado." : `${lista.length} anexos firmados.`)
    } catch (e) {
      setError(mensajeError(e, "No se pudo completar la firma."))
      onCambio()
    } finally {
      setActual(null)
      setCorriendo(false)
      setMensaje("")
    }
  }

  const cancelar = async () => {
    cancelado.current = true
    const id = sesionActual.current
    if (id) {
      await cancelarEnPuente(id)
      await cancelarSesion(id).unwrap().catch(() => undefined)
      sesionActual.current = null
    }
  }

  return (
    <div className="grid gap-2 border-b border-[#EEF0F4] bg-[#FDF8F7] px-5 py-3">
      {corriendo ? (
        <div className="flex flex-wrap items-center gap-3 text-sm text-brand-ink">
          <LoaderCircleIcon className="h-4 w-4 shrink-0 animate-spin text-brand-red" />
          <span className="flex-1">{mensaje || "Firmando…"} <span className="text-brand-slate">({avance.hecho} de {avance.total})</span></span>
          <Button type="button" size="sm" variant="ghost" className="gap-1" onClick={() => void cancelar()}><XIcon className="h-3.5 w-3.5" />Cancelar</Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-brand-ink">Tienes {anexos.length} {anexos.length === 1 ? "anexo" : "anexos"} por firmar</p>
            <p className="text-xs text-brand-slate">Se firman todos de una vez con Firma PJ: {anexos.map((a) => a.titulo).join(" · ")}</p>
          </div>
          <Button type="button" className="gap-1.5" onClick={() => void firmarTodos()}>
            <FileSignatureIcon className="h-4 w-4" />{anexos.length === 1 ? "Firmar anexo" : "Firmar todos"}
          </Button>
        </div>
      )}
      {error && (
        <p className="flex items-start gap-2 rounded-[10px] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">
          <PlugZapIcon className="mt-0.5 h-4 w-4 shrink-0" />{error} Puedes volver a pulsar el botón: sigue con los que faltan.
        </p>
      )}
      {!corriendo && !error && avance.total > 0 && avance.hecho === avance.total && (
        <p className="flex items-center gap-2 text-sm font-semibold text-[#0B7A55]"><CheckCircle2Icon className="h-4 w-4" />Anexos firmados.</p>
      )}
      {/* Hoja oculta del anexo en curso (para generar su PDF la primera vez) */}
      {actual && !actual.registro.tienePdf && (
        <div ref={contenedor} aria-hidden className="pointer-events-none fixed top-0 -left-[10000px] w-[1200px] opacity-0">
          <DocumentoImprimible codigo={actual.registro.codigo} revision={actual.registro.revision} valor={actual.registro.datos} contexto={contexto} mostrarBoton={false} />
        </div>
      )}
    </div>
  )
}
