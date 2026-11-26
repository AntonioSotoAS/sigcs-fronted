import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { CheckIcon, ChevronDownIcon, LoaderCircleIcon, SearchIcon, XIcon } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface OpcionBuscable {
  value: string
  label: string
  /** Texto secundario (código, sede, versión…) */
  descripcion?: string
  /** Agrupa opciones bajo un subtítulo */
  grupo?: string
  /** Chip corto a la izquierda (ej. código del procedimiento) */
  etiqueta?: string
  icono?: React.ReactNode
  deshabilitada?: boolean
}

interface SelectBuscableProps {
  value: string
  onChange: (value: string) => void
  opciones: OpcionBuscable[]
  placeholder?: string
  placeholderBusqueda?: string
  textoVacio?: string
  id?: string
  disabled?: boolean
  cargando?: boolean
  /** Muestra una X para dejar el campo vacío */
  limpiable?: boolean
  /** Oculta el buscador cuando hay pocas opciones (por defecto: menos de 6) */
  buscadorDesde?: number
  className?: string
  "aria-invalid"?: boolean
}

/** Select moderno con buscador (teclado: ↑ ↓ Enter Esc). */
export function SelectBuscable({
  value,
  onChange,
  opciones,
  placeholder = "Selecciona…",
  placeholderBusqueda = "Buscar…",
  textoVacio = "Sin resultados. Prueba con otra palabra.",
  id,
  disabled,
  cargando,
  limpiable,
  buscadorDesde = 6,
  className,
  "aria-invalid": invalido,
}: SelectBuscableProps) {
  const [abierto, setAbierto] = React.useState(false)
  const [busqueda, setBusqueda] = React.useState("")
  const seleccionada = opciones.find((o) => o.value === value)
  const conBuscador = opciones.length >= buscadorDesde

  const grupos = React.useMemo(() => {
    const mapa = new Map<string, OpcionBuscable[]>()
    for (const o of opciones) {
      const g = o.grupo ?? ""
      mapa.set(g, [...(mapa.get(g) ?? []), o])
    }
    return [...mapa.entries()]
  }, [opciones])

  const elegir = (v: string) => {
    onChange(v)
    setAbierto(false)
    setBusqueda("")
  }

  return (
    <Popover open={abierto} onOpenChange={(o) => { setAbierto(o); if (!o) setBusqueda("") }}>
      <PopoverTrigger
        id={id}
        disabled={disabled || cargando}
        aria-invalid={invalido || undefined}
        className={cn(
          "group/sb flex h-[38px] w-full min-w-0 items-center gap-2 rounded-[10px] border border-input bg-white px-3 text-left text-sm transition-[border-color,box-shadow] outline-none",
          "hover:border-[#C3C8D4] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-[rgb(167_17_0/0.12)]",
          "aria-expanded:border-primary aria-expanded:ring-3 aria-expanded:ring-[rgb(167_17_0/0.12)]",
          "aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        {cargando ? (
          <span className="flex flex-1 items-center gap-2 text-brand-slate">
            <LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…
          </span>
        ) : seleccionada ? (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {seleccionada.icono && <span className="shrink-0 text-brand-slate [&_svg]:size-4">{seleccionada.icono}</span>}
            {seleccionada.etiqueta && (
              <span className="shrink-0 rounded-[6px] bg-[#FBE9E7] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold text-brand-red-dark">
                {seleccionada.etiqueta}
              </span>
            )}
            <span className="truncate font-medium text-brand-ink">{seleccionada.label}</span>
          </span>
        ) : (
          <span className="flex-1 truncate text-brand-slate/80">{placeholder}</span>
        )}
        {limpiable && seleccionada && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Quitar selección"
            onClick={(e) => { e.stopPropagation(); onChange("") }}
            className="grid size-5 shrink-0 place-items-center rounded-full text-brand-slate hover:bg-[#F1F2F6] hover:text-brand-ink"
          >
            <XIcon className="size-3.5" />
          </span>
        )}
        <ChevronDownIcon className="size-4 shrink-0 text-brand-slate transition-transform group-aria-expanded/sb:rotate-180" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-(--anchor-width) min-w-[260px] gap-0 overflow-hidden p-0">
        <CommandPrimitive
          loop
          filter={(itemValue, search) => {
            const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
            return normal(itemValue).includes(normal(search)) ? 1 : 0
          }}
        >
          {conBuscador && (
            <div className="flex items-center gap-2 border-b border-border px-3">
              <SearchIcon className="size-4 shrink-0 text-brand-slate" />
              <CommandPrimitive.Input
                value={busqueda}
                onValueChange={setBusqueda}
                placeholder={placeholderBusqueda}
                className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-brand-slate/70"
              />
            </div>
          )}
          <CommandPrimitive.List className="max-h-[300px] overflow-y-auto overscroll-contain p-1.5">
            <CommandPrimitive.Empty className="px-3 py-6 text-center text-sm text-brand-slate">{textoVacio}</CommandPrimitive.Empty>
            {grupos.map(([grupo, lista]) => (
              <CommandPrimitive.Group
                key={grupo || "_"}
                heading={grupo || undefined}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[0.72rem] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-brand-slate"
              >
                {lista.map((o) => {
                  const activa = o.value === value
                  return (
                    <CommandPrimitive.Item
                      key={o.value}
                      value={`${o.label} ${o.etiqueta ?? ""} ${o.descripcion ?? ""} #${o.value}`}
                      disabled={o.deshabilitada}
                      onSelect={() => elegir(o.value)}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm outline-none select-none",
                        "data-[selected=true]:bg-[rgb(167_17_0/0.06)] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
                        activa && "font-semibold text-brand-ink",
                      )}
                    >
                      {o.icono && <span className="shrink-0 text-brand-slate [&_svg]:size-4">{o.icono}</span>}
                      {o.etiqueta && (
                        <span className="shrink-0 rounded-[6px] bg-[#F1F2F6] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold text-brand-slate">
                          {o.etiqueta}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{o.label}</span>
                        {o.descripcion && <span className="block truncate text-xs font-normal text-brand-slate">{o.descripcion}</span>}
                      </span>
                      <CheckIcon className={cn("size-4 shrink-0 text-brand-red", activa ? "opacity-100" : "opacity-0")} />
                    </CommandPrimitive.Item>
                  )
                })}
              </CommandPrimitive.Group>
            ))}
          </CommandPrimitive.List>
        </CommandPrimitive>
      </PopoverContent>
    </Popover>
  )
}
