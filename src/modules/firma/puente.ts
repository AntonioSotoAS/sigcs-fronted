/**
 * Cliente del puente local de firma (sigcs-firma-bridge) que corre en la PC
 * del firmante y abre Firma PJ / Firma ONPE.
 */
export const PUENTE_URL =
  (import.meta.env.VITE_FIRMA_PUENTE_URL as string | undefined)?.replace(/\/+$/, "") || "http://127.0.0.1:32145"

export interface SaludPuente {
  ok: boolean
  version: string
  firmador: boolean
  navegadorPdf: boolean
}

export interface EstadoPuente {
  id: string
  estado: "RECIBIDA" | "DESCARGANDO" | "GENERANDO_PDF" | "ESPERANDO_FIRMA" | "SUBIENDO" | "COMPLETADA" | "ERROR" | "CANCELADA"
  mensaje: string
}

async function leer(r: Response) {
  const j = (await r.json().catch(() => ({}))) as { error?: string }
  if (!r.ok) throw new Error(j.error || `El puente de firma respondió ${r.status}.`)
  return j
}

/** null = el puente no está corriendo en esta PC. */
export async function saludPuente(): Promise<SaludPuente | null> {
  try {
    const r = await fetch(`${PUENTE_URL}/api/salud`, { signal: AbortSignal.timeout(2500) })
    return r.ok ? ((await r.json()) as SaludPuente) : null
  } catch {
    return null
  }
}

export async function pedirFirmaAlPuente(body: {
  sesionId: string
  documentoUrl: string
  subidaUrl: string
  tipoDocumento: "html" | "pdf"
  nombreArchivo: string
}) {
  const r = await fetch(`${PUENTE_URL}/api/firmar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  return leer(r)
}

export async function estadoEnPuente(sesionId: string): Promise<EstadoPuente | null> {
  try {
    const r = await fetch(`${PUENTE_URL}/api/sesiones/${sesionId}`, { signal: AbortSignal.timeout(2500) })
    return r.ok ? ((await r.json()) as EstadoPuente) : null
  } catch {
    return null
  }
}

export async function cancelarEnPuente(sesionId: string) {
  try {
    await fetch(`${PUENTE_URL}/api/sesiones/${sesionId}`, { method: "DELETE" })
  } catch {
    /* puente cerrado */
  }
}
