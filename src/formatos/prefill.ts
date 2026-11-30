/**
 * Llenado previo de formatos: una opción de servicio guarda solo los campos que fija
 * (ej. la casilla marcada) y se combinan con los valores iniciales de cada usuario.
 */
type Obj = Record<string, unknown>
const esObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v)
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** base + parcial (los objetos se combinan por clave; lo demás se reemplaza). */
export function fusionarValores(base: unknown, parcial: unknown): unknown {
  if (parcial === undefined || parcial === null) return base
  if (!esObj(base) || !esObj(parcial)) return parcial
  const r: Obj = { ...base }
  for (const [k, v] of Object.entries(parcial)) r[k] = esObj(v) && esObj(base[k]) ? fusionarValores(base[k], v) : v
  return r
}

/** Solo lo que cambió respecto a base (o undefined si nada cambió). */
export function diferenciaValores(base: unknown, valor: unknown): Obj | undefined {
  if (!esObj(base) || !esObj(valor)) return igual(base, valor) ? undefined : (valor as Obj)
  const r: Obj = {}
  for (const k of Object.keys(valor)) {
    const d = esObj(valor[k]) && esObj(base[k]) ? diferenciaValores(base[k], valor[k]) : igual(base[k], valor[k]) ? undefined : valor[k]
    if (d !== undefined) r[k] = d
  }
  return Object.keys(r).length ? r : undefined
}
