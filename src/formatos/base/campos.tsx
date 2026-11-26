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

