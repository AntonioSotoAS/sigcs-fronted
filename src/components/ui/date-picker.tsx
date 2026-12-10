import * as React from "react"
import { format, parseISO } from "date-fns"
import { es } from "date-fns/locale"
import { Calendar as CalendarIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
  value?: string | Date
  onChange?: (date: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  /** Fecha mínima / máxima permitida (AAAA-MM-DD) */
  min?: string
  max?: string
  /** Muestra la "x" para borrar la fecha en el propio campo */
  clearable?: boolean
  "aria-label"?: string
}

const aFecha = (v?: string | Date) => {
  if (!v) return undefined
  if (v instanceof Date) return v
  try {
    const d = parseISO(v)
    return Number.isNaN(d.getTime()) ? undefined : d
  } catch {
    return undefined
  }
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Seleccionar fecha",
  disabled,
  className,
  min,
  max,
  clearable = false,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selectedDate = React.useMemo(() => aFecha(value), [value])
  const minDate = React.useMemo(() => aFecha(min), [min])
  const maxDate = React.useMemo(() => aFecha(max), [max])
  const [mes, setMes] = React.useState<Date>(selectedDate ?? new Date())

  const elegir = (date: Date | undefined) => {
    onChange?.(date ? format(date, "yyyy-MM-dd") : "")
    setOpen(false)
  }
  const hoy = new Date()
  const hoyPermitido = (!minDate || format(hoy, "yyyy-MM-dd") >= format(minDate, "yyyy-MM-dd"))
    && (!maxDate || format(hoy, "yyyy-MM-dd") <= format(maxDate, "yyyy-MM-dd"))

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setMes(selectedDate ?? new Date()) }}>
      <div className={cn("relative", className)}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              aria-label={ariaLabel}
              className={cn(
                "h-9 w-full justify-start text-left font-normal",
                !selectedDate && "text-muted-foreground",
                clearable && selectedDate && "pr-8"
              )}
              disabled={disabled}
            >
              <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-brand-red opacity-80" />
              {selectedDate ? (
                format(selectedDate, "dd/MM/yyyy", { locale: es })
              ) : (
                <span>{placeholder}</span>
              )}
            </Button>
          }
        />
        {clearable && selectedDate && !disabled && (
          <button
            type="button"
            aria-label="Borrar fecha"
            onClick={() => onChange?.("")}
            className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto overflow-hidden rounded-xl p-0 shadow-lg" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={elegir}
          month={mes}
          onMonthChange={setMes}
          locale={es}
          disabled={[
            ...(minDate ? [{ before: minDate }] : []),
            ...(maxDate ? [{ after: maxDate }] : []),
          ]}
          classNames={{
            today: "rounded-md font-bold text-brand-red ring-1 ring-inset ring-brand-red/40",
            selected: "rounded-md bg-brand-red text-white hover:bg-brand-red hover:text-white focus:bg-brand-red focus:text-white",
          }}
        />
        <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-3 py-2">
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => elegir(undefined)}
          >
            Borrar
          </button>
          <button
            type="button"
            disabled={!hoyPermitido}
            className="rounded-md px-2 py-1 text-xs font-semibold text-brand-red hover:bg-red-50 disabled:opacity-40"
            onClick={() => elegir(hoy)}
          >
            Hoy
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
