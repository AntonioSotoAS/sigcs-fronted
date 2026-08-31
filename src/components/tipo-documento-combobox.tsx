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
import { useGetTiposDocumentoQuery } from "@/modules/tipo-documento/api/tipoDocumentoApi"

interface TipoDocumentoComboboxProps {
  value: number | undefined
  onChange: (value: number | undefined) => void
  disabled?: boolean
}

export function TipoDocumentoCombobox({ value, onChange, disabled }: TipoDocumentoComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const { data: tipos = [], isLoading } = useGetTiposDocumentoQuery()

  const options = React.useMemo(() => {
    return tipos
      .filter((t) => t.activo)
      .map((t) => ({
        value: t.id,
        label: t.nombre,
      }))
  }, [tipos])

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
                Cargando tipos...
              </span>
            ) : selectedOption ? (
              selectedOption.label
            ) : (
              "Selecciona un tipo de documento..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar tipo de documento..." />
          <CommandList>
            <CommandEmpty>No se encontró ningún tipo de documento.</CommandEmpty>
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
