/** Tipos de área del mapa de procesos (se guardan en areas.tipo). */
export const TIPOS_AREA = [
  { value: "APOYO", label: "Área de apoyo", descripcion: "Brinda servicios a las demás (Informática, Logística, Gestión Humana)" },
  { value: "GESTION", label: "Área de gestión", descripcion: "Dirección y gestión estratégica" },
  { value: "PROCESO", label: "Área de proceso", descripcion: "Ejecuta el proceso principal (salas, juzgados)" },
] as const

export type TipoArea = (typeof TIPOS_AREA)[number]["value"]

/** Convierte valores antiguos ("Apoyo", "Operativo", "Estratégico"…) al tipo actual. */
export function normalizarTipoArea(tipo?: string | null): TipoArea | "" {
  const t = (tipo ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toUpperCase()
  if (!t) return ""
  if (t.includes("APOYO")) return "APOYO"
  if (t.includes("GESTION") || t.includes("ESTRATEG") || t.includes("PRESIDENCIA")) return "GESTION"
  if (t.includes("PROCESO") || t.includes("OPERATIV")) return "PROCESO"
  return ""
}

export function etiquetaTipoArea(tipo?: string | null) {
  const n = normalizarTipoArea(tipo)
  return TIPOS_AREA.find((x) => x.value === n)?.label ?? (tipo || "Sin tipo")
}
