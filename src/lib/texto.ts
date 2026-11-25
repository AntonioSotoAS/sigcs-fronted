/** Convierte textos en MAYÚSCULAS sostenidas a "Sentence case". Deja intactos los que ya tienen minúsculas. */
export function sentenceCase(texto: string): string {
  if (!texto) return texto
  const letras = texto.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "")
  if (!letras || letras !== letras.toUpperCase()) return texto
  // Conserva siglas cortas comunes (SIJ, ODBC, PDF…)
  const minus = texto.toLocaleLowerCase("es-PE")
  const conSiglas = minus.replace(/\b(sij|odbc|pdf|sgc|iso|ug|ti|rrhh|sigcs)\b/g, (s) => s.toUpperCase())
  return conSiglas.charAt(0).toLocaleUpperCase("es-PE") + conSiglas.slice(1)
}

/** ¿La ruta actual corresponde a este ítem del menú? */
export function esRutaActiva(pathname: string, url: string) {
  if (url === "/inicio") return pathname === url
  return pathname === url || pathname.startsWith(url + "/")
}

/** Colores sugeridos para los indicadores (StatCard) */
export const kpiColors = {
  total: "#2563EB",
  exito: "#0E9F6E",
  pendiente: "#D97706",
  especial: "#7C3AED",
  marca: "#A71100",
} as const
