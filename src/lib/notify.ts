import toast from "react-hot-toast"

const ID = "filtro-feedback"

/** Avisos de filtros: reutilizan el mismo id para no apilarse. */
export const notifyFiltro = (m = "Filtros aplicados") => toast.success(m, { id: ID, duration: 2000 })
export const notifyLimpiar = (m = "Filtros restablecidos") => toast(m, { id: ID, icon: "🔄", duration: 2000 })

/** Extrae el mensaje del backend (NestJS) o devuelve uno genérico. */
export function mensajeError(error: unknown, fallback = "No se pudo completar la acción. Inténtalo de nuevo.") {
  const e = error as { data?: { message?: string | string[] }; message?: string } | undefined
  const m = e?.data?.message ?? e?.message
  if (Array.isArray(m)) return m.join(". ")
  return m || fallback
}
