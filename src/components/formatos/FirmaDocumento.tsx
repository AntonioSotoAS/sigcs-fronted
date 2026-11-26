import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import {
  CheckCircle2Icon,
  CircleDashedIcon,
  DownloadIcon,
  EyeIcon,
  FileSignatureIcon,
  LoaderCircleIcon,
  PlugZapIcon,
  ShieldCheckIcon,
  XIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import {
  useCancelarSesionFirmaMutation,
  useIniciarFirmaMutation,
  useLazyEstadoSesionFirmaQuery,
  type RegistroFormato,
} from "@/modules/formato/api/formatoApi"
import { cancelarEnPuente, estadoEnPuente, pedirFirmaAlPuente, saludPuente } from "@/modules/firma/puente"
import { generarHojaHtml } from "@/formatos/snapshot"
import type { FirmaRequerida, RolFirma } from "@/formatos/tipos"
import { getApiBaseUrl } from "@/store/api/baseApi"
import { mensajeError } from "@/lib/notify"

type Fase = "inactivo" | "preparando" | "firmando" | "error"

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })

/**
 * Firmas digitales de un formato. Abre Firma PJ en la PC del usuario mediante
 * el puente local y recibe el PDF firmado automáticamente.
 */
export function FirmaDocumento({ registro, firmasMeta, puedeFirmar, obtenerHoja, onCambio }: {
  registro: RegistroFormato
  /** Firmas definidas en el componente del formato (meta.firmas) */
  firmasMeta: FirmaRequerida[]
  puedeFirmar: (rol: RolFirma) => boolean
  /** Devuelve la hoja A4 renderizada (para generar el PDF de la primera firma) */
  obtenerHoja: () => HTMLElement | null
  onCambio: () => void
}) {
  const { descargar } = useArchivoAutorizado()
  const [iniciarFirma] = useIniciarFirmaMutation()
  const [consultarSesion] = useLazyEstadoSesionFirmaQuery()
  const [cancelarSesion] = useCancelarSesionFirmaMutation()

  const [fase, setFase] = useState<Fase>("inactivo")
  const [mensaje, setMensaje] = useState("")
  const [sesionId, setSesionId] = useState<string | null>(null)
  const vivo = useRef(true)
  // Se marca activo al montar (React StrictMode monta, desmonta y vuelve a montar en desarrollo).
  useEffect(() => {
    vivo.current = true
    return () => { vivo.current = false }
  }, [])
  // Referencia estable: el seguimiento no se reinicia cuando el padre se vuelve a renderizar.
  const onCambioRef = useRef(onCambio)
  useEffect(() => { onCambioRef.current = onCambio }, [onCambio])

  const requeridas = registro.firmasRequeridas?.length ? registro.firmasRequeridas : firmasMeta
  const hechas = registro.firmas ?? []
  const siguiente = requeridas[hechas.length]
  const nombrePdf = `${registro.codigo}-firmado.pdf`

  // Seguimiento: el backend dice cuándo terminó; el puente da el mensaje de avance.
  useEffect(() => {
    if (!sesionId) return
    const id = sesionId
    const t = window.setInterval(async () => {
      const [enPuente, enBackend] = await Promise.all([
        estadoEnPuente(id),
        consultarSesion(id).unwrap().catch(() => null),
      ])
      if (!vivo.current) return
      if (enPuente?.mensaje) setMensaje(enPuente.mensaje)

      if (enBackend?.estado === "COMPLETADA") {
        window.clearInterval(t)
        setSesionId(null)
        setFase("inactivo")
        setMensaje("")
        toast.success("Documento firmado y guardado.")
        onCambioRef.current()
        return
      }
      const errorBackend = enBackend && ["ERROR", "EXPIRADA", "CANCELADA"].includes(enBackend.estado)
      const errorPuente = enPuente && ["ERROR", "CANCELADA"].includes(enPuente.estado)
      if (errorBackend || errorPuente) {
        window.clearInterval(t)
        setSesionId(null)
        setFase("error")
        setMensaje(
          enBackend?.error ||
            (enBackend?.estado === "EXPIRADA" ? "La sesión de firma expiró." : "") ||
            enPuente?.mensaje ||
            "No se completó la firma.",
        )
        if (!errorBackend) void cancelarSesion(id)
      }
    }, 1500)
    return () => window.clearInterval(t)
  }, [sesionId, consultarSesion, cancelarSesion])

  const firmar = async () => {
    if (!siguiente) return
    setFase("preparando")
    setMensaje("Verificando el puente de firma en esta PC…")
    try {
      const salud = await saludPuente()
      if (!salud) {
        throw new Error("El puente de firma no está abierto en esta PC. Ejecuta INICIAR_PUENTE.bat (carpeta sigcs-firma-bridge) y vuelve a intentar.")
      }
      if (!salud.firmador) throw new Error("El puente no encuentra Firma PJ. Revisa la ruta «firmador» en su config.json.")

      const datos = new FormData()
      datos.append("rol", siguiente.rol)
      datos.append("firmasRequeridas", JSON.stringify(requeridas))
      if (!registro.tienePdf) {
        if (!salud.navegadorPdf) throw new Error("El puente no encontró Microsoft Edge para generar el PDF.")
        const hoja = obtenerHoja()
        if (!hoja) throw new Error("No se encontró la hoja del documento en pantalla.")
        setMensaje("Preparando la hoja del documento…")
        const html = await generarHojaHtml(hoja)
        datos.append("snapshot", new Blob([html], { type: "text/html" }), "hoja.html")
      }

      setMensaje("Creando la sesión de firma…")
      const sesion = await iniciarFirma({ registroId: registro.id, data: datos }).unwrap()
      const base = getApiBaseUrl()
      const token = encodeURIComponent(sesion.token)
      await pedirFirmaAlPuente({
        sesionId: sesion.sesionId,
        documentoUrl: `${base}${sesion.documentoPath}?token=${token}`,
        subidaUrl: `${base}${sesion.subidaPath}?token=${token}`,
        tipoDocumento: sesion.tipoDocumento,
        nombreArchivo: sesion.nombreArchivo,
      })
      setFase("firmando")
      setMensaje("Abriendo Firma PJ…")
      setSesionId(sesion.sesionId)
    } catch (error) {
      setFase("error")
      setMensaje(mensajeError(error, "No se pudo iniciar la firma."))
    }
  }

  const cancelar = async () => {
    if (sesionId) {
      await cancelarEnPuente(sesionId)
      await cancelarSesion(sesionId).unwrap().catch(() => undefined)
    }
    setSesionId(null)
    setFase("inactivo")
    setMensaje("")
  }

  if (requeridas.length === 0) return null

  return (
    <section className="grid gap-3 rounded-[14px] border border-border bg-white p-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-bold text-brand-ink">
          <ShieldCheckIcon className="h-4 w-4 text-brand-red" />
          Firmas digitales ({hechas.length} de {requeridas.length})
        </p>
        {registro.tienePdf && (
          <div className="flex gap-1.5">
            <Button type="button" size="sm" variant="outline" className="gap-1"
              onClick={() => void descargar(`/formatos-digitales/registros/${registro.id}/pdf`, nombrePdf, true)}>
              <EyeIcon className="h-3.5 w-3.5" />Ver PDF firmado
            </Button>
            <Button type="button" size="sm" variant="ghost" className="gap-1"
              onClick={() => void descargar(`/formatos-digitales/registros/${registro.id}/pdf`, nombrePdf)}>
              <DownloadIcon className="h-3.5 w-3.5" />Descargar
            </Button>
          </div>
        )}
      </div>

      <ol className="grid gap-1.5">
        {requeridas.map((r, i) => {
          const f = hechas[i]
          return (
            <li key={`${r.rol}-${i}`} className="flex flex-wrap items-center gap-2 rounded-[10px] bg-[#F7F8FB] px-3 py-2 text-sm">
              {f ? <CheckCircle2Icon className="h-4 w-4 shrink-0 text-[#0E9F6E]" /> : <CircleDashedIcon className="h-4 w-4 shrink-0 text-brand-slate" />}
              <span className="font-semibold text-brand-ink">{r.etiqueta}</span>
              {f ? (
                <span className="text-xs text-brand-slate">
                  {f.firmante ?? f.usuarioNombre} · {fechaHora(f.fecha)}
                </span>
              ) : (
                <span className="text-xs text-brand-slate">{i === hechas.length ? "Pendiente" : "En espera"}</span>
              )}
            </li>
          )
        })}
      </ol>

      {registro.estado === "BORRADOR" && (
        <p className="text-sm text-brand-slate">Envía el formato para poder firmarlo.</p>
      )}

      {siguiente && registro.estado !== "BORRADOR" && (
        fase === "preparando" || fase === "firmando" ? (
          <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[rgb(167_17_0/0.2)] bg-[#FDF3F1] px-3 py-2.5 text-sm text-brand-ink">
            <LoaderCircleIcon className="h-4 w-4 shrink-0 animate-spin text-brand-red" />
            <span className="flex-1">{mensaje}</span>
            <Button type="button" size="sm" variant="ghost" className="gap-1" onClick={() => void cancelar()}>
              <XIcon className="h-3.5 w-3.5" />Cancelar
            </Button>
          </div>
        ) : puedeFirmar(siguiente.rol) ? (
          <div className="grid gap-2">
            {fase === "error" && (
              <p className="flex items-start gap-2 rounded-[10px] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">
                <PlugZapIcon className="mt-0.5 h-4 w-4 shrink-0" />{mensaje}
              </p>
            )}
            <Button type="button" className="w-fit gap-1.5" onClick={() => void firmar()}>
              <FileSignatureIcon className="h-4 w-4" />Firmar · {siguiente.etiqueta}
            </Button>
            <p className="text-xs text-brand-slate">Se abrirá Firma PJ en tu PC. Al guardar el documento firmado, vuelve solo al sistema.</p>
          </div>
        ) : (
          <p className="text-sm text-brand-slate">Pendiente la firma de: <strong>{siguiente.etiqueta}</strong>.</p>
        )
      )}

      {!siguiente && (
        <p className="flex items-center gap-2 text-sm font-semibold text-[#0B7A55]">
          <CheckCircle2Icon className="h-4 w-4" />Documento con todas sus firmas. El PDF firmado es el documento oficial.
        </p>
      )}
    </section>
  )
}
