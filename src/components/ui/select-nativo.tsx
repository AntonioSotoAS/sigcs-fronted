import * as React from "react"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

/**
 * Reemplazo con estilo del select nativo: se usa igual (mismos <option>,
 * value y onChange con e.target.value), pero muestra la lista del SIGCS.
 */
interface Opcion { value: string; label: React.ReactNode; texto: string; disabled: boolean }

const VACIO = "__vacio__"
const aClave = (v: string) => (v === "" ? VACIO : v)
const deClave = (v: string) => (v === VACIO ? "" : v)

function texto(n: React.ReactNode): string {
  if (n === null || n === undefined || typeof n === "boolean") return ""
  if (typeof n === "string" || typeof n === "number") return String(n)
  if (Array.isArray(n)) return n.map(texto).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(n)) return texto(n.props.children)
  return ""
}

function opcionesDe(children: React.ReactNode, salida: Opcion[] = []): Opcion[] {
  React.Children.forEach(children, (c) => {
    if (!React.isValidElement<{ value?: string | number; children?: React.ReactNode; disabled?: boolean }>(c)) return
    if (c.type === React.Fragment) { opcionesDe(c.props.children, salida); return }
    if (c.type === "option") {
      const t = texto(c.props.children)
      const v = String(c.props.value ?? t)
      if (salida.some((o) => o.value === v)) return
      salida.push({ value: v, label: c.props.children, texto: t, disabled: !!c.props.disabled })
    }
  })
  return salida
}

export interface SelectNativoProps {
  value?: string | number | null
  onChange?: (e: { target: { value: string } }) => void
  children?: React.ReactNode
  className?: string
  disabled?: boolean
  required?: boolean
  id?: string
  name?: string
  placeholder?: string
  "aria-label"?: string
}

export function SelectNativo({ value, onChange, children, className, disabled, id, name, placeholder, "aria-label": ariaLabel }: SelectNativoProps) {
  const opciones = React.useMemo(() => opcionesDe(children), [children])
  const actual = value === null || value === undefined ? "" : String(value)
  const elegida = opciones.find((o) => o.value === actual)
  const compacto = /\bh-7\b/.test(className ?? "")

  return (
    <Select
      value={aClave(actual)}
      onValueChange={(v) => onChange?.({ target: { value: deClave(String(v ?? "")) } })}
      disabled={disabled}
      name={name}
      items={opciones.map((o) => ({ value: aClave(o.value), label: o.texto }))}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        size={compacto ? "sm" : "default"}
        className={cn(
          "w-full min-w-0 font-normal hover:border-brand-red/40 data-[popup-open]:border-brand-red/60 data-[popup-open]:ring-3 data-[popup-open]:ring-brand-red/10",
          compacto ? "h-7 w-auto gap-1 px-2 text-xs font-semibold" : "h-9",
          className?.replace(/\b(border|rounded|bg-background|p-2|px-\d+|focus:outline-hidden)\b/g, ""),
        )}
      >
        <SelectValue className="truncate">
          {elegida ? elegida.label : <span className="text-muted-foreground">{placeholder ?? "Selecciona…"}</span>}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-72 min-w-(--anchor-width) w-auto p-1">
        {opciones.map((o) => (
          <SelectItem key={o.value} value={aClave(o.value)} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
