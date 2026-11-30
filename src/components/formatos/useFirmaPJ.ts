import { useCallback } from "react"
import { generarHojaHtml } from "@/formatos/snapshot"
import type { FirmaRequerida } from "@/formatos/tipos"
import {
  useCancelarSesionFirmaMutation,
  useIniciarFirmaMutation,
  useLazyEstadoSesionFirmaQuery,
  type RegistroFormato,
} from "@/modules/formato/api/formatoApi"
import { cancelarEnPuente, estadoEnPuente, pedirFirmaAlPuente, saludPuente } from "@/modules/firma/puente"
import { getApiBaseUrl } from "@/store/api/baseApi"

const esperar = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

export interface PedidoFirma {
  registro: RegistroFormato
  titulo: string
  requeridas: FirmaRequerida[]
  siguiente: FirmaRequerida
  /** Hoja A4 dibujada (solo si el registro aún no tiene PDF) */
  obtenerHoja: () => Promise<HTMLElement | null>
  onMensaje?: (m: string) => void
  /** Devuelve true si el usuario canceló */
  cancelado?: () => boolean
  /** Recibe el id de la sesión (para poder cancelarla) */
  onSesion?: (id: string | null) => void
}

/**
 * Firma un registro con Firma PJ por el puente local y espera hasta que el backend
 * confirme el PDF firmado. Lanza un Error si no se pudo completar.
 */
export function useFirmaPJ() {
  const [iniciarFirma] = useIniciarFirmaMutation()
  const [consultarSesion] = useLazyEstadoSesionFirmaQuery()
  const [cancelarSesion] = useCancelarSesionFirmaMutation()

  const firmar = useCallback(async (p: PedidoFirma) => {
    const msg = p.onMensaje ?? (() => {})
    const salud = await saludPuente()
    if (!salud) throw new Error("El puente de firma no está abierto en esta PC. Ejecuta INICIAR_PUENTE.bat (carpeta sigcs-firma-bridge) y vuelve a intentar.")
    if (!salud.firmador) throw new Error("El puente no encuentra Firma PJ. Revisa la ruta «firmador» en su config.json.")

    const datos = new FormData()
    datos.append("rol", p.siguiente.rol)
    datos.append("firmasRequeridas", JSON.stringify(p.requeridas))
    if (!p.registro.tienePdf) {
      if (!salud.navegadorPdf) throw new Error("El puente no encontró Microsoft Edge para generar el PDF.")
      msg(`Preparando «${p.titulo}»…`)
      const hoja = await p.obtenerHoja()
      if (!hoja) throw new Error(`No se pudo preparar la hoja de «${p.titulo}».`)
      datos.append("snapshot", new Blob([await generarHojaHtml(hoja)], { type: "text/html" }), "hoja.html")
    }

    const sesion = await iniciarFirma({ registroId: p.registro.id, data: datos }).unwrap()
    p.onSesion?.(sesion.sesionId)
    const base = getApiBaseUrl()
    const token = encodeURIComponent(sesion.token)
    await pedirFirmaAlPuente({
      sesionId: sesion.sesionId,
      documentoUrl: `${base}${sesion.documentoPath}?token=${token}`,
      subidaUrl: `${base}${sesion.subidaPath}?token=${token}`,
      tipoDocumento: sesion.tipoDocumento,
      nombreArchivo: sesion.nombreArchivo,
    })
    msg(`Firmando «${p.titulo}» en Firma PJ…`)

    for (;;) {
      await esperar(1500)
      if (p.cancelado?.()) throw new Error("Firma cancelada.")
      const [enPuente, enBackend] = await Promise.all([
        estadoEnPuente(sesion.sesionId),
        consultarSesion(sesion.sesionId).unwrap().catch(() => null),
      ])
      if (enPuente?.mensaje) msg(`«${p.titulo}»: ${enPuente.mensaje}`)
      if (enBackend?.estado === "COMPLETADA") break
      if (enBackend && ["ERROR", "EXPIRADA", "CANCELADA"].includes(enBackend.estado))
        throw new Error(enBackend.error || (enBackend.estado === "EXPIRADA" ? "La sesión de firma expiró." : "No se completó la firma."))
      if (enPuente && ["ERROR", "CANCELADA"].includes(enPuente.estado)) {
        void cancelarSesion(sesion.sesionId)
        throw new Error(enPuente.mensaje || "No se completó la firma.")
      }
    }
    p.onSesion?.(null)
  }, [iniciarFirma, consultarSesion, cancelarSesion])

  const cancelar = useCallback(async (sesionId: string) => {
    await cancelarEnPuente(sesionId)
    await cancelarSesion(sesionId).unwrap().catch(() => undefined)
  }, [cancelarSesion])

  return { firmar, cancelar }
}

/** Espera a que la hoja A4 (.hoja-a4) esté dibujada dentro del contenedor. */
export async function esperarHoja(obtener: () => HTMLElement | null): Promise<HTMLElement | null> {
  for (let i = 0; i < 50; i++) {
    const hoja = obtener()
    if (hoja) { await esperar(150); return hoja }
    await esperar(100)
  }
  return null
}
