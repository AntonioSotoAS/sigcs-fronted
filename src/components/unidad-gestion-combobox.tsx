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
import { useGetUnidadesGestionQuery } from "@/modules/unidad-gestion/api/unidadGestionApi"

interface UnidadGestionComboboxProps {
  value: string | undefined
  onChange: (value: string) => void
  disabled?: boolean
}

export function UnidadGestionCombobox({ value, onChange, disabled }: UnidadGestionComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const { data: unidades = [], isLoading } = useGetUnidadesGestionQuery()

  const options = React.useMemo(() => {
    return unidades
      .filter((u) => u.activo)
      .map((u) => ({
        value: u.nombre,
        label: u.nombre,
        codigo: u.codigo,
      }))
  }, [unidades])

  const selectedOption = options.find((opt) => opt.value === value)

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
            disabled={disabled || isLoading}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando unidades...
              </span>
            ) : selectedOption ? (
              selectedOption.label
            ) : value ? (
              value
            ) : (
              "Selecciona una unidad de gestión de calidad..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar unidad de gestión de calidad..." />
          <CommandList>
            <CommandEmpty>No se encontró ninguna unidad de gestión de calidad.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div>
                    <p className="font-medium text-xs">{option.label}</p>
                    {option.codigo && (
                      <p className="text-[10px] text-muted-foreground">{option.codigo}</p>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
