import { useEffect, useState } from "react"
import type { ErroresFormato, FormatoDef } from "./tipos"

/**
 * Registro automático: todo archivo src/formatos/<PROC>/<FORMATO>/rev<NN>.tsx
 * queda disponible. Ej.: P-SIS-01-F02 rev 02 → ./P-SIS-01/F02/rev02.tsx
 * Se cargan bajo demanda (lazy), así que tener muchos no hace lenta la app.
 */
const modulos = import.meta.glob<{ default: FormatoDef<unknown> }>("./*/*/rev*.tsx")

const cache = new Map<string, FormatoDef<unknown>>()

function ruta(codigo: string, revision: string) {
  const c = codigo.trim().toUpperCase()
  const corte = c.lastIndexOf("-")
  if (corte <= 0) return null
  return `./${c.slice(0, corte)}/${c.slice(corte + 1)}/rev${revision.trim()}.tsx`
}

export function existeFormato(codigo: string, revision: string) {
  const r = ruta(codigo, revision)
  return !!r && r in modulos
}

export async function cargarFormato(codigo: string, revision: string): Promise<FormatoDef<unknown> | null> {
  const r = ruta(codigo, revision)
  if (!r || !(r in modulos)) return null
  const enCache = cache.get(r)
  if (enCache) return enCache
  const mod = await modulos[r]()
  cache.set(r, mod.default)
  return mod.default
}

/** Formatos disponibles en el código (para el selector al asociar). */
export function formatosDisponibles(): { codigo: string; revision: string }[] {
  return Object.keys(modulos)
    .map((k) => {
      const m = k.match(/^\.\/([^/]+)\/([^/]+)\/rev([^/]+)\.tsx$/)
      return m ? { codigo: `${m[1]}-${m[2]}`, revision: m[3] } : null
    })
    .filter((x): x is { codigo: string; revision: string } => x !== null)
    .sort((a, b) => a.codigo.localeCompare(b.codigo) || a.revision.localeCompare(b.revision))
}

/** Carga la definición de un formato dentro de un componente. */
export function useFormatoDef(codigo?: string, revision?: string) {
  const [estado, setEstado] = useState<{ clave: string; def: FormatoDef<unknown> | null; listo: boolean }>({
    clave: "",
    def: null,
    listo: false,
  })
  const clave = codigo && revision ? `${codigo}@${revision}` : ""

  useEffect(() => {
    if (!codigo || !revision) return
    let vivo = true
    cargarFormato(codigo, revision)
      .then((def) => { if (vivo) setEstado({ clave: `${codigo}@${revision}`, def, listo: true }) })
      .catch(() => { if (vivo) setEstado({ clave: `${codigo}@${revision}`, def: null, listo: true }) })
    return () => { vivo = false }
  }, [codigo, revision])

  const vigente = estado.clave === clave
  return { def: vigente ? estado.def : null, cargando: !!clave && (!vigente || !estado.listo) }
}

/** Valida con el schema del formato y devuelve errores por campo ("asunto.sistema" → mensaje). */
export function validarFormato(def: FormatoDef<unknown>, valor: unknown): ErroresFormato | null {
  const r = def.schema.safeParse(valor)
  if (r.success) return null
  const errores: ErroresFormato = {}
  for (const issue of r.error.issues) {
    const clave = issue.path.map(String).join(".") || "_"
    if (!errores[clave]) errores[clave] = issue.message
  }
  return errores
}
