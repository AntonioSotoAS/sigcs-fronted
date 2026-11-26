import type { ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/**
 * Piezas para el FORMULARIO (llenado en pantalla) con el estilo del sistema.
 */

export function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <section className="rounded-[14px] border border-border bg-white p-5">
      <h3 className="text-[0.95rem] font-bold text-brand-ink">{titulo}</h3>
      {descripcion && <p className="mt-0.5 text-xs text-brand-slate">{descripcion}</p>}
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  )
}

export function Campo({ etiqueta, error, ayuda, children, className }: { etiqueta: string; error?: string; ayuda?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <span className="text-[0.84rem] font-[650] text-brand-ink">{etiqueta}</span>
      {children}
      {error ? <span className="text-xs text-destructive">{error}</span> : ayuda ? <span className="text-xs text-brand-slate">{ayuda}</span> : null}
    </div>
  )
}

export function Texto({ etiqueta, valor, onChange, error, soloLectura, placeholder, ayuda, tipo = "text", maxLength = 200, className }: {
  etiqueta: string; valor?: string; onChange: (v: string) => void; error?: string; soloLectura?: boolean
  placeholder?: string; ayuda?: string; tipo?: "text" | "date" | "time" | "email"; maxLength?: number; className?: string
}) {
  return (
    <Campo etiqueta={etiqueta} error={error} ayuda={ayuda} className={className}>
      <Input type={tipo} value={valor ?? ""} maxLength={maxLength} placeholder={placeholder} readOnly={soloLectura}
        aria-invalid={!!error || undefined} onChange={(e) => onChange(e.target.value)} />
    </Campo>
  )
}

export function TextoLargo({ etiqueta, valor, onChange, error, soloLectura, placeholder, filas = 3 }: {
  etiqueta: string; valor?: string; onChange: (v: string) => void; error?: string; soloLectura?: boolean; placeholder?: string; filas?: number
}) {
  return (
    <Campo etiqueta={etiqueta} error={error}>
      <Textarea rows={filas} value={valor ?? ""} maxLength={4000} placeholder={placeholder} readOnly={soloLectura}
        aria-invalid={!!error || undefined} onChange={(e) => onChange(e.target.value)} />
    </Campo>
  )
}

/** Casilla de verificación grande (para los ☐ del papel). */
export function Check({ etiqueta, marcado, onChange, soloLectura }: { etiqueta: string; marcado?: boolean; onChange: (v: boolean) => void; soloLectura?: boolean }) {
  return (
    <label className={cn(
      "flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm transition-colors",
      marcado ? "border-[rgb(167_17_0/0.4)] bg-[#FDF3F1] text-brand-ink" : "border-border bg-white text-brand-ink hover:border-[#C9CDD8]",
      soloLectura && "cursor-default",
    )}>
      <input type="checkbox" className="size-4 accent-[#A71100]" checked={!!marcado} disabled={soloLectura} onChange={(e) => onChange(e.target.checked)} />
      {etiqueta}
    </label>
  )
}

/** Opciones excluyentes (un solo ☐ marcado). */
export function Opciones<T extends string>({ etiqueta, opciones, valor, onChange, error, soloLectura }: {
  etiqueta: string; opciones: { valor: T; etiqueta: string }[]; valor?: T; onChange: (v: T) => void; error?: string; soloLectura?: boolean
}) {
  return (
    <Campo etiqueta={etiqueta} error={error}>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={etiqueta}>
        {opciones.map((o) => (
          <label key={o.valor} className={cn(
            "flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2 text-sm",
            valor === o.valor ? "border-[rgb(167_17_0/0.4)] bg-[#FDF3F1]" : "border-border bg-white hover:border-[#C9CDD8]",
          )}>
            <input type="radio" className="size-4 accent-[#A71100]" checked={valor === o.valor} disabled={soloLectura} onChange={() => onChange(o.valor)} />
            {o.etiqueta}
          </label>
        ))}
      </div>
    </Campo>
  )
}


export interface ColumnaTabla<T> {
  clave: keyof T & string
  etiqueta: string
  tipo?: "text" | "date"
  placeholder?: string
  /** Sugerencias (se pueden escribir otras) */
  sugerencias?: readonly string[]
  /** Ancho mínimo de la columna en px */
  ancho?: number
}

/**
 * Tabla de filas que se agregan y quitan (inventarios, cronogramas…).
 * Los errores llegan como "<prefijo>.<fila>.<clave>".
 */
export function TablaEditable<T extends Record<string, string>>({ columnas, filas, onChange, nueva, soloLectura, errores, prefijo, max = 60, textoAgregar = "Agregar fila" }: {
  columnas: ColumnaTabla<T>[]
  filas: T[]
  onChange: (filas: T[]) => void
  nueva: () => T
  soloLectura?: boolean
  errores?: Record<string, string>
  prefijo: string
  max?: number
  textoAgregar?: string
}) {
  const setCelda = (i: number, clave: keyof T, v: string) =>
    onChange(filas.map((f, j) => (j === i ? { ...f, [clave]: v } : f)))
  const errorGeneral = errores?.[prefijo]
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto rounded-[12px] border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#F7F8FA] text-left text-xs font-semibold text-brand-slate">
              <th className="w-9 px-2 py-2 text-center">Nº</th>
              {columnas.map((c) => (
                <th key={c.clave} className="px-2 py-2" style={{ minWidth: c.ancho ?? 120 }}>{c.etiqueta}</th>
              ))}
              {!soloLectura && <th className="w-10" />}
            </tr>
          </thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={i} className="border-t border-border">
                <td className="px-2 py-1.5 text-center text-xs text-brand-slate">{i + 1}</td>
                {columnas.map((c) => {
                  const e = errores?.[`${prefijo}.${i}.${c.clave}`]
                  const lista = c.sugerencias ? `${prefijo}-${c.clave}` : undefined
                  return (
                    <td key={c.clave} className="px-1 py-1 align-top">
                      <Input type={c.tipo ?? "text"} value={f[c.clave] ?? ""} placeholder={c.placeholder} readOnly={soloLectura} maxLength={150}
                        list={lista} title={e} aria-invalid={!!e || undefined} className="h-8 text-[13px]"
                        onChange={(ev) => setCelda(i, c.clave, ev.target.value)} />
                    </td>
                  )
                })}
                {!soloLectura && (
                  <td className="px-1 py-1 text-center align-top">
                    <button type="button" aria-label={`Quitar fila ${i + 1}`} className="grid size-8 place-items-center rounded-md text-brand-slate hover:bg-red-50 hover:text-destructive"
                      onClick={() => onChange(filas.filter((_, j) => j !== i))}>
                      ×
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {!filas.length && (
              <tr><td colSpan={columnas.length + 2} className="px-3 py-4 text-center text-xs text-brand-slate">Sin filas. Agrega la primera.</td></tr>
            )}
          </tbody>
        </table>
        {columnas.filter((c) => c.sugerencias).map((c) => (
          <datalist key={c.clave} id={`${prefijo}-${c.clave}`}>
            {c.sugerencias!.map((o) => <option key={o} value={o} />)}
          </datalist>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        {errorGeneral ? <span className="text-xs text-destructive">{errorGeneral}</span> : <span className="text-xs text-brand-slate">{filas.length} fila(s)</span>}
        {!soloLectura && filas.length < max && (
          <button type="button" className="rounded-[10px] border border-border bg-white px-3 py-1.5 text-sm font-semibold text-brand-red hover:bg-[#FDF3F1]"
            onClick={() => onChange([...filas, nueva()])}>
            + {textoAgregar}
          </button>
        )}
      </div>
    </div>
  )
}
