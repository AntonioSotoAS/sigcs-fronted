import * as React from "react"
import { Check, ChevronsUpDown, GitBranch } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useGetProcedimientosQuery } from "@/modules/procedimiento/api/procedimientoApi"
import type { Procedimiento } from "@/modules/procedimiento/types"

interface ProcedimientoComboboxProps {
  value?: number
  onChange?: (value?: number) => void
  disabled?: boolean
  className?: string
  placeholder?: string
  areaId?: number
  onlyPrincipal?: boolean
}

export function ProcedimientoCombobox({
  value,
  onChange,
  disabled = false,
  className,
  placeholder = "Seleccionar procedimiento...",
  areaId,
  onlyPrincipal = false,
}: ProcedimientoComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const { data: rawProcedimientos = [], isLoading } = useGetProcedimientosQuery()

  const allProcedimientos: Procedimiento[] = React.useMemo(() => {
    if (!rawProcedimientos) return []
    return Array.isArray(rawProcedimientos) ? rawProcedimientos : ((rawProcedimientos as any).items || [])
  }, [rawProcedimientos])

  const filteredProcedimientos = React.useMemo(() => {
    let result = allProcedimientos
    if (areaId) {
      result = result.filter((p) => p.area?.id === areaId)
    }
    if (onlyPrincipal) {
      result = result.filter((p) => p.esPrincipal)
    }
    return result
  }, [allProcedimientos, areaId, onlyPrincipal])

  const selectedProcedimiento = React.useMemo(() => {
    return allProcedimientos.find((p) => p.id === value)
  }, [allProcedimientos, value])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between font-normal h-9 bg-card text-xs",
              !selectedProcedimiento && "text-muted-foreground",
              className
            )}
            disabled={disabled || isLoading}
          >
            <div className="flex items-center gap-2 truncate pr-2">
              <GitBranch className="h-3.5 w-3.5 shrink-0 text-red-700" />
              <span className="truncate">
                {selectedProcedimiento
                  ? `${selectedProcedimiento.codigo} - ${selectedProcedimiento.nombre}`
                  : isLoading
                  ? "Cargando procedimientos..."
                  : placeholder}
              </span>
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent className="w-full min-w-[320px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar procedimiento por código o nombre..." className="h-9 text-xs" />
          <CommandList className="max-h-[220px]">
            <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
              {areaId && filteredProcedimientos.length === 0
                ? "No hay procedimientos registrados para esta área."
                : "No se encontraron procedimientos."}
            </CommandEmpty>
            <CommandGroup>
              {filteredProcedimientos.map((procedimiento) => (
                <CommandItem
                  key={procedimiento.id}
                  value={`${procedimiento.codigo} ${procedimiento.nombre}`}
                  onSelect={() => {
                    onChange?.(procedimiento.id === value ? undefined : procedimiento.id)
                    setOpen(false)
                  }}
                  className="text-xs flex items-center justify-between cursor-pointer py-2"
                >
                  <div className="flex flex-col min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded border border-red-200">
                        {procedimiento.codigo}
                      </span>
                      <span className="font-semibold text-foreground truncate">{procedimiento.nombre}</span>
                    </div>
                    {procedimiento.area?.nombre && (
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        Área: {procedimiento.area.nombre}
                      </span>
                    )}
                  </div>
                  <Check
                    className={cn(
                      "h-4 w-4 shrink-0 text-red-700",
                      value === procedimiento.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export const ProcesoCombobox = ProcedimientoCombobox
