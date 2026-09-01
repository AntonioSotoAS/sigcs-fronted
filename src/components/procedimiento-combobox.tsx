import * as React from "react"
import { Check, ChevronsUpDown, Loader2 } from "lucide-react"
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

interface ProcedimientoComboboxProps {
  value: number | undefined
  onChange: (value: number | undefined) => void
  areaId?: number
  onlyPrincipal?: boolean
  disabled?: boolean
}

export function ProcedimientoCombobox({
  value,
  onChange,
  areaId,
  onlyPrincipal = true,
  disabled,
}: ProcedimientoComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const { data: procedimientos = [], isLoading } = useGetProcedimientosQuery()

  const options = React.useMemo(() => {
    return procedimientos
      .filter((p) => {
        if (!p.activo) return false
        if (areaId && p.area?.id !== areaId) return false
        if (onlyPrincipal && !p.esPrincipal) return false
        return true
      })
      .map((p) => ({
        value: p.id,
        label: `${p.nombre} (${p.codigo} - v${p.version || "1.0"})`,
      }))
  }, [procedimientos, areaId, onlyPrincipal])

  const selectedOption = options.find((opt) => opt.value === value)

  const isDisabled = disabled || isLoading || options.length === 0

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between font-normal",
              !value && "text-muted-foreground"
            )}
            disabled={isDisabled}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando procedimientos...
              </span>
            ) : options.length === 0 ? (
              areaId
                ? "No hay procedimientos principales en esta área"
                : "Selecciona un área primero"
            ) : selectedOption ? (
              selectedOption.label
            ) : (
              "Selecciona un procedimiento..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar procedimiento..." />
          <CommandList>
            <CommandEmpty>No se encontró ningún procedimiento.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value === value ? undefined : option.value)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// Alias for backward compatibility
export const ProcesoCombobox = ProcedimientoCombobox;
