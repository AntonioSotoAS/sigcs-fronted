import type { ErroresFormato } from "../tipos"

/** Agrega/quita un valor de una lista (para grupos de casillas). */
export function alternar(lista: string[] | undefined, valor: string, marcado: boolean) {
  const base = lista ?? []
  return marcado ? [...new Set([...base, valor])] : base.filter((x) => x !== valor)
}

export const err = (errores: ErroresFormato | undefined, clave: string) => errores?.[clave]

export function hoyISO(fecha = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}`
}

export function horaActual(fecha = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${p(fecha.getHours())}:${p(fecha.getMinutes())}`
}

export function nombreCompleto(p?: { nombres?: string; apellidoPaterno?: string; apellidoMaterno?: string }) {
  if (!p) return ""
  const apellidos = [p.apellidoPaterno, p.apellidoMaterno].filter(Boolean).join(" ")
  return [apellidos, p.nombres].filter(Boolean).join(", ")
}

/** Estilos de celda para tablas de registro. */
export const celda = { border: "1px solid #000", padding: "3px 4px", verticalAlign: "top" as const }
export const celdaCabecera = { ...celda, fontWeight: 700, textAlign: "center" as const, verticalAlign: "middle" as const, background: "#fff" }

export function formatearFecha(iso?: string) {
  if (!iso) return ""
  const [a, m, d] = iso.slice(0, 10).split("-")
  return a && m && d ? `${d}/${m}/${a}` : iso
}
